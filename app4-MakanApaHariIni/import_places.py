#!/usr/bin/env python3
"""Mengisi data resto dari Google Places API (New): koordinat, place_id, rating, dan (opsional) ulasan.

Contoh:
    python import_places.py                       # cari resto yang belum punya koordinat
    python import_places.py --refresh             # perbarui semua resto
    python import_places.py --with-reviews        # ikut simpan maksimal 5 ulasan Google per resto
    python import_places.py --discover "warung makan Tembalang" --category Nasi
    python import_places.py --dry-run             # hanya tampilkan hasil, tidak menulis ke database

Kunci dibaca dari GOOGLE_PLACES_API_KEY (atau GOOGLE_MAPS_API_KEY) di environment atau file .env.
Aktifkan "Places API (New)" dan penagihan di Google Cloud Console. Ini berjalan di server/komputermu,
jadi pakai kunci terpisah dari kunci peta di browser dan batasi dengan IP, bukan HTTP referrer.

Catatan syarat layanan: konten Google (rating, ulasan, koordinat) boleh disimpan sementara saja.
Jalankan ulang dengan --refresh paling lambat tiap 30 hari, dan tampilkan atribusi Google.
"""
import argparse
import difflib
import os
import re
import sqlite3
import sys
import time
from datetime import datetime, timedelta, timezone

import requests

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

SEARCH_URL = "https://places.googleapis.com/v1/places:searchText"
# Kotak kasar Kota Semarang; hasil di luar kotak ini diabaikan.
SEMARANG_BOX = {
    "low": {"latitude": -7.12, "longitude": 110.30},
    "high": {"latitude": -6.90, "longitude": 110.55},
}
BASE_FIELDS = [
    "places.id", "places.displayName", "places.formattedAddress", "places.location",
    "places.rating", "places.userRatingCount", "places.googleMapsUri", "places.primaryType",
]
NOISE_WORDS = {"warung", "rumah", "makan", "resto", "restoran", "semarang", "cabang", "depot", "kedai"}
DEFAULT_AGE_DAYS = 400
MAX_GOOGLE_REVIEWS = 5


class PlacesError(RuntimeError):
    pass


# ---------------------------------------------------------------- pencocokan
def normalize(text):
    words = re.sub(r"[^a-z0-9 ]+", " ", (text or "").lower()).split()
    return " ".join(w for w in words if w not in NOISE_WORDS)


def name_score(a, b):
    na, nb = normalize(a), normalize(b)
    if not na or not nb:
        return 0.0
    if len(min(na, nb, key=len)) >= 4 and (na in nb or nb in na):
        return 1.0
    return difflib.SequenceMatcher(None, na, nb).ratio()


def in_box(place):
    loc = place.get("location") or {}
    lat, lng = loc.get("latitude"), loc.get("longitude")
    if lat is None or lng is None:
        return False
    return (SEMARANG_BOX["low"]["latitude"] <= lat <= SEMARANG_BOX["high"]["latitude"]
            and SEMARANG_BOX["low"]["longitude"] <= lng <= SEMARANG_BOX["high"]["longitude"])


def pick_place(name, places, threshold=0.6):
    """Pilih hasil pencarian yang namanya paling mirip. None bila tidak ada yang cukup mirip."""
    best, best_score = None, 0.0
    for p in places:
        if not in_box(p):
            continue
        score = name_score(name, (p.get("displayName") or {}).get("text", ""))
        if score > best_score:
            best, best_score = p, score
    return (best, best_score) if best is not None and best_score >= threshold else (None, best_score)


# ------------------------------------------------------------------ Places API
def search_places(query, key, with_reviews=False, page_size=5, post=None):
    post = post or requests.post
    fields = BASE_FIELDS + (["places.reviews"] if with_reviews else [])
    resp = post(
        SEARCH_URL,
        json={
            "textQuery": query,
            "languageCode": "id",
            "regionCode": "ID",
            "pageSize": page_size,
            "locationRestriction": {"rectangle": SEMARANG_BOX},
        },
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": key,
            "X-Goog-FieldMask": ",".join(fields),
        },
        timeout=30,
    )
    if resp.status_code != 200:
        try:
            message = resp.json()["error"]["message"]
        except Exception:
            message = resp.text[:200]
        raise PlacesError(f"HTTP {resp.status_code}: {message}")
    return resp.json().get("places", [])


def iso_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_iso(publish_time):
    return (publish_time or iso_now())[:19] + "Z"


def store_reviews(db, restaurant_id, place):
    db.execute("DELETE FROM reviews WHERE restaurant_id = ? AND source = 'google'", (restaurant_id,))
    saved = 0
    for rv in (place.get("reviews") or [])[:MAX_GOOGLE_REVIEWS]:
        rating = int(rv.get("rating") or 0)
        if not 1 <= rating <= 5:
            continue
        attr = rv.get("authorAttribution") or {}
        db.execute(
            "INSERT INTO reviews (restaurant_id, author, rating, comment, created_at, source, author_url) "
            "VALUES (?, ?, ?, ?, ?, 'google', ?)",
            (
                restaurant_id,
                (attr.get("displayName") or "Pengguna Google")[:40],
                rating,
                ((rv.get("text") or {}).get("text") or "")[:500],
                to_iso(rv.get("publishTime")),
                attr.get("uri"),
            ),
        )
        saved += 1
    return saved


