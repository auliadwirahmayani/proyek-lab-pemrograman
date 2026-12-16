"""KantinOrder — aplikasi pre-order makanan kantin kampus berbasis Flask."""

import os
import re
import secrets
import sqlite3
from datetime import datetime, timedelta, timezone
from functools import wraps
from urllib.parse import urlparse

from flask import (
    Flask,
    abort,
    flash,
    g,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash

from db import (
    DatabaseConfigError,
    DatabaseConnection,
    is_postgres_mode,
    is_vercel_runtime,
    open_connection,
    schema_statements,
)

ROOT = os.path.dirname(os.path.abspath(__file__))
DB = os.environ.get("DATABASE_PATH", os.path.join(ROOT, "kantinorder.db"))
WIB_TZ = timezone(timedelta(hours=7))

ORDER_STATUSES = [
    "Menunggu konfirmasi",
    "Diterima",
    "Sedang disiapkan",
    "Siap diambil",
    "Selesai",
    "Ditolak",
]
ACTIVE_STATUSES = [
    "Menunggu konfirmasi",
    "Diterima",
    "Sedang disiapkan",
    "Siap diambil",
]
MENU_CATEGORIES = ["Makanan", "Minuman", "Camilan"]
STATUS_BADGE_MAP = {
    "Menunggu konfirmasi": "pending",
    "Diterima": "accepted",
    "Sedang disiapkan": "preparing",
    "Siap diambil": "ready",
    "Selesai": "done",
    "Ditolak": "rejected",
}
QUICK_NEXT_STATUS = {
    "Menunggu konfirmasi": ("Diterima", "Terima Pesanan"),
    "Diterima": ("Sedang disiapkan", "Mulai Siapkan"),
    "Sedang disiapkan": ("Siap diambil", "Siap Diambil"),
    "Siap diambil": ("Selesai", "Selesaikan"),
}

MAX_PRICE = 10_000_000
MAX_STOCK = 10_000
MAX_LOGIN_ATTEMPTS = 5
LOGIN_WINDOW_SECONDS = 300

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY") or "dev-only-change-this-secret"
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=(
        os.environ.get("SESSION_COOKIE_SECURE") == "1" or is_vercel_runtime()
    ),
    CSRF_ENABLED=True,
)

_login_failures: dict[str, list[float]] = {}
_initialized_dbs: set[str] = set()


def jakarta_now() -> datetime:
    """Waktu lokal WIB (UTC+7) naive agar konsisten di Windows maupun server UTC Vercel."""
    return datetime.now(WIB_TZ).replace(tzinfo=None)


def get_db_path() -> str:
    """Kembalikan path SQLite aktif atau penanda mode PostgreSQL."""
    explicit = app.config.get("DATABASE")
    if explicit:
        return explicit
    if is_postgres_mode():
        return "postgres"
    return DB


def _init_key(target_path: str | None = None) -> str:
    if target_path:
        return f"sqlite:{os.path.abspath(target_path)}"
    explicit = app.config.get("DATABASE")
    if explicit:
        return f"sqlite:{os.path.abspath(explicit)}"
    if is_postgres_mode():
        return "postgres"
    return f"sqlite:{os.path.abspath(DB)}"


def db() -> DatabaseConnection:
    """Buka atau gunakan ulang koneksi database per-request."""
    if "db" not in g:
        ensure_db()
        explicit = app.config.get("DATABASE")
        g.db = open_connection(DB, explicit_sqlite_path=explicit)
    return g.db


@app.teardown_appcontext
def close_db(exc):
    """Tutup koneksi database di akhir siklus request."""
    conn = g.pop("db", None)
    if conn is not None:
        conn.close()


