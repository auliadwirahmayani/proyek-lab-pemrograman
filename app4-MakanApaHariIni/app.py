"""Makan Apa Hari Ini: pengacak makanan berbasis lokasi (Flask + SQLite)."""
import math
import os
import random
import shutil
import sqlite3
import tempfile
from datetime import datetime, timedelta, timezone

from flask import Flask, g, jsonify, render_template, request

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # python-dotenv opsional; variabel bisa diset lewat environment
    pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BUNDLED_DB_PATH = os.path.join(BASE_DIR, "makanapahariini.db")
IS_EPHEMERAL_RUNTIME = bool(
    not os.environ.get("DATABASE_PATH")
    and (os.environ.get("VERCEL") or not os.access(BASE_DIR, os.W_OK))
)


def resolve_db_path():
    explicit = os.environ.get("DATABASE_PATH")
    if explicit:
        return explicit
    if IS_EPHEMERAL_RUNTIME:
        return os.path.join(tempfile.gettempdir(), "makanapahariini.db")
    return BUNDLED_DB_PATH


DB_PATH = resolve_db_path()
DEFAULT_LAT = float(os.environ.get("DEFAULT_LAT", "-7.0500"))  # Tembalang, Semarang
DEFAULT_LNG = float(os.environ.get("DEFAULT_LNG", "110.4380"))
RECENT_DAYS = 14  # jendela "Hits": jumlah ulasan dalam 14 hari terakhir
NEW_DAYS = 30  # resto dianggap "Baru" bila dibuat dalam 30 hari terakhir

app = Flask(
    __name__,
    template_folder=os.path.join(BASE_DIR, "templates"),
    static_folder=os.path.join(BASE_DIR, "static"),
)
app.json.ensure_ascii = False

SCHEMA = """
CREATE TABLE IF NOT EXISTS restaurants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    address TEXT,
    lat REAL,
    lng REAL,
    description TEXT,
    hours TEXT,
    created_at TEXT NOT NULL,
    search_query TEXT,
    source_url TEXT,
    source_note TEXT,
    place_id TEXT UNIQUE,
    maps_uri TEXT,
    google_rating REAL,
    google_count INTEGER NOT NULL DEFAULT 0,
    fetched_at TEXT,
    data_source TEXT NOT NULL DEFAULT 'kurasi'
);
CREATE TABLE IF NOT EXISTS live_cache (
    cache_key TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    fetched_at TEXT NOT NULL,
    added_count INTEGER NOT NULL DEFAULT 0,
    total_found INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    price_note TEXT NOT NULL DEFAULT '',
    description TEXT
);
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'pengguna',
    author_url TEXT
);
CREATE INDEX IF NOT EXISTS idx_menu_restaurant ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_reviews_restaurant ON reviews(restaurant_id, created_at);
"""


# ---------------------------------------------------------------- database
def get_db():
    if "db" not in g:
        if DB_PATH != BUNDLED_DB_PATH and not os.path.exists(DB_PATH):
            init_db()
        g.db = sqlite3.connect(DB_PATH)
        g.db.row_factory = sqlite3.Row
        g.db.execute("PRAGMA foreign_keys = ON")
    return g.db


@app.teardown_appcontext
def close_db(_exc):
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db():
    if IS_EPHEMERAL_RUNTIME and not os.path.exists(DB_PATH) and os.path.exists(BUNDLED_DB_PATH):
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        shutil.copy2(BUNDLED_DB_PATH, DB_PATH)
    db = sqlite3.connect(DB_PATH)
    db.executescript(SCHEMA)
    cols = {row[1] for row in db.execute("PRAGMA table_info(restaurants)").fetchall()}
    if "data_source" not in cols:
        db.execute("ALTER TABLE restaurants ADD COLUMN data_source TEXT NOT NULL DEFAULT 'kurasi'")
    if db.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0] == 0:
        from seed_data import seed

        seed(db)
    db.commit()
    db.close()


# ----------------------------------------------------------------- helpers
def iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def now_utc():
    return datetime.now(timezone.utc)