def apply_place(db, restaurant_id, place, with_reviews=False):
    loc = place["location"]
    db.execute(
        "UPDATE restaurants SET place_id = ?, lat = ?, lng = ?, maps_uri = ?, google_rating = ?, "
        "google_count = ?, fetched_at = ?, address = COALESCE(NULLIF(?, ''), address) WHERE id = ?",
        (
            place.get("id"), loc["latitude"], loc["longitude"], place.get("googleMapsUri"),
            place.get("rating"), place.get("userRatingCount") or 0, iso_now(),
            place.get("formattedAddress") or "", restaurant_id,
        ),
    )
    return store_reviews(db, restaurant_id, place) if with_reviews else 0


# --------------------------------------------------------------------- alur
def resolve_all(db, key, with_reviews=False, refresh=False, dry_run=False, delay=0.1, post=None, log=print):
    where = "" if refresh else "WHERE lat IS NULL OR lng IS NULL"
    rows = db.execute(f"SELECT id, name, search_query FROM restaurants {where} ORDER BY id").fetchall()
    stats = {"total": len(rows), "ok": 0, "unmatched": 0, "errors": 0}
    for rid, name, query in rows:
        try:
            places = search_places(query or name, key, with_reviews, post=post)
        except PlacesError as err:
            stats["errors"] += 1
            log(f"  GAGAL   {name}: {err}")
            if "403" in str(err) or "401" in str(err) or "400" in str(err):
                log("  Periksa kunci API, Places API (New) yang diaktifkan, dan penagihan proyek.")
                break
            continue
        place, score = pick_place(name, places)
        if place is None:
            stats["unmatched"] += 1
            found = ", ".join((p.get("displayName") or {}).get("text", "?") for p in places[:3]) or "tidak ada hasil"
            log(f"  TAK COCOK {name} (hasil: {found})")
        else:
            gname = (place.get("displayName") or {}).get("text", "?")
            rating = place.get("rating")
            log(f"  OK      {name} -> {gname} | rating {rating} ({place.get('userRatingCount', 0)} ulasan) | skor {score:.2f}")
            if not dry_run:
                try:
                    apply_place(db, rid, place, with_reviews)
                except sqlite3.IntegrityError:
                    stats["unmatched"] += 1
                    log(f"  DUPLIKAT {name}: place_id yang sama sudah dipakai resto lain")
                    continue
            stats["ok"] += 1
        time.sleep(delay)
    if not dry_run:
        db.commit()
    return stats


def discover(db, key, query, category, with_reviews=False, dry_run=False, post=None, log=print):
    places = search_places(query, key, with_reviews, page_size=20, post=post)
    created_at = (datetime.now(timezone.utc) - timedelta(days=DEFAULT_AGE_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    added = 0
    for p in places:
        if not in_box(p):
            continue
        name = (p.get("displayName") or {}).get("text", "")
        if db.execute("SELECT 1 FROM restaurants WHERE place_id = ?", (p.get("id"),)).fetchone():
            log(f"  SUDAH ADA {name}")
            continue
        log(f"  TAMBAH  {name} | rating {p.get('rating')} ({p.get('userRatingCount', 0)} ulasan)")
        if dry_run:
            added += 1
            continue
        cur = db.execute(
            "INSERT INTO restaurants (name, category, address, description, created_at, search_query) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (name, category, p.get("formattedAddress", ""), "Ditemukan lewat Google Places. Menu belum diisi.", created_at, name),
        )
        apply_place(db, cur.lastrowid, p, with_reviews)
        added += 1
    if not dry_run:
        db.commit()
    return added


def main(argv=None, post=None):
    ap = argparse.ArgumentParser(description="Impor data resto Semarang dari Google Places API (New).")
    ap.add_argument("--db", help="path database SQLite (default: sama dengan app.py)")
    ap.add_argument("--refresh", action="store_true", help="cari ulang semua resto, bukan hanya yang belum punya koordinat")
    ap.add_argument("--with-reviews", action="store_true", help="simpan maksimal 5 ulasan Google per resto")
    ap.add_argument("--discover", metavar="KATA_KUNCI", help="tambah resto baru dari pencarian, mis. 'warung makan Tembalang'")
    ap.add_argument("--category", default="Lainnya", help="kategori untuk resto hasil --discover")
    ap.add_argument("--dry-run", action="store_true", help="tampilkan hasil tanpa menulis ke database")
    args = ap.parse_args(argv)

    key = os.environ.get("GOOGLE_PLACES_API_KEY") or os.environ.get("GOOGLE_MAPS_API_KEY")
    if not key or key.startswith("isi_"):
        print("Isi GOOGLE_PLACES_API_KEY (atau GOOGLE_MAPS_API_KEY) di file .env terlebih dahulu.", file=sys.stderr)
        return 2

    from app import DB_PATH, SCHEMA  # impor di sini agar --help tidak menyentuh database

    db = sqlite3.connect(args.db or DB_PATH)
    db.executescript(SCHEMA)
    try:
        if args.discover:
            added = discover(db, key, args.discover, args.category, args.with_reviews, args.dry_run, post=post)
            print(f"Selesai: {added} resto ditambahkan.")
        else:
            stats = resolve_all(db, key, args.with_reviews, args.refresh, args.dry_run, post=post)
            print(f"Selesai: {stats['ok']} cocok, {stats['unmatched']} tidak cocok, {stats['errors']} error dari {stats['total']} resto.")
            if stats["unmatched"]:
                print("Resto yang tidak cocok bisa diperbaiki dengan mengubah kolom 'query' di data/semarang.json, lalu hapus database dan jalankan ulang.")
    except PlacesError as err:
        print(f"Gagal: {err}", file=sys.stderr)
        return 1
    finally:
        db.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