def init_db(db_path: str | None = None) -> None:
    """Inisialisasi skema tabel, akun penjual awal, dan data menu demo."""
    explicit = db_path or app.config.get("DATABASE")
    conn = open_connection(DB, explicit_sqlite_path=explicit)
    try:
        for stmt in schema_statements(conn.backend):
            conn.execute(stmt)

        if not conn.execute("SELECT id FROM users WHERE username = ?", ("admin",)).fetchone():
            default_pw = os.environ.get("ADMIN_PASSWORD", "kantin123")
            conn.execute(
                "INSERT INTO users(username, password_hash) VALUES (?, ?)",
                ("admin", generate_password_hash(default_pw)),
            )

        if not conn.execute("SELECT id FROM menu_items LIMIT 1").fetchone():
            demo_items = [
                ("Nasi Ayam Geprek", "Nasi hangat, ayam geprek renyah, sambal bawang, dan lalapan.", "Makanan", 15000, 20),
                ("Nasi Telur Sambal", "Nasi pulen, telur dadar krispi, sambal terasi, dan sayuran.", "Makanan", 12000, 18),
                ("Mie Goreng", "Mie goreng rumahan dengan telur, sawi, dan acar segar.", "Makanan", 13000, 15),
                ("Roti Bakar Cokelat", "Roti panggang mentega dengan selai cokelat lumer.", "Camilan", 10000, 12),
                ("Es Teh", "Teh melati manis dingin yang menyegarkan.", "Minuman", 4000, 30),
                ("Kopi Susu", "Es kopi susu gula aren racikan kantin.", "Minuman", 10000, 15),
            ]
            for item in demo_items:
                conn.execute(
                    "INSERT INTO menu_items(name, description, category, price, stock) VALUES (?, ?, ?, ?, ?)",
                    item,
                )

        conn.commit()
        _initialized_dbs.add(_init_key(db_path))
    finally:
        conn.close()


def ensure_db() -> None:
    """Pastikan skema database sudah siap saat aplikasi dijalankan lewat WSGI/Vercel."""
    key = _init_key()
    explicit = app.config.get("DATABASE")
    sqlite_target = explicit or (None if is_postgres_mode() else DB)
    missing_sqlite_file = bool(sqlite_target and not os.path.exists(sqlite_target))
    if key not in _initialized_dbs or missing_sqlite_file:
        init_db(explicit)


def get_csrf_token() -> str:
    """Ambil atau buat token CSRF per-sesi."""
    token = session.get("_csrf_token")
    if not token:
        token = secrets.token_urlsafe(32)
        session["_csrf_token"] = token
    return token


def is_safe_redirect(target: str | None) -> bool:
    """Pastikan URL redirect hanya menuju path relatif di origin yang sama."""
    if not target or not target.startswith("/") or target.startswith("//"):
        return False
    parsed = urlparse(target)
    return not parsed.scheme and not parsed.netloc


def normalize_contact(raw: str) -> str:
    """Bersihkan nomor kontak dari spasi atau tanda hubung."""
    return re.sub(r"[\s\-()]+", "", raw.strip())


def is_valid_contact(raw: str) -> bool:
    """Validasi nomor telepon/WhatsApp (8-15 digit, boleh diawali '+')."""
    cleaned = normalize_contact(raw)
    return bool(re.fullmatch(r"\+?\d{8,15}", cleaned))


def menu_kind(item) -> str:
    """Tentukan jenis visual vektor untuk ilustrasi kartu menu."""
    name = (item["name"] or "").lower()
    cat = (item["category"] or "").lower()
    if "kopi" in name:
        return "coffee"
    if "teh" in name or "jus" in name or "es " in name or cat == "minuman":
        return "drink"
    if "mie" in name or "bakso" in name or "soto" in name:
        return "noodle"
    if "telur" in name:
        return "egg"
    if "ayam" in name or "bebek" in name:
        return "chicken"
    if "roti" in name or "kue" in name or cat == "camilan":
        return "bakery"
    return "meal"


def menu_emoji(item) -> str:
    """Pilih ikon representatif berdasarkan nama atau kategori menu."""
    kind = menu_kind(item)
    return {
        "coffee": "☕",
        "drink": "🧋",
        "noodle": "🍜",
        "egg": "🍳",
        "chicken": "🍗",
        "bakery": "🍞",
    }.get(kind, "🍽️")


def pickup_bounds(now: datetime | None = None) -> tuple[datetime, datetime, datetime]:
    """Hitung batas waktu ambil minimal (+15m), maksimal (+2d), dan default (+30m)."""
    current = (now or jakarta_now()).replace(second=0, microsecond=0)
    return (
        current + timedelta(minutes=15),
        current + timedelta(days=2),
        current + timedelta(minutes=30),
    )


