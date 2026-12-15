"""Uji: seed data kurasi, skrip impor Google Places (respons palsu), dan API.

Jalankan dari folder proyek:  python -m unittest discover -s tests -v
Koordinat dan rating di FIXTURE hanya data uji dan tidak dipakai aplikasi.
"""
import gc
import os
import sqlite3
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
os.environ["DATABASE_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")

import app as m  # noqa: E402
import import_places as ip  # noqa: E402
import live_places as lp  # noqa: E402


def place(pid, name, lat, lng, rating=None, count=0, reviews=None):
    return {
        "id": pid,
        "displayName": {"text": name},
        "formattedAddress": f"Alamat Google untuk {name}, Semarang",
        "location": {"latitude": lat, "longitude": lng},
        "rating": rating,
        "userRatingCount": count,
        "googleMapsUri": f"https://maps.google.com/?cid={pid}",
        "reviews": reviews or [],
    }


RECENT = (datetime.now(timezone.utc) - timedelta(days=2)).strftime("%Y-%m-%dT10:00:00.123Z")

FIXTURE = {
    "Mie Kopyok Pak Dhuwur": [place("P1", "Mie Kopyok Pak Dhuwur", -6.9835, 110.4285, 4.6, 1000, [
        {"rating": 5, "text": {"text": "Enak"}, "publishTime": RECENT,
         "authorAttribution": {"displayName": "Budi", "uri": "https://maps.google.com/u/1"}},
        {"rating": 4, "text": {"text": "Lumayan"}, "publishTime": "2026-05-01T10:00:00Z",
         "authorAttribution": {"displayName": "Sari", "uri": "https://maps.google.com/u/2"}},
    ])],
    "Soto Bangkong": [place("P2", "Soto Bangkong", -7.0070, 110.4260, 4.4, 2000)],
    "Mi Ayam Mas No": [place("P3", "Mi Ayam Mas No", -7.0510, 110.4390, 4.2, 300)],
    "Mi Ayam Yamin Timoho": [place("P4", "Mi Ayam Yamin Timoho", -7.0495, 110.4450, 4.0, 100)],
    # nama tidak mirip -> harus ditolak
    "Nasi Ayam Bu Wido": [place("P5", "Sate Kambing Pak Kumis", -6.9900, 110.4200, 4.9, 50)],
    # di luar kotak Semarang (Jakarta) -> harus ditolak
    "Lunpia Gang Lombok": [place("P6", "Lunpia Gang Lombok", -6.2000, 106.8200, 4.5, 10)],
}


class FakeResp:
    def __init__(self, status, payload):
        self.status_code, self._p, self.text = status, payload, str(payload)

    def json(self):
        return self._p


def fake_post(url, json=None, headers=None, timeout=None):
    assert url == ip.SEARCH_URL
    assert headers["X-Goog-Api-Key"] == "KUNCI-UJI"
    assert "places.rating" in headers["X-Goog-FieldMask"]
    assert json["locationRestriction"]["rectangle"] == ip.SEMARANG_BOX
    q = json["textQuery"]
    for name, places in FIXTURE.items():
        if name.lower() in q.lower():
            return FakeResp(200, {"places": places})
    return FakeResp(200, {})


def fresh_db(clear_coords=False):
    gc.collect()
    if os.path.exists(m.DB_PATH):
        os.remove(m.DB_PATH)
    m.init_db()
    if clear_coords:
        db = sqlite3.connect(m.DB_PATH)
        try:
            db.execute("UPDATE restaurants SET lat = NULL, lng = NULL")
            db.commit()
        finally:
            db.close()


def rows(db, sql, *a):
    db.row_factory = sqlite3.Row
    return [dict(r) for r in db.execute(sql, a).fetchall()]