def haversine_km(lat1, lng1, lat2, lng2):
    r = 6371.0088
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def num_arg(name, lo=None, hi=None):
    raw = request.args.get(name)
    if raw in (None, ""):
        return None
    try:
        value = float(raw)
    except ValueError:
        return None
    if math.isnan(value) or math.isinf(value):
        return None
    if (lo is not None and value < lo) or (hi is not None and value > hi):
        return None
    return value


def get_filters():
    lat, lng = num_arg("lat", -90, 90), num_arg("lng", -180, 180)
    if lat is None or lng is None:
        lat = lng = None
    return {
        "lat": lat,
        "lng": lng,
        "radius": num_arg("radius", 0.1, 500),
        "category": (request.args.get("category") or "").strip() or None,
        "q": (request.args.get("q") or "").strip().lower() or None,
        "min_price": num_arg("min_price", 0),
        "max_price": num_arg("max_price", 0),
        "min_rating": num_arg("min_rating", 0, 5),
    }


def load_restaurants(db, restaurant_id=None):
    recent_cutoff = iso(now_utc() - timedelta(days=RECENT_DAYS))
    new_cutoff = iso(now_utc() - timedelta(days=NEW_DAYS))
    sql = """
        SELECT r.id, r.name, r.category, r.address, r.lat, r.lng, r.description, r.hours,
               r.created_at, r.maps_uri, r.google_rating, r.google_count, r.source_url, r.source_note,
               r.data_source,
          (SELECT MIN(price) FROM menu_items m WHERE m.restaurant_id = r.id) AS price_min,
          (SELECT MAX(price) FROM menu_items m WHERE m.restaurant_id = r.id) AS price_max,
          (SELECT GROUP_CONCAT(m.name, ' ') FROM menu_items m WHERE m.restaurant_id = r.id) AS menu_text,
          (SELECT COUNT(*) FROM reviews v
             WHERE v.restaurant_id = r.id AND v.source = 'pengguna') AS local_count,
          COALESCE((SELECT SUM(rating) FROM reviews v
             WHERE v.restaurant_id = r.id AND v.source = 'pengguna'), 0) AS local_sum,
          (SELECT COUNT(*) FROM reviews v
             WHERE v.restaurant_id = r.id AND v.created_at >= ?) AS recent_count
        FROM restaurants r
    """
    params = [recent_cutoff]
    if restaurant_id is not None:
        sql += " WHERE r.id = ?"
        params.append(restaurant_id)
    rows = []
    for row in db.execute(sql, params).fetchall():
        d = dict(row)
        g_count = d["google_count"] or 0
        g_rating = d["google_rating"] or 0
        total = g_count + d["local_count"]
        d["review_count"] = total
        d["avg_rating"] = round((g_rating * g_count + d["local_sum"]) / total, 2) if total else 0
        d["is_new"] = d["created_at"] >= new_cutoff
        d["has_coords"] = d["lat"] is not None and d["lng"] is not None
        d["distance_km"] = None
        rows.append(d)
    return rows


def matches_query(r, q):
    if not q:
        return True
    haystack = " ".join(
        part for part in (r["name"], r["category"], r["address"], r["description"], r.get("menu_text"))
        if part
    ).lower()
    return q in haystack


def filter_restaurants(rows, f, check_price=True):
    out = []
    for r in rows:
        if f["lat"] is not None and r["has_coords"]:
            r["distance_km"] = round(haversine_km(f["lat"], f["lng"], r["lat"], r["lng"]), 2)
        if f["lat"] is not None and f["radius"] is not None:
            # Resto tanpa koordinat tidak bisa dipastikan masuk radius.
            if r["distance_km"] is None or r["distance_km"] > f["radius"]:
                continue
        if f["category"] and r["category"] != f["category"]:
            continue
        if f.get("q") and not matches_query(r, f["q"]):
            continue
        if f["min_rating"] and r["avg_rating"] < f["min_rating"]:
            continue
        if check_price and (f["min_price"] is not None or f["max_price"] is not None):
            if r["price_min"] is None:
                continue
            lo = f["min_price"] or 0
            hi = f["max_price"] if f["max_price"] is not None else float("inf")
            if r["price_max"] < lo or r["price_min"] > hi:
                continue
        out.append(r)
    return out