def _client_key() -> str:
    forwarded = (request.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
    return forwarded or request.remote_addr or "local"


def _recent_login_failures(conn: DatabaseConnection, key: str, now_ts: float) -> list[float]:
    """Ambil dan bersihkan catatan kegagalan login di luar jendela waktu."""
    cutoff = now_ts - LOGIN_WINDOW_SECONDS
    conn.execute("DELETE FROM login_failures WHERE attempted_at <= ?", (cutoff,))
    rows = conn.execute(
        "SELECT attempted_at FROM login_failures WHERE client_key = ? ORDER BY attempted_at ASC",
        (key,),
    ).fetchall()
    conn.commit()
    return [float(r["attempted_at"]) for r in rows]


def seller(fn):
    """Decorator pembatas akses khusus penjual yang sudah login."""

    @wraps(fn)
    def wrap(*args, **kwargs):
        if not session.get("seller"):
            return redirect(url_for("login", next=request.full_path.rstrip("?")))
        return fn(*args, **kwargs)

    return wrap


@app.before_request
def check_csrf():
    """Validasi token CSRF pada seluruh permintaan mutasi."""
    if request.method in ("POST", "PUT", "PATCH", "DELETE") and app.config.get("CSRF_ENABLED", True):
        expected = session.get("_csrf_token")
        submitted = request.form.get("csrf_token") or request.headers.get("X-CSRF-Token")
        if not expected or not submitted or not secrets.compare_digest(str(expected), str(submitted)):
            abort(400, description="Sesi formulir tidak valid atau kedaluwarsa. Muat ulang halaman dan coba lagi.")


@app.after_request
def add_security_headers(response):
    """Tambahkan header keamanan standar pada setiap respons."""
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.context_processor
def inject_globals():
    """Sediakan token CSRF, ringkasan keranjang, dan helper UI ke semua template."""
    cart = session.get("cart", {})
    cart_count = 0
    cart_total = 0
    valid_ids = []
    for raw_id, qty in cart.items():
        try:
            q = max(0, int(qty))
            item_id = int(raw_id)
        except (TypeError, ValueError):
            continue
        if q > 0:
            cart_count += q
            valid_ids.append((item_id, q))

    if valid_ids:
        try:
            conn = db()
            placeholders = ",".join("?" for _ in valid_ids)
            rows = conn.execute(
                f"SELECT id, price FROM menu_items WHERE id IN ({placeholders})",
                [item_id for item_id, _ in valid_ids],
            ).fetchall()
            price_map = {r["id"]: r["price"] for r in rows}
            for item_id, q in valid_ids:
                cart_total += price_map.get(item_id, 0) * q
        except DatabaseConfigError:
            cart_total = 0

    return {
        "csrf_token": get_csrf_token,
        "cart_count": cart_count,
        "cart_total": cart_total,
        "menu_emoji": menu_emoji,
        "menu_kind": menu_kind,
        "status_badge": lambda s: STATUS_BADGE_MAP.get(s, "pending"),
    }


@app.template_filter("idr")
def format_idr(value) -> str:
    """Format angka ke format mata uang Rupiah."""
    try:
        amount = int(value or 0)
    except (TypeError, ValueError):
        amount = 0
    return "Rp" + format(amount, ",.0f").replace(",", ".")


def _load_cart_rows(conn: DatabaseConnection) -> tuple[list[tuple], int, list[str]]:
    """Muat isi keranjang beserta status ketersediaan terbaru dari database."""
    raw_cart = session.get("cart", {})
    rows = []
    total = 0
    warnings = []
    cleaned_cart = {}

    for key, raw_qty in raw_cart.items():
        try:
            qty = int(raw_qty)
            item_id = int(key)
        except (TypeError, ValueError):
            continue
        if qty < 1:
            continue
        item = conn.execute("SELECT * FROM menu_items WHERE id = ?", (item_id,)).fetchone()
        if not item:
            continue
        cleaned_cart[str(item["id"])] = qty
        subtotal = item["price"] * qty
        rows.append((item, qty, subtotal))
        total += subtotal
        if not item["available"] or item["stock"] < 1:
            warnings.append(f"{item['name']} sedang tidak tersedia atau stoknya habis.")
        elif qty > item["stock"]:
            warnings.append(f"Stok {item['name']} tersisa {item['stock']} (di keranjang {qty}).")

    if cleaned_cart != raw_cart:
        session["cart"] = cleaned_cart
    return rows, total, warnings


@app.get("/favicon.ico")
def favicon():
    """Sajikan ikon aplikasi SVG agar browser tidak mencatat 404 favicon."""
    return send_from_directory(
        os.path.join(ROOT, "static"),
        "favicon.svg",
        mimetype="image/svg+xml",
    )


@app.route("/")
def index():
    """Halaman katalog menu kantin dengan pencarian dan filter kategori."""
    conn = db()
    q = request.args.get("q", "").strip()
    active_category = request.args.get("category", "").strip()

    category_rows = conn.execute(
        "SELECT DISTINCT category FROM menu_items WHERE available = 1 AND stock > 0 ORDER BY category"
    ).fetchall()
    categories = [row["category"] for row in category_rows]

    sql = "SELECT * FROM menu_items WHERE available = 1 AND stock > 0"
    params: list = []
    if active_category:
        sql += " AND category = ?"
        params.append(active_category)
    if q:
        sql += " AND (LOWER(name) LIKE ? OR LOWER(description) LIKE ?)"
        like = f"%{q.lower()}%"
        params.extend([like, like])
    sql += " ORDER BY category, name"

    items = conn.execute(sql, params).fetchall()
    cart = session.get("cart", {})
    return render_template(
        "index.html",
        items=items,
        categories=categories,
        active_category=active_category,
        search_query=q,
        cart=cart,
    )


@app.post("/cart/add/<int:item_id>")
def add(item_id: int):
    """Tambahkan item menu ke keranjang belanja."""
    item = db().execute(
        "SELECT * FROM menu_items WHERE id = ? AND available = 1", (item_id,)
    ).fetchone()
    next_url = request.form.get("next")
    redirect_target = next_url if is_safe_redirect(next_url) else url_for("index")

    if not item or item["stock"] < 1:
        flash("Menu tidak tersedia atau stok habis.", "error")
        return redirect(redirect_target)

    try:
        qty = int(request.form.get("qty", 1))
    except (TypeError, ValueError):
        flash("Jumlah pesanan tidak valid.", "error")
        return redirect(redirect_target)

    if qty < 1 or qty > 20:
        flash("Jumlah penambahan per aksi harus antara 1 sampai 20.", "error")
        return redirect(redirect_target)

    cart = dict(session.get("cart", {}))
    current_qty = int(cart.get(str(item_id), 0))
    if current_qty + qty > item["stock"]:
        flash(f"Jumlah {item['name']} melebihi stok tersedia ({item['stock']}).", "error")
    else:
        cart[str(item_id)] = current_qty + qty
        session["cart"] = cart
        flash(f"{item['name']} (+{qty}) ditambahkan ke keranjang.", "ok")
        if next_url and is_safe_redirect(next_url) and "#" not in next_url:
            redirect_target = f"{next_url}#menu"
    return redirect(redirect_target)


@app.route("/cart", methods=["GET", "POST"])
def cart():
    """Kelola jumlah item dalam keranjang belanja."""
    conn = db()
    rows, total, warnings = _load_cart_rows(conn)

    if request.method == "POST":
        remove_id = request.form.get("remove")
        if remove_id:
            updated = dict(session.get("cart", {}))
            updated.pop(str(remove_id), None)
            session["cart"] = updated
            flash("Menu dihapus dari keranjang.", "ok")
            return redirect(url_for("cart"))

        new_cart = {}
        invalid = []
        for item, old_qty, _ in rows:
            key = str(item["id"])
            raw = request.form.get(key, str(old_qty))
            try:
                qty = int(raw)
            except (TypeError, ValueError):
                invalid.append(item["name"])
                new_cart[key] = old_qty
                continue

            if qty == 0:
                continue
            if not item["available"] or item["stock"] < 1:
                invalid.append(f"{item['name']} (habis/nonaktif)")
                continue
            if qty < 1 or qty > item["stock"]:
                invalid.append(item["name"])
                new_cart[key] = min(old_qty, item["stock"]) if item["stock"] > 0 else old_qty
            else:
                new_cart[key] = qty

        session["cart"] = new_cart
        if invalid:
            flash(
                "Jumlah tidak valid atau melebihi stok untuk: "
                + ", ".join(invalid)
                + ". Periksa stok dan jumlah.",
                "error",
            )
        else:
            flash("Keranjang berhasil diperbarui.", "ok")
        return redirect(url_for("cart"))

    return render_template("cart.html", rows=rows, total=total, warnings=warnings)


@app.route("/checkout", methods=["GET", "POST"])
def checkout():
    """Konfirmasi pesanan, pilih waktu pengambilan, dan simpan transaksi atomik."""
    conn = db()
    rows, total, warnings = _load_cart_rows(conn)
    valid_rows = [
        (it, q, sub) for it, q, sub in rows if it["available"] and it["stock"] >= q
    ]

    if not rows or len(valid_rows) != len(rows):
        if warnings:
            flash(" ".join(warnings) + " Perbarui keranjang sebelum checkout.", "error")
            return redirect(url_for("cart"))
        flash("Keranjang masih kosong.", "error")
        return redirect(url_for("index"))

    min_pickup, max_pickup, default_pickup = pickup_bounds()
    form_data = {
        "customer": "",
        "contact": "",
        "pickup": default_pickup.strftime("%Y-%m-%dT%H:%M"),
        "notes": "",
    }

    if request.method == "POST":
        customer = request.form.get("customer", "").strip()
        contact = request.form.get("contact", "").strip()
        pickup_raw = request.form.get("pickup", "").strip()
        notes = request.form.get("notes", "").strip()[:300]
        form_data = {
            "customer": customer,
            "contact": contact,
            "pickup": pickup_raw,
            "notes": notes,
        }

        try:
            when = datetime.strptime(pickup_raw, "%Y-%m-%dT%H:%M")
        except ValueError:
            when = None

        now = jakarta_now()
        errors = []
        if len(customer) < 2 or len(customer) > 80:
            errors.append("Nama pemesan harus 2–80 karakter.")
        if not is_valid_contact(contact):
            errors.append("Nomor WhatsApp/telepon harus 8–15 digit angka.")
        if not when or not (now + timedelta(minutes=14) <= when <= now + timedelta(days=2, minutes=1)):
            errors.append("Waktu pengambilan harus antara 15 menit hingga 2 hari ke depan.")

        if errors:
            flash(" ".join(errors), "error")
            return render_template(
                "checkout.html",
                rows=valid_rows,
                total=total,
                form_data=form_data,
                min_pickup=min_pickup.strftime("%Y-%m-%dT%H:%M"),
                max_pickup=max_pickup.strftime("%Y-%m-%dT%H:%M"),
            )

        try:
            conn.begin_write()
            lock_clause = conn.select_for_update_clause()
            recomputed_total = 0
            verified_items = []
            for item, qty, _ in valid_rows:
                fresh = conn.execute(
                    f"SELECT id, name, price, stock, available FROM menu_items WHERE id = ?{lock_clause}",
                    (item["id"],),
                ).fetchone()
                if not fresh or not fresh["available"] or fresh["stock"] < qty:
                    raise ValueError("Stok berubah")
                subtotal = fresh["price"] * qty
                recomputed_total += subtotal
                verified_items.append((fresh, qty, subtotal))

            code = ""
            for _ in range(5):
                candidate = "KO-" + secrets.token_hex(3).upper()
                if not conn.execute("SELECT id FROM orders WHERE code = ?", (candidate,)).fetchone():
                    code = candidate
                    break
            if not code:
                raise ValueError("Gagal membuat kode pesanan unik")

            order_id = conn.insert_returning_id(
                "INSERT INTO orders(code, customer, contact, pickup, notes, total) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    code,
                    customer,
                    normalize_contact(contact),
                    when.strftime("%Y-%m-%d %H:%M"),
                    notes,
                    recomputed_total,
                ),
            )

            for fresh, qty, subtotal in verified_items:
                conn.execute(
                    "INSERT INTO order_items(order_id, menu_id, name, price, qty, subtotal) VALUES (?, ?, ?, ?, ?, ?)",
                    (order_id, fresh["id"], fresh["name"], fresh["price"], qty, subtotal),
                )
                conn.execute(
                    "UPDATE menu_items SET stock = stock - ? WHERE id = ?",
                    (qty, fresh["id"]),
                )

            conn.commit()
            session.pop("cart", None)
            recent = list(session.get("recent_orders", []))
            if code in recent:
                recent.remove(code)
            recent.insert(0, code)
            session["recent_orders"] = recent[:5]
            return redirect(url_for("confirmation", code=code))
        except (sqlite3.Error, ValueError, Exception):
            conn.rollback()
            flash("Pesanan gagal disimpan karena stok berubah. Silakan periksa keranjang.", "error")
            return redirect(url_for("cart"))

    return render_template(
        "checkout.html",
        rows=valid_rows,
        total=total,
        form_data=form_data,
        min_pickup=min_pickup.strftime("%Y-%m-%dT%H:%M"),
        max_pickup=max_pickup.strftime("%Y-%m-%dT%H:%M"),
    )


