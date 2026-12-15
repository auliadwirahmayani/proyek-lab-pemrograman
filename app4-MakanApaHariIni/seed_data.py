"""Memuat data kurasi resto Semarang dari data/semarang.json ke SQLite.

Hanya nama, alamat, jam buka, dan harga dari artikel yang dimasukkan (lihat source_url tiap resto).
Koordinat, rating, dan ulasan diisi kemudian oleh import_places.py lewat Google Places API.
"""
import json
import os
from datetime import datetime, timedelta, timezone

DATA_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "semarang.json")
DEFAULT_AGE_DAYS = 400  # resto kurasi dianggap lama kecuali ada kolom "opened"


def _iso(dt):
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _created_at(opened):
    if opened:
        try:
            return _iso(datetime.strptime(opened, "%Y-%m-%d").replace(tzinfo=timezone.utc))
        except ValueError:
            pass
    return _iso(datetime.now(timezone.utc) - timedelta(days=DEFAULT_AGE_DAYS))


def seed(db, path=DATA_FILE):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    for r in data["restaurants"]:
        cur = db.execute(
            "INSERT INTO restaurants (name, category, address, lat, lng, description, hours, created_at, "
            "search_query, source_url, source_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                r["name"], r["category"], r.get("address", ""), r.get("lat"), r.get("lng"),
                r.get("description", ""), r.get("hours", ""), _created_at(r.get("opened")),
                r.get("query") or r["name"], r.get("source_url", ""), r.get("source_note", ""),
            ),
        )
        db.executemany(
            "INSERT INTO menu_items (restaurant_id, name, price, price_note, description) VALUES (?, ?, ?, ?, ?)",
            [
                (cur.lastrowid, m["name"], int(m["price"]), m.get("note", ""), m.get("description", ""))
                for m in r.get("menu", [])
            ],
        )