PUBLIC_KEYS = (
    "id", "name", "category", "address", "lat", "lng", "description", "hours", "maps_uri",
    "price_min", "price_max", "avg_rating", "review_count", "google_count", "google_rating",
    "recent_count", "is_new", "distance_km", "has_coords", "source_url", "source_note", "data_source",
)


def public_restaurant(r):
    return {k: r[k] for k in PUBLIC_KEYS}


def sort_restaurants(rows, mode):
    far = float("inf")
    if mode == "hits":
        rows.sort(key=lambda r: (-r["recent_count"], -r["avg_rating"], -r["review_count"], r["name"]))
    elif mode == "baru":
        rows = [r for r in rows if r["is_new"]]
        rows.sort(key=lambda r: r["created_at"], reverse=True)
    elif mode == "populer":
        rows.sort(key=lambda r: (-r["review_count"], -r["avg_rating"], r["name"]))
    else:
        rows.sort(key=lambda r: (r["distance_km"] if r["distance_km"] is not None else far, r["name"]))
    return rows


# ------------------------------------------------------------------ routes
@app.get("/")
def index():
    from live_places import active_live_source

    config = {
        "mapsKey": os.environ.get("GOOGLE_MAPS_API_KEY", "").strip(),
        "defaultLat": DEFAULT_LAT,
        "defaultLng": DEFAULT_LNG,
        "liveSource": active_live_source(),
    }
    return render_template("index.html", config=config)


@app.get("/api/status")
def api_status():
    from live_places import active_live_source

    row = get_db().execute(
        "SELECT COUNT(*) AS total, "
        "SUM(CASE WHEN lat IS NULL OR lng IS NULL THEN 1 ELSE 0 END) AS no_coords FROM restaurants"
    ).fetchone()
    return jsonify(total=row["total"], no_coords=row["no_coords"] or 0, live_source=active_live_source())


@app.post("/api/places/sync")
def api_places_sync():
    from live_places import LiveFetchError, active_live_source, sync_live_area

    data = request.get_json(silent=True) or {}
    try:
        lat = float(data.get("lat"))
        lng = float(data.get("lng"))
    except (TypeError, ValueError):
        return jsonify(ok=False, error="Koordinat lat/lng tidak valid."), 400
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return jsonify(ok=False, error="Koordinat di luar jangkauan."), 400
    try:
        radius = float(data.get("radius") or 3.0)
    except (TypeError, ValueError):
        radius = 3.0
    radius = max(0.3, min(radius, 25.0))
    query = str(data.get("q") or "").strip() or None
    force = bool(data.get("force"))

    try:
        res = sync_live_area(get_db(), lat, lng, radius_km=radius, query=query, force=force)
        return jsonify(ok=True, **res)
    except LiveFetchError as err:
        return jsonify(ok=False, source=active_live_source(), cached=False, added=0, updated=0, total_found=0, warning=str(err))


@app.get("/api/categories")
def api_categories():
    rows = get_db().execute(
        "SELECT category, COUNT(*) AS total FROM restaurants GROUP BY category ORDER BY category"
    ).fetchall()
    return jsonify(categories=[dict(r) for r in rows])


@app.get("/api/restaurants")
def api_restaurants():
    f = get_filters()
    mode = request.args.get("list", "")
    limit = int(num_arg("limit", 1, 50) or 20)
    rows = filter_restaurants(load_restaurants(get_db()), f)
    rows = sort_restaurants(rows, mode)[:limit]
    return jsonify(count=len(rows), restaurants=[public_restaurant(r) for r in rows])