@app.route("/order/<code>")
def confirmation(code: str):
    """Halaman konfirmasi dan status pesanan berdasarkan kode pesanan."""
    normalized = code.strip().upper()
    conn = db()
    order = conn.execute("SELECT * FROM orders WHERE code = ?", (normalized,)).fetchone()
    if not order:
        abort(404)
    items = conn.execute("SELECT * FROM order_items WHERE order_id = ?", (order["id"],)).fetchall()
    return render_template(
        "confirmation.html",
        order=order,
        items=items,
        steps=ACTIVE_STATUSES + ["Selesai"],
    )


@app.get("/api/order/<code>")
def order_status_api(code: str):
    """Endpoint JSON ringan untuk memantau perubahan status pesanan."""
    normalized = code.strip().upper()
    order = db().execute("SELECT code, status FROM orders WHERE code = ?", (normalized,)).fetchone()
    if not order:
        return {"error": "not_found"}, 404
    return {"code": order["code"], "status": order["status"]}


@app.route("/track", methods=["GET", "POST"])
def track():
    """Halaman pelacakan status pesanan menggunakan kode pesanan."""
    code = ""
    recent_orders = session.get("recent_orders", [])
    if request.method == "POST":
        code = request.form.get("code", "").strip().upper()
        if not code:
            flash("Masukkan kode pesanan terlebih dahulu (contoh: KO-A1B2C3).", "error")
            return render_template("track.html", code=code, recent_orders=recent_orders)
        order = db().execute("SELECT code FROM orders WHERE code = ?", (code,)).fetchone()
        if not order:
            flash(f"Pesanan dengan kode {code} tidak ditemukan.", "error")
            return render_template("track.html", code=code, recent_orders=recent_orders)
        return redirect(url_for("confirmation", code=order["code"]))

    query_code = request.args.get("code", "").strip().upper()
    if query_code:
        order = db().execute("SELECT code FROM orders WHERE code = ?", (query_code,)).fetchone()
        if order:
            return redirect(url_for("confirmation", code=order["code"]))
        flash(f"Pesanan dengan kode {query_code} tidak ditemukan.", "error")
        code = query_code
    return render_template("track.html", code=code, recent_orders=recent_orders)