class SeedTests(unittest.TestCase):
    def setUp(self):
        fresh_db()

    def test_seed_dari_json(self):
        db = sqlite3.connect(m.DB_PATH)
        try:
            total = db.execute("SELECT COUNT(*) FROM restaurants").fetchone()[0]
            self.assertGreaterEqual(total, 20)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM restaurants WHERE lat IS NULL OR lng IS NULL").fetchone()[0], 0)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM restaurants WHERE source_url = '' OR source_url IS NULL").fetchone()[0], 0)
            self.assertGreater(db.execute("SELECT COUNT(*) FROM menu_items").fetchone()[0], 20)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM reviews").fetchone()[0], 0)  # tidak ada ulasan karangan
            notes = {r[0] for r in db.execute("SELECT DISTINCT price_note FROM menu_items")}
            self.assertTrue(notes <= {"", "mulai", "±", "maks"}, notes)
        finally:
            db.close()


class ApiDasarTests(unittest.TestCase):
    def setUp(self):
        fresh_db()
        self.c = m.app.test_client()

    def test_status_dan_radius_bawaan(self):
        s = self.c.get("/api/status").get_json()
        self.assertGreaterEqual(s["total"], 20)
        self.assertEqual(s["no_coords"], 0)
        r = self.c.get("/api/restaurants?lat=-7.05&lng=110.438&radius=3&list=terdekat").get_json()
        self.assertGreaterEqual(r["count"], 5)
        self.assertTrue(all(x["distance_km"] is not None and x["distance_km"] <= 3 for x in r["restaurants"]))

    def test_radius_tanpa_koordinat_ditolak(self):
        fresh_db(clear_coords=True)
        s = self.c.get("/api/status").get_json()
        self.assertEqual(s["no_coords"], s["total"])
        r = self.c.get("/api/restaurants?lat=-7.05&lng=110.438&radius=5").get_json()
        self.assertEqual(r["count"], 0)  # tanpa koordinat tidak bisa lolos radius
        r = self.c.get("/api/restaurants?lat=-7.05&lng=110.438&list=terdekat").get_json()
        self.assertGreaterEqual(r["count"], 20)
        self.assertTrue(all(x["distance_km"] is None for x in r["restaurants"]))

    def test_pencarian_q_dan_pengacak(self):
        r = self.c.get("/api/restaurants?q=lunpia&limit=20").get_json()
        self.assertEqual(r["count"], 2)
        self.assertTrue(all("lunpia" in x["name"].lower() for x in r["restaurants"]))
        r_menu = self.c.get("/api/restaurants?q=capjay&limit=20").get_json()
        self.assertEqual([x["name"] for x in r_menu["restaurants"]], ["Warung Makan Asem-Asem Koh Liem"])
        r = self.c.get("/api/random?max_price=15000").get_json()
        self.assertLessEqual(r["item"]["price"], 15000)
        self.assertIn("price_note", r["item"])
        self.assertEqual(self.c.get("/").status_code, 200)


