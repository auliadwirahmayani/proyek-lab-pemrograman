"""Pengujian integrasi, keamanan, dan kompatibilitas Vercel untuk KantinOrder.

Jalankan dari folder app5-KantinOrder:
    python -m unittest discover -s tests -v
"""

import os
import re
import sqlite3
import tempfile
import unittest
from datetime import datetime, timedelta
from unittest.mock import patch

import app as mod
import db as db_mod


class KantinOrderTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.NamedTemporaryFile(delete=False)
        self.tmp.close()
        self.old_db = mod.DB
        mod.DB = self.tmp.name
        mod.app.config["DATABASE"] = self.tmp.name
        mod.app.config["TESTING"] = True
        mod.app.config["CSRF_ENABLED"] = True
        mod._login_failures.clear()
        mod._initialized_dbs.clear()
        mod.init_db(self.tmp.name)
        self.client = mod.app.test_client()

    def tearDown(self):
        mod.DB = self.old_db
        mod.app.config.pop("DATABASE", None)
        mod._login_failures.clear()
        mod._initialized_dbs.clear()
        try:
            os.unlink(self.tmp.name)
        except OSError:
            pass

    def _get_csrf(self, path="/"):
        resp = self.client.get(path)
        self.assertEqual(resp.status_code, 200)
        match = re.search(rb'name="csrf_token"\s+value="([^"]+)"', resp.data)
        self.assertIsNotNone(match, f"Token CSRF tidak ditemukan di {path}")
        return match.group(1).decode("utf-8")

    def _login_seller(self, username="admin", password="kantin123"):
        token = self._get_csrf("/login")
        return self.client.post(
            "/login",
            data={"csrf_token": token, "username": username, "password": password},
            follow_redirects=True,
        )

    def _place_order(self, item_id=1, qty=2, customer="Budi Santoso", contact="081234567890"):
        token = self._get_csrf("/")
        self.client.post(
            f"/cart/add/{item_id}",
            data={"csrf_token": token, "qty": str(qty)},
            follow_redirects=True,
        )
        checkout_token = self._get_csrf("/checkout")
        pickup = (mod.jakarta_now() + timedelta(minutes=45)).strftime("%Y-%m-%dT%H:%M")
        resp = self.client.post(
            "/checkout",
            data={
                "csrf_token": checkout_token,
                "customer": customer,
                "contact": contact,
                "pickup": pickup,
                "notes": "Pedas sedang",
            },
            follow_redirects=True,
        )
        match = re.search(rb"KO-[A-F0-9]{6}", resp.data)
        return resp, match.group(0).decode("utf-8") if match else None

    def test_health_favicon_and_security_headers(self):
        resp = self.client.get("/health")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json["status"], "ok")
        self.assertEqual(resp.json["app"], "KantinOrder")
        self.assertEqual(resp.json["db"], "sqlite")
        self.assertEqual(resp.headers.get("X-Content-Type-Options"), "nosniff")
        self.assertEqual(resp.headers.get("X-Frame-Options"), "DENY")

        fav = self.client.get("/favicon.ico")
        self.assertEqual(fav.status_code, 200)
        self.assertIn("svg", fav.content_type)
        fav.close()

    def test_catalog_search_and_category_filter(self):
        resp = self.client.get("/?category=Minuman")
        self.assertEqual(resp.status_code, 200)
        self.assertIn(b"Es Teh", resp.data)
        self.assertNotIn(b"Nasi Ayam Geprek", resp.data)

        resp_search = self.client.get("/?q=kopi")
        self.assertEqual(resp_search.status_code, 200)
        self.assertIn(b"Kopi Susu", resp_search.data)
        self.assertNotIn(b"Es Teh", resp_search.data)

    def test_csrf_required_on_post_routes(self):
        resp = self.client.post("/cart/add/1", data={"qty": "1"})
        self.assertEqual(resp.status_code, 400)

        resp_login = self.client.post("/login", data={"username": "admin", "password": "kantin123"})
        self.assertEqual(resp_login.status_code, 400)

    def test_cart_add_invalid_qty_and_stock_limits(self):
        token = self._get_csrf("/")
        resp_bad = self.client.post(
            "/cart/add/1",
            data={"csrf_token": token, "qty": "bukan-angka"},
            follow_redirects=True,
        )
        self.assertEqual(resp_bad.status_code, 200)
        self.assertIn(b"Jumlah pesanan tidak valid", resp_bad.data)

        resp_over = self.client.post(
            "/cart/add/1",
            data={"csrf_token": token, "qty": "25"},
            follow_redirects=True,
        )
        self.assertEqual(resp_over.status_code, 200)
        self.assertIn(b"antara 1 sampai 20", resp_over.data)

    def test_cart_update_preserves_item_on_invalid_input_and_supports_remove(self):
        token = self._get_csrf("/")
        self.client.post("/cart/add/1", data={"csrf_token": token, "qty": "2"})
        cart_token = self._get_csrf("/cart")

        resp_invalid = self.client.post(
            "/cart",
            data={"csrf_token": cart_token, "1": "abc"},
            follow_redirects=True,
        )
        self.assertEqual(resp_invalid.status_code, 200)
        self.assertIn(b"Jumlah tidak valid", resp_invalid.data)
        self.assertIn(b"Nasi Ayam Geprek", resp_invalid.data)

        resp_remove = self.client.post(
            "/cart",
            data={"csrf_token": cart_token, "remove": "1"},
            follow_redirects=True,
        )
        self.assertEqual(resp_remove.status_code, 200)
        self.assertIn(b"Keranjang masih kosong", resp_remove.data)

    def test_checkout_validation_preserves_input_and_blocks_bad_values(self):
        token = self._get_csrf("/")
        self.client.post("/cart/add/1", data={"csrf_token": token, "qty": "1"})
        checkout_token = self._get_csrf("/checkout")
        too_soon = (mod.jakarta_now() + timedelta(minutes=2)).strftime("%Y-%m-%dT%H:%M")

        resp = self.client.post(
            "/checkout",
            data={
                "csrf_token": checkout_token,
                "customer": "A",
                "contact": "abcdefgh",
                "pickup": too_soon,
                "notes": "Tanpa sambal",
            },
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn(b"Nama pemesan harus 2", resp.data)
        self.assertIn(b"Tanpa sambal", resp.data)

    def test_checkout_success_decrements_stock_and_allows_tracking_and_api(self):
        resp, code = self._place_order(item_id=1, qty=3)
        self.assertEqual(resp.status_code, 200)
        self.assertIsNotNone(code)
        self.assertIn(b"Pesanan berhasil dibuat", resp.data)
        self.assertIn(b"Nasi Ayam Geprek", resp.data)

        api_resp = self.client.get(f"/api/order/{code}")
        self.assertEqual(api_resp.status_code, 200)
        self.assertEqual(api_resp.json, {"code": code, "status": "Menunggu konfirmasi"})

        self.assertEqual(self.client.get("/api/order/KO-000000").status_code, 404)

        conn = sqlite3.connect(self.tmp.name)
        stock = conn.execute("SELECT stock FROM menu_items WHERE id = 1").fetchone()[0]
        conn.close()
        self.assertEqual(stock, 17)

        track_token = self._get_csrf("/track")
        track_resp = self.client.post(
            "/track",
            data={"csrf_token": track_token, "code": code.lower()},
            follow_redirects=True,
        )
        self.assertEqual(track_resp.status_code, 200)
        self.assertIn(code.encode("utf-8"), track_resp.data)

        missing_resp = self.client.post(
            "/track",
            data={"csrf_token": track_token, "code": "KO-000000"},
            follow_redirects=True,
        )
        self.assertIn(b"tidak ditemukan", missing_resp.data)

    def test_admin_auth_open_redirect_protection_and_rate_limit(self):
        self.assertEqual(self.client.get("/admin").status_code, 302)

        token = self._get_csrf("/login?next=//evil.example")
        resp = self.client.post(
            "/login",
            data={
                "csrf_token": token,
                "username": "admin",
                "password": "kantin123",
                "next": "//evil.example",
            },
            follow_redirects=False,
        )
        self.assertEqual(resp.status_code, 302)
        self.assertTrue(resp.location.endswith("/admin"))

        logout_token = self._get_csrf("/admin")
        self.client.post("/logout", data={"csrf_token": logout_token})

        for _ in range(mod.MAX_LOGIN_ATTEMPTS):
            t = self._get_csrf("/login")
            fail = self.client.post(
                "/login",
                data={"csrf_token": t, "username": "admin", "password": "wrong"},
            )
            self.assertEqual(fail.status_code, 200)

        t = self._get_csrf("/login")
        blocked = self.client.post(
            "/login",
            data={"csrf_token": t, "username": "admin", "password": "kantin123"},
        )
        self.assertEqual(blocked.status_code, 429)
        self.assertIn(b"Terlalu banyak percobaan login gagal", blocked.data)

    def test_admin_dashboard_shows_items_and_restores_stock_on_reject(self):
        _, code = self._place_order(item_id=1, qty=4, customer="Siti Aminah")
        self.assertIsNotNone(code)

        dash = self._login_seller()
        self.assertEqual(dash.status_code, 200)
        self.assertIn(b"Ringkasan pesanan", dash.data)
        self.assertIn(b"Siti Aminah", dash.data)
        self.assertIn(b"Nasi Ayam Geprek", dash.data)

        conn = sqlite3.connect(self.tmp.name)
        order_id = conn.execute("SELECT id FROM orders WHERE code = ?", (code,)).fetchone()[0]
        conn.close()

        admin_token = self._get_csrf("/admin")
        reject_resp = self.client.post(
            f"/admin/order/{order_id}",
            data={"csrf_token": admin_token, "status": "Ditolak"},
            follow_redirects=True,
        )
        self.assertEqual(reject_resp.status_code, 200)
        self.assertIn(b"stok menu telah dikembalikan", reject_resp.data)

        conn = sqlite3.connect(self.tmp.name)
        stock = conn.execute("SELECT stock FROM menu_items WHERE id = 1").fetchone()[0]
        status = conn.execute("SELECT status FROM orders WHERE id = ?", (order_id,)).fetchone()[0]
        conn.close()
        self.assertEqual(stock, 20)
        self.assertEqual(status, "Ditolak")

        reactivate = self.client.post(
            f"/admin/order/{order_id}",
            data={"csrf_token": admin_token, "status": "Diterima"},
            follow_redirects=True,
        )
        self.assertIn(b"sudah ditolak", reactivate.data)

    def test_admin_menu_crud_search_and_404_handling(self):
        self._login_seller()
        menu_token = self._get_csrf("/admin/menu")

        add_resp = self.client.post(
            "/admin/menu",
            data={
                "csrf_token": menu_token,
                "name": "Soto Ayam Kampus",
                "category": "Makanan",
                "description": "Soto hangat dengan suwiran ayam",
                "price": "14000",
                "stock": "10",
            },
            follow_redirects=True,
        )
        self.assertEqual(add_resp.status_code, 200)
        self.assertIn(b"Soto Ayam Kampus", add_resp.data)

        search_resp = self.client.get("/admin/menu?q=Soto")
        self.assertEqual(search_resp.status_code, 200)
        self.assertIn(b"Soto Ayam Kampus", search_resp.data)
        self.assertNotIn(b"Es Teh", search_resp.data)

        conn = sqlite3.connect(self.tmp.name)
        item_id = conn.execute(
            "SELECT id FROM menu_items WHERE name = 'Soto Ayam Kampus'"
        ).fetchone()[0]
        conn.close()

        upd_resp = self.client.post(
            f"/admin/menu/{item_id}",
            data={
                "csrf_token": menu_token,
                "name": "Soto Ayam Spesial",
                "category": "Makanan",
                "description": "Porsi jumbo",
                "price": "16000",
                "stock": "8",
                "available": "on",
            },
            follow_redirects=True,
        )
        self.assertEqual(upd_resp.status_code, 200)
        self.assertIn(b"Soto Ayam Spesial", upd_resp.data)

        missing_upd = self.client.post(
            "/admin/menu/9999",
            data={
                "csrf_token": menu_token,
                "name": "Tidak Ada",
                "category": "Makanan",
                "price": "1000",
                "stock": "1",
            },
        )
        self.assertEqual(missing_upd.status_code, 404)

        del_resp = self.client.post(
            f"/admin/menu/{item_id}/delete",
            data={"csrf_token": menu_token},
            follow_redirects=True,
        )
        self.assertEqual(del_resp.status_code, 200)
        self.assertIn(b"telah dihapus", del_resp.data)
        self.assertEqual(self.client.get("/halaman-tidak-ada").status_code, 404)

    def test_vercel_requires_persistent_postgres_and_sql_adaptation(self):
        self.assertEqual(
            db_mod.adapt_sql("SELECT * FROM orders WHERE id = ? AND status = ?", "postgres"),
            "SELECT * FROM orders WHERE id = %s AND status = %s",
        )
        pg_ddl = "\n".join(db_mod.schema_statements("postgres"))
        self.assertIn("SERIAL PRIMARY KEY", pg_ddl)
        self.assertIn("login_failures", pg_ddl)

        with patch.dict(os.environ, {"DATABASE_URL": "postgres://user:pass@host/db"}, clear=False):
            self.assertEqual(
                db_mod.resolve_postgres_url(),
                "postgresql://user:pass@host/db",
            )

        mod.app.config.pop("DATABASE", None)
        mod._initialized_dbs.clear()
        with patch.dict(
            os.environ,
            {"VERCEL": "1", "DATABASE_URL": "", "POSTGRES_URL": "", "POSTGRES_PRISMA_URL": ""},
            clear=False,
        ):
            health_resp = self.client.get("/health")
            self.assertEqual(health_resp.status_code, 503)
            self.assertEqual(health_resp.json["status"], "misconfigured")
            self.assertEqual(health_resp.json["db"], "missing_database_url")

            home_resp = self.client.get("/")
            self.assertEqual(home_resp.status_code, 503)
            self.assertIn(b"Database produksi belum dikonfigurasi", home_resp.data)


if __name__ == "__main__":
    unittest.main()