@app.route("/login", methods=["GET", "POST"])
def login():
    """Halaman masuk penjual dengan pembatasan percobaan gagal persisten di database."""
    next_url = request.args.get("next") or request.form.get("next") or ""
    if session.get("seller"):
        return redirect(next_url if is_safe_redirect(next_url) else url_for("admin"))

    if request.method == "POST":
        conn = db()
        now_ts = jakarta_now().timestamp()
        client_key = _client_key()
        recent_failures = _recent_login_failures(conn, client_key, now_ts)
        if len(recent_failures) >= MAX_LOGIN_ATTEMPTS:
            wait_seconds = max(1, int(LOGIN_WINDOW_SECONDS - (now_ts - recent_failures[0])))
            flash(
                f"Terlalu banyak percobaan login gagal. Coba lagi dalam {wait_seconds} detik.",
                "error",
            )
            return render_template("login.html", next_url=next_url), 429

        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        user = conn.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
        if user and check_password_hash(user["password_hash"], password):
            conn.execute("DELETE FROM login_failures WHERE client_key = ?", (client_key,))
            conn.commit()
            session.clear()
            session["seller"] = user["id"]
            return redirect(next_url if is_safe_redirect(next_url) else url_for("admin"))

        conn.execute(
            "INSERT INTO login_failures(client_key, attempted_at) VALUES (?, ?)",
            (client_key, now_ts),
        )
        conn.commit()
        flash("Username atau password salah.", "error")
    return render_template("login.html", next_url=next_url)