class ImportTests(unittest.TestCase):
    def setUp(self):
        fresh_db(clear_coords=True)

    def test_dry_run_tidak_menulis(self):
        db = sqlite3.connect(m.DB_PATH)
        try:
            logs = []
            st = ip.resolve_all(db, "KUNCI-UJI", dry_run=True, delay=0, post=fake_post, log=logs.append)
            self.assertEqual(st["ok"], 4)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM restaurants WHERE lat IS NOT NULL").fetchone()[0], 0)
        finally:
            db.close()

    def test_urutan_impor_lengkap(self):
        db = sqlite3.connect(m.DB_PATH)
        try:
            logs = []
            st = ip.resolve_all(db, "KUNCI-UJI", with_reviews=True, delay=0, post=fake_post, log=logs.append)
            self.assertEqual((st["ok"], st["errors"]), (4, 0))
            self.assertEqual(st["unmatched"], st["total"] - 4)  # termasuk Bu Wido (nama beda) dan Gang Lombok (di luar Semarang)
            log = "\n".join(logs)
            self.assertIn("TAK COCOK Nasi Ayam Bu Wido", log)
            self.assertIn("TAK COCOK Lunpia Gang Lombok", log)

            r = rows(db, "SELECT * FROM restaurants WHERE name = 'Mie Kopyok Pak Dhuwur'")[0]
            self.assertEqual((r["place_id"], r["google_count"], r["google_rating"]), ("P1", 1000, 4.6))
            self.assertAlmostEqual(r["lat"], -6.9835)
            self.assertTrue(r["address"].startswith("Alamat Google"))
            revs = rows(db, "SELECT * FROM reviews WHERE restaurant_id = ?", r["id"])
            self.assertEqual(len(revs), 2)
            self.assertTrue(all(v["source"] == "google" for v in revs))
            self.assertIn(RECENT[:19] + "Z", {v["created_at"] for v in revs})

            # resto yang ditolak tetap tanpa koordinat dan tanpa place_id
            w = rows(db, "SELECT * FROM restaurants WHERE name = 'Nasi Ayam Bu Wido'")[0]
            self.assertIsNone(w["lat"])
            self.assertIsNone(w["place_id"])

            # menjalankan ulang tidak menggandakan ulasan Google
            ip.resolve_all(db, "KUNCI-UJI", with_reviews=True, refresh=True, delay=0, post=fake_post, log=lambda *_: None)
            self.assertEqual(db.execute("SELECT COUNT(*) FROM reviews WHERE source = 'google'").fetchone()[0], 2)
        finally:
            db.close()

    def test_error_403_menghentikan(self):
        db = sqlite3.connect(m.DB_PATH)
        try:
            logs = []
            denied = lambda *a, **k: FakeResp(403, {"error": {"message": "Places API (New) has not been used"}})  # noqa: E731
            st = ip.resolve_all(db, "KUNCI-UJI", refresh=True, delay=0, post=denied, log=logs.append)
            self.assertEqual(st["errors"], 1)
            self.assertIn("Places API (New)", "\n".join(logs))
        finally:
            db.close()

    def test_pencocokan_nama(self):
        self.assertGreaterEqual(ip.name_score("Soto Bangkong Semarang", "Soto Bangkong"), 0.9)
        self.assertLess(ip.name_score("Nasi Ayam Bu Wido", "Sate Kambing Pak Kumis"), 0.6)


class ApiSetelahImpor(unittest.TestCase):
    def setUp(self):
        fresh_db(clear_coords=True)
        self.c = m.app.test_client()
        db = sqlite3.connect(m.DB_PATH)
        try:
            ip.resolve_all(db, "KUNCI-UJI", with_reviews=True, refresh=True, delay=0, post=fake_post, log=lambda *_: None)
        finally:
            db.close()

    def test_radius_hanya_resto_berkoordinat(self):
        r = self.c.get("/api/restaurants?lat=-7.05&lng=110.438&radius=2&list=terdekat").get_json()
        names = [x["name"] for x in r["restaurants"]]
        self.assertEqual(set(names), {"Mi Ayam Mas No", "Mi Ayam Yamin Timoho"})
        self.assertEqual(names[0], "Mi Ayam Mas No")  # terdekat dulu
        r = self.c.get("/api/restaurants?lat=-7.05&lng=110.438&radius=25&list=terdekat").get_json()
        self.assertEqual(r["count"], 4)

    def test_rating_gabungan_google_dan_pengguna(self):
        db = sqlite3.connect(m.DB_PATH)
        try:
            rid = rows(db, "SELECT id FROM restaurants WHERE name = 'Soto Bangkong'")[0]["id"]
        finally:
            db.close()
        d = self.c.get(f"/api/restaurants/{rid}").get_json()
        self.assertEqual(d["restaurant"]["review_count"], 2000)
        self.assertEqual(d["restaurant"]["avg_rating"], 4.4)
        self.c.post(f"/api/restaurants/{rid}/reviews", json={"rating": 1, "author": "Uji"})
        d = self.c.get(f"/api/restaurants/{rid}").get_json()
        self.assertEqual(d["restaurant"]["review_count"], 2001)
        self.assertEqual(d["restaurant"]["avg_rating"], round((4.4 * 2000 + 1) / 2001, 2))
        self.assertEqual(d["restaurant"]["google_count"], 2000)
        self.assertEqual(d["reviews"][0]["source"], "pengguna")

    def test_populer_dan_filter_rating(self):
        r = self.c.get("/api/restaurants?list=populer&limit=3").get_json()["restaurants"]
        self.assertEqual(r[0]["name"], "Soto Bangkong")
        r = self.c.get("/api/restaurants?min_rating=4.5").get_json()["restaurants"]
        self.assertEqual([x["name"] for x in r], ["Mie Kopyok Pak Dhuwur"])
        r = self.c.get("/api/restaurants?list=hits&limit=1").get_json()["restaurants"]
        self.assertEqual(r[0]["name"], "Mie Kopyok Pak Dhuwur")  # punya ulasan 14 hari terakhir

    def test_baru_kosong_untuk_data_kurasi(self):
        self.assertEqual(self.c.get("/api/restaurants?list=baru").get_json()["count"], 0)

    def test_discover(self):
        db = sqlite3.connect(m.DB_PATH)
        FIXTURE["warung baru uji"] = [place("P9", "Warung Baru Uji", -7.0520, 110.4400, 4.1, 20)]
        try:
            added = ip.discover(db, "KUNCI-UJI", "warung baru uji Tembalang", "Nasi", post=fake_post, log=lambda *_: None)
            again = ip.discover(db, "KUNCI-UJI", "warung baru uji Tembalang", "Nasi", post=fake_post, log=lambda *_: None)
            n = db.execute("SELECT COUNT(*) FROM restaurants WHERE place_id = 'P9'").fetchone()[0]
        finally:
            del FIXTURE["warung baru uji"]
            db.close()
        self.assertEqual((added, again), (1, 0))  # kali kedua: sudah ada, tidak menambah baris
        self.assertEqual(n, 1)