@app.get("/api/random")
def api_random():
    f = get_filters()
    exclude = set()
    for raw_x in request.args.get("exclude", "").split(","):
        raw_x = raw_x.strip()
        if raw_x.lstrip("-").isdigit() and raw_x not in ("", "-"):
            exclude.add(int(raw_x))
    db = get_db()
    rows = filter_restaurants(load_restaurants(db), f, check_price=False)
    if not rows:
        return jsonify(
            item=None,
            message="Tidak ada resto yang cocok. Coba perbesar radius atau longgarkan filter.",
        )
    ids = [r["id"] for r in rows]
    placeholders = ",".join("?" * len(ids))
    lo = f["min_price"] or 0
    hi = f["max_price"] if f["max_price"] is not None else 10**9
    items = [
        dict(i) for i in db.execute(
            f"SELECT id, restaurant_id, name, price, price_note, description FROM menu_items "
            f"WHERE restaurant_id IN ({placeholders}) AND price >= ? AND price <= ?",
            [*ids, lo, hi],
        ).fetchall()
    ]
    if f["min_price"] is None and f["max_price"] is None:
        with_menu = {i["restaurant_id"] for i in items}
        for r in rows:
            if r["id"] not in with_menu:
                items.append({
                    "id": -r["id"],
                    "restaurant_id": r["id"],
                    "name": f"Makan di {r['name']}",
                    "price": None,
                    "price_note": "",
                    "description": r["description"] or r["category"],
                })
    items = [i for i in items if i["id"] not in exclude]
    if not items:
        msg = "Semua menu yang cocok sudah kamu lewati." if exclude else (
            "Tidak ada menu di rentang harga itu. Coba ubah rentang harga."
        )
        return jsonify(item=None, message=msg)
    pick = random.choice(items)
    by_id = {r["id"]: r for r in rows}
    return jsonify(
        item=pick,
        restaurant=public_restaurant(by_id[pick["restaurant_id"]]),
        remaining=len(items) - 1,
    )


@app.get("/api/restaurants/<int:restaurant_id>")
def api_restaurant_detail(restaurant_id):
    db = get_db()
    rows = load_restaurants(db, restaurant_id)
    if not rows:
        return jsonify(error="Resto tidak ditemukan."), 404
    f = get_filters()
    r = rows[0]
    if f["lat"] is not None and r["has_coords"]:
        r["distance_km"] = round(haversine_km(f["lat"], f["lng"], r["lat"], r["lng"]), 2)
    menu = db.execute(
        "SELECT id, name, price, price_note, description FROM menu_items "
        "WHERE restaurant_id = ? ORDER BY price, name",
        (restaurant_id,),
    ).fetchall()
    reviews = db.execute(
        "SELECT id, author, rating, comment, created_at, source, author_url FROM reviews "
        "WHERE restaurant_id = ? ORDER BY created_at DESC, id DESC LIMIT 50",
        (restaurant_id,),
    ).fetchall()
    breakdown = {str(n): 0 for n in range(1, 6)}
    for row in db.execute(
        "SELECT rating, COUNT(*) AS total FROM reviews WHERE restaurant_id = ? GROUP BY rating",
        (restaurant_id,),
    ):
        breakdown[str(row["rating"])] = row["total"]
    return jsonify(
        restaurant=public_restaurant(r),
        menu=[dict(m) for m in menu],
        reviews=[dict(v) for v in reviews],
        breakdown=breakdown,
    )


@app.post("/api/restaurants/<int:restaurant_id>/reviews")
def api_add_review(restaurant_id):
    data = request.get_json(silent=True) or {}
    try:
        rating = int(data.get("rating"))
    except (TypeError, ValueError):
        rating = 0
    if not 1 <= rating <= 5:
        return jsonify(error="Rating harus berupa angka 1 sampai 5."), 400
    author = str(data.get("author") or "").strip()[:40] or "Anonim"
    comment = str(data.get("comment") or "").strip()[:500]
    db = get_db()
    if db.execute("SELECT 1 FROM restaurants WHERE id = ?", (restaurant_id,)).fetchone() is None:
        return jsonify(error="Resto tidak ditemukan."), 404
    db.execute(
        "INSERT INTO reviews (restaurant_id, author, rating, comment, created_at, source) "
        "VALUES (?, ?, ?, ?, ?, 'pengguna')",
        (restaurant_id, author, rating, comment, iso(now_utc())),
    )
    db.commit()
    return jsonify(ok=True), 201


init_db()

if __name__ == "__main__":
    app.run(
        host=os.environ.get("HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", "5000")),
        debug=os.environ.get("FLASK_DEBUG") == "1",
    )