@app.post("/logout")
@seller
def logout():
    """Keluar dari sesi penjual."""
    session.clear()
    flash("Anda telah keluar dari panel penjual.", "ok")
    return redirect(url_for("index"))


@app.route("/admin")
@seller
def admin():
    """Dashboard penjual: ringkasan statistik, filter status, dan detail item tiap pesanan."""
    conn = db()
    status_filter = request.args.get("status", "").strip()
    search = request.args.get("q", "").strip()

    sql = "SELECT * FROM orders WHERE 1=1"
    params: list = []
    if status_filter and status_filter in ORDER_STATUSES:
        sql += " AND status = ?"
        params.append(status_filter)
    if search:
        sql += " AND (UPPER(code) LIKE ? OR LOWER(customer) LIKE ?)"
        params.extend([f"%{search.upper()}%", f"%{search.lower()}%"])
    sql += " ORDER BY id DESC LIMIT 100"

    orders = conn.execute(sql, params).fetchall()
    order_ids = [o["id"] for o in orders]
    items_by_order: dict[int, list] = {oid: [] for oid in order_ids}
    if order_ids:
        placeholders = ",".join("?" for _ in order_ids)
        rows = conn.execute(
            f"SELECT * FROM order_items WHERE order_id IN ({placeholders}) ORDER BY id",
            order_ids,
        ).fetchall()
        for row in rows:
            items_by_order[row["order_id"]].append(row)

    raw_counts = {
        r["status"]: r["n"]
        for r in conn.execute("SELECT status, COUNT(*) AS n FROM orders GROUP BY status").fetchall()
    }
    counts = [{"status": s, "n": raw_counts.get(s, 0)} for s in ORDER_STATUSES]
    revenue_row = conn.execute(
        "SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE status != 'Ditolak'"
    ).fetchone()

    return render_template(
        "admin.html",
        orders=orders,
        items_by_order=items_by_order,
        counts=counts,
        total_revenue=revenue_row["total"],
        active_count=sum(raw_counts.get(s, 0) for s in ACTIVE_STATUSES),
        ready_count=raw_counts.get("Siap diambil", 0),
        quick_next=QUICK_NEXT_STATUS,
        statuses=ORDER_STATUSES,
        status_filter=status_filter,
        search=search,
    )