class LivePlacesTests(unittest.TestCase):
    def setUp(self):
        fresh_db()
        self._old_gkey = os.environ.pop("GOOGLE_PLACES_API_KEY", None)
        self._old_mkey = os.environ.pop("GOOGLE_MAPS_API_KEY", None)

    def tearDown(self):
        if self._old_gkey is not None:
            os.environ["GOOGLE_PLACES_API_KEY"] = self._old_gkey
        if self._old_mkey is not None:
            os.environ["GOOGLE_MAPS_API_KEY"] = self._old_mkey

    def test_sync_google_nearby_dan_cache(self):
        os.environ["GOOGLE_PLACES_API_KEY"] = "KUNCI-LIVE-UJI"
        calls = []

        def fake_google_post(url, json=None, headers=None, timeout=None):
            calls.append(url)
            return FakeResp(200, {
                "places": [{
                    "id": "G100",
                    "displayName": {"text": "Kopi Senja Tembalang"},
                    "formattedAddress": "Jl. Banjarsari No. 1, Tembalang",
                    "location": {"latitude": -7.055, "longitude": 110.440},
                    "rating": 4.7,
                    "userRatingCount": 88,
                    "googleMapsUri": "https://maps.google.com/?cid=G100",
                    "primaryType": "coffee_shop",
                    "types": ["coffee_shop", "cafe"],
                    "priceLevel": "PRICE_LEVEL_INEXPENSIVE",
                    "reviews": [{
                        "rating": 5,
                        "text": {"text": "Kopinya mantap"},
                        "publishTime": RECENT,
                        "authorAttribution": {"displayName": "Andi"},
                    }],
                }]
            })

        db = sqlite3.connect(m.DB_PATH)
        try:
            res = lp.sync_live_area(db, -7.05, 110.438, radius_km=3, post=fake_google_post)
            self.assertEqual(res["source"], "google")
            self.assertFalse(res["cached"])
            self.assertEqual(res["added"], 1)
            self.assertEqual(len(calls), 1)
            self.assertEqual(calls[0], lp.GOOGLE_NEARBY_URL)

            # Panggilan kedua dalam jendela cache tidak memanggil API lagi
            res2 = lp.sync_live_area(db, -7.05, 110.438, radius_km=3, post=fake_google_post)
            self.assertTrue(res2["cached"])
            self.assertEqual(len(calls), 1)

            row = rows(db, "SELECT * FROM restaurants WHERE place_id = 'G100'")[0]
            self.assertEqual(row["data_source"], "google")
            self.assertEqual(row["category"], "Kopi & Minuman")
        finally:
            db.close()

    def test_fallback_ke_osm_saat_tanpa_key_atau_google_gagal(self):
        def fake_osm_post(url, data=None, headers=None, timeout=None):
            return FakeResp(200, {
                "elements": [
                    {
                        "type": "node",
                        "id": 99123,
                        "lat": -6.933,
                        "lon": 110.136,
                        "tags": {
                            "name": "Warung Soto Kendal",
                            "amenity": "restaurant",
                            "cuisine": "soto",
                            "addr:street": "Jl. Raya Kendal",
                            "opening_hours": "07:00-20:00",
                        },
                    },
                    {
                        "type": "way",
                        "id": 88123,
                        "center": {"lat": -6.934, "lon": 110.137},
                        "tags": {"name": "Kopi Pagi", "amenity": "cafe"},
                    },
                ]
            })

        db = sqlite3.connect(m.DB_PATH)
        try:
            res = lp.sync_live_area(db, -6.933, 110.136, radius_km=3, post=fake_osm_post)
            self.assertEqual(res["source"], "osm")
            self.assertEqual(res["added"], 2)
            r = rows(db, "SELECT * FROM restaurants WHERE place_id = 'osm:node/99123'")[0]
            self.assertEqual(r["category"], "Soto & Sop")
            self.assertEqual(r["data_source"], "osm")
            self.assertEqual(r["hours"], "07:00-20:00")
        finally:
            db.close()

        # /api/random tanpa filter harga bisa memilih resto OSM/Google yang belum punya menu_items
        c = m.app.test_client()
        pick = c.get("/api/random?lat=-6.933&lng=110.136&radius=2").get_json()
        self.assertIsNotNone(pick["item"])
        self.assertIsNone(pick["item"]["price"])
        self.assertIn(pick["restaurant"]["data_source"], ("osm", "google"))

    def test_nominatim_osm_live(self):
        def fake_nominatim_get(url, params=None, headers=None, timeout=None):
            return FakeResp(200, [
                {
                    "osm_type": "node",
                    "osm_id": 555111,
                    "lat": "-6.9901",
                    "lon": "110.4225",
                    "category": "amenity",
                    "type": "cafe",
                    "name": "Kopi Simpang Lima",
                    "address": {"road": "Jl. Pahlawan", "city": "Kota Semarang"},
                    "extratags": {"cuisine": "coffee_shop", "opening_hours": "08:00-22:00"},
                }
            ])

        db = sqlite3.connect(m.DB_PATH)
        try:
            res = lp.sync_live_area(db, -6.9904, 110.4229, radius_km=3, get=fake_nominatim_get)
            self.assertEqual(res["source"], "osm")
            self.assertEqual(res["added"], 1)
            r = rows(db, "SELECT * FROM restaurants WHERE place_id = 'osm:node/555111'")[0]
            self.assertEqual(r["category"], "Kopi & Minuman")
            self.assertEqual(r["address"], "Jl. Pahlawan, Kota Semarang")
        finally:
            db.close()

    def test_endpoint_api_places_sync_validation(self):
        c = m.app.test_client()
        resp = c.post("/api/places/sync", json={"lat": "abc", "lng": 110.4})
        self.assertEqual(resp.status_code, 400)

    def test_vercel_entrypoint_imports_and_serves(self):
        from api.index import app as vercel_app

        c = vercel_app.test_client()
        self.assertEqual(c.get("/").status_code, 200)
        self.assertEqual(c.get("/api/status").status_code, 200)


if __name__ == "__main__":
    unittest.main()