@app.post("/admin/order/<int:order_id>")
@seller
def status(order_id: int):
    """Perbarui status pesanan; kembalikan stok jika pesanan ditolak."""
    new_status = request.form.get("status", "").strip()
    if new_status not in ORDER_STATUSES:
        abort(400)

    conn = db()
    try:
        conn.begin_write()
        lock_clause = conn.select_for_update_clause()
        order = conn.execute(
            f"SELECT * FROM orders WHERE id = ?{lock_clause}", (order_id,)
        ).fetchone()
        if not order:
            conn.rollback()
            abort(404)

        current_status = order["status"]
        if current_status == new_status:
            conn.rollback()
            flash(f"Status pesanan {order['code']} tetap {new_status}.", "ok")
            return redirect(url_for("admin"))

        if current_status == "Ditolak":
            conn.rollback()
            flash(
                f"Pesanan {order['code']} sudah ditolak dan stoknya telah dikembalikan.",
                "error",
            )
            return redirect(url_for("admin"))

        if new_status == "Ditolak":
            ordered_items = conn.execute(
                "SELECT menu_id, qty FROM order_items WHERE order_id = ?", (order_id,)
            ).fetchall()
            for item in ordered_items:
                if item["menu_id"] is not None:
                    conn.execute(
                        "UPDATE menu_items SET stock = stock + ? WHERE id = ?",
                        (item["qty"], item["menu_id"]),
                    )
        conn.execute("UPDATE orders SET status = ? WHERE id = ?", (new_status, order_id))
        conn.commit()
        if new_status == "Ditolak":
            flash(f"Pesanan {order['code']} ditolak dan stok menu telah dikembalikan.", "ok")
        else:
            flash(f"Status pesanan {order['code']} diubah menjadi {new_status}.", "ok")
    except (sqlite3.Error, Exception):
        conn.rollback()
        flash("Gagal memperbarui status pesanan.", "error")

    return redirect(url_for("admin"))


def _parse_menu_form(form) -> tuple[dict | None, str | None]:
    """Validasi input tambah/ubah menu dari panel penjual."""
    name = form.get("name", "").strip()
    category = form.get("category", "Makanan").strip() or "Makanan"
    description = form.get("description", "").strip()[:200]
    try:
        price = int(form.get("price", ""))
        stock = int(form.get("stock", ""))
    except (TypeError, ValueError):
        return None, "Harga dan stok harus berupa bilangan bulat."

    if len(name) < 2 or len(name) > 80:
        return None, "Nama menu harus 2–80 karakter."
    if len(category) > 30:
        return None, "Kategori maksimal 30 karakter."
    if price < 0 or price > MAX_PRICE:
        return None, f"Harga harus antara Rp0 sampai Rp{MAX_PRICE:,}.".replace(",", ".")
    if stock < 0 or stock > MAX_STOCK:
        return None, f"Stok harus antara 0 sampai {MAX_STOCK}."

    return {
        "name": name,
        "category": category,
        "description": description,
        "price": price,
        "stock": stock,
    }, None


@app.route("/admin/menu", methods=["GET", "POST"])
@seller
def menus():
    """Halaman manajemen menu untuk menambah, mencari, dan mengelola daftar menu."""
    conn = db()
    if request.method == "POST":
        parsed, error = _parse_menu_form(request.form)
        if error:
            flash(error, "error")
        else:
            conn.execute(
                "INSERT INTO menu_items(name, description, category, price, stock) VALUES (?, ?, ?, ?, ?)",
                (
                    parsed["name"],
                    parsed["description"],
                    parsed["category"],
                    parsed["price"],
                    parsed["stock"],
                ),
            )
            conn.commit()
            flash(f"Menu {parsed['name']} berhasil ditambahkan.", "ok")
        return redirect(url_for("menus"))

    all_items = conn.execute("SELECT * FROM menu_items ORDER BY category, name").fetchall()
    active_menu_count = sum(1 for item in all_items if item["available"] and item["stock"] > 0)
    low_stock_count = sum(1 for item in all_items if item["stock"] <= 5)

    q = request.args.get("q", "").strip().lower()
    items = [
        item
        for item in all_items
        if not q or q in item["name"].lower() or q in item["category"].lower()
    ]
    return render_template(
        "menus.html",
        items=items,
        total_menu_count=len(all_items),
        categories=MENU_CATEGORIES,
        active_menu_count=active_menu_count,
        low_stock_count=low_stock_count,
        search_query=request.args.get("q", "").strip(),
    )


@app.post("/admin/menu/<int:item_id>")
@seller
def update_menu(item_id: int):
    """Perbarui detail, harga, stok, atau status tampil menu."""
    conn = db()
    existing = conn.execute("SELECT id FROM menu_items WHERE id = ?", (item_id,)).fetchone()
    if not existing:
        abort(404)

    parsed, error = _parse_menu_form(request.form)
    if error:
        flash(error, "error")
        return redirect(url_for("menus"))

    available = 1 if request.form.get("available") else 0
    conn.execute(
        """
        UPDATE menu_items
        SET name = ?, category = ?, description = ?, price = ?, stock = ?, available = ?
        WHERE id = ?
        """,
        (
            parsed["name"],
            parsed["category"],
            parsed["description"],
            parsed["price"],
            parsed["stock"],
            available,
            item_id,
        ),
    )
    conn.commit()
    flash(f"Menu {parsed['name']} berhasil diperbarui.", "ok")
    return redirect(url_for("menus"))


@app.post("/admin/menu/<int:item_id>/delete")
@seller
def delete_menu(item_id: int):
    """Hapus menu dari katalog (riwayat pesanan tetap aman karena ON DELETE SET NULL)."""
    conn = db()
    existing = conn.execute("SELECT id, name FROM menu_items WHERE id = ?", (item_id,)).fetchone()
    if not existing:
        abort(404)
    conn.execute("DELETE FROM menu_items WHERE id = ?", (item_id,))
    conn.commit()
    flash(f"Menu {existing['name']} telah dihapus.", "ok")
    return redirect(url_for("menus"))


@app.get("/health")
def health():
    """Endpoint pemeriksaan kesehatan aplikasi dan database."""
    try:
        conn = db()
        conn.execute("SELECT 1").fetchone()
        return {
            "status": "ok",
            "app": "KantinOrder",
            "db": conn.backend,
            "secret_configured": app.secret_key != "dev-only-change-this-secret",
        }
    except DatabaseConfigError as exc:
        return {
            "status": "misconfigured",
            "app": "KantinOrder",
            "db": "missing_database_url",
            "message": str(exc),
        }, 503
    except Exception:
        return {"status": "error", "app": "KantinOrder", "db": "error"}, 503


@app.errorhandler(DatabaseConfigError)
def db_misconfigured(error):
    return (
        render_template(
            "error.html",
            code=503,
            title="Database produksi belum dikonfigurasi",
            message=str(error),
        ),
        503,
    )


@app.errorhandler(400)
def bad_request(error):
    return (
        render_template(
            "error.html",
            code=400,
            title="Permintaan tidak valid",
            message=str(error.description),
        ),
        400,
    )


@app.errorhandler(404)
def missing(error):
    return render_template("404.html"), 404


if __name__ == "__main__":
    init_db()
    app.run(
        host="127.0.0.1",
        port=int(os.environ.get("PORT", 5000)),
        debug=os.environ.get("FLASK_DEBUG") == "1",
    )
