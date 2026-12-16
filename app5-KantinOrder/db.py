"""Lapisan database ganda (SQLite lokal & PostgreSQL produksi) untuk KantinOrder."""

import os
import re
import sqlite3
from dataclasses import dataclass
from typing import Any

try:
    import psycopg
    from psycopg.rows import dict_row
except ImportError:  # psycopg opsional saat menjalankan mode SQLite lokal
    psycopg = None
    dict_row = None


class DatabaseConfigError(RuntimeError):
    """Dilempar saat aplikasi berjalan di Vercel tanpa database persisten."""


class DatabaseConstraintError(Exception):
    """Kesalahan integritas/unik lintas backend database."""


def is_vercel_runtime() -> bool:
    """Deteksi apakah aplikasi berjalan di lingkungan serverless Vercel."""
    return bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))


def resolve_postgres_url() -> str | None:
    """Ambil connection string PostgreSQL dari environment variable standar."""
    for env_name in ("DATABASE_URL", "POSTGRES_URL", "POSTGRES_PRISMA_URL"):
        val = (os.environ.get(env_name) or "").strip()
        if val.startswith(("postgres://", "postgresql://")):
            if val.startswith("postgres://"):
                return "postgresql://" + val[len("postgres://") :]
            return val
    return None


def is_postgres_mode(explicit_sqlite_path: str | None = None) -> bool:
    """Tentukan apakah koneksi aktif harus menggunakan PostgreSQL."""
    if explicit_sqlite_path:
        return False
    return resolve_postgres_url() is not None


def adapt_sql(sql: str, backend: str) -> str:
    """Konversi placeholder '?' SQLite ke '%s' saat menjalankan kueri PostgreSQL."""
    if backend != "postgres":
        return sql
    # Kueri aplikasi tidak memakai literal '?' di dalam string konstan.
    return sql.replace("?", "%s")


def _to_row_dict(row: Any) -> dict[str, Any] | None:
    if row is None:
        return None
    if isinstance(row, dict):
        return row
    return dict(row)


@dataclass
class CursorResult:
    """Pembungkus hasil eksekusi kueri yang konsisten di SQLite dan PostgreSQL."""

    rows: list[dict[str, Any]]
    lastrowid: int | None = None
    rowcount: int = 0

    def fetchone(self) -> dict[str, Any] | None:
        return self.rows[0] if self.rows else None

    def fetchall(self) -> list[dict[str, Any]]:
        return self.rows


class DatabaseConnection:
    """Wrapper koneksi terpadu untuk transaksi SQLite dan PostgreSQL."""

    def __init__(self, raw_conn: Any, backend: str):
        self.raw = raw_conn
        self.backend = backend

    def execute(self, sql: str, params: tuple | list = ()) -> CursorResult:
        adapted = adapt_sql(sql, self.backend)
        if self.backend == "postgres":
            with self.raw.cursor() as cur:
                cur.execute(adapted, tuple(params))
                rows = cur.fetchall() if cur.description else []
                return CursorResult(
                    rows=[dict(r) for r in rows],
                    lastrowid=None,
                    rowcount=cur.rowcount,
                )
        cur = self.raw.execute(adapted, tuple(params))
        rows = [dict(r) for r in cur.fetchall()] if cur.description else []
        return CursorResult(rows=rows, lastrowid=cur.lastrowid, rowcount=cur.rowcount)

    def insert_returning_id(self, sql: str, params: tuple | list = ()) -> int:
        """Jalankan INSERT dan kembalikan primary key `id` yang baru dibuat."""
        if self.backend == "postgres":
            clean_sql = re.sub(r";\s*$", "", sql.strip())
            row = self.execute(f"{clean_sql} RETURNING id", params).fetchone()
            if not row or "id" not in row:
                raise RuntimeError("INSERT PostgreSQL gagal mengembalikan id.")
            return int(row["id"])
        res = self.execute(sql, params)
        return int(res.lastrowid or 0)

    def begin_write(self) -> None:
        """Mulai transaksi penulisan atomik."""
        if self.backend == "sqlite":
            self.raw.execute("BEGIN IMMEDIATE")
        else:
            # psycopg v3 otomatis memulai transaksi pada statement pertama saat autocommit=False
            pass

    def select_for_update_clause(self) -> str:
        """Klausa pengunci baris untuk PostgreSQL saat transaksi stok."""
        return " FOR UPDATE" if self.backend == "postgres" else ""

    def commit(self) -> None:
        self.raw.commit()

    def rollback(self) -> None:
        self.raw.rollback()

    def close(self) -> None:
        self.raw.close()


def open_connection(sqlite_path: str, explicit_sqlite_path: str | None = None) -> DatabaseConnection:
    """Buka koneksi database sesuai konfigurasi lokal atau produksi Vercel."""
    if not explicit_sqlite_path:
        pg_url = resolve_postgres_url()
        if pg_url:
            if psycopg is None:
                raise DatabaseConfigError(
                    "Paket psycopg tidak terpasang untuk koneksi PostgreSQL."
                )
            conn = psycopg.connect(pg_url, row_factory=dict_row, connect_timeout=10)
            return DatabaseConnection(conn, "postgres")

        if is_vercel_runtime() and os.environ.get("ALLOW_EPHEMERAL_SQLITE") != "1":
            raise DatabaseConfigError(
                "Deployment Vercel membutuhkan DATABASE_URL (PostgreSQL persisten seperti Neon atau Supabase gratis). "
                "SQLite lokal tidak persisten di Vercel serverless."
            )

    conn = sqlite3.connect(sqlite_path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return DatabaseConnection(conn, "sqlite")


def schema_statements(backend: str) -> list[str]:
    """Kembalikan daftar perintah DDL tabel yang kompatibel dengan backend aktif."""
    pk = "SERIAL PRIMARY KEY" if backend == "postgres" else "INTEGER PRIMARY KEY"
    ts_default = "CURRENT_TIMESTAMP"
    return [
        f"""
        CREATE TABLE IF NOT EXISTS users (
            id {pk},
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS menu_items (
            id {pk},
            name TEXT NOT NULL,
            description TEXT DEFAULT '',
            category TEXT DEFAULT 'Makanan',
            price INTEGER NOT NULL CHECK(price >= 0),
            stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
            available INTEGER NOT NULL DEFAULT 1
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS orders (
            id {pk},
            code TEXT UNIQUE NOT NULL,
            customer TEXT NOT NULL,
            contact TEXT NOT NULL,
            pickup TEXT NOT NULL,
            notes TEXT DEFAULT '',
            total INTEGER NOT NULL CHECK(total >= 0),
            status TEXT NOT NULL DEFAULT 'Menunggu konfirmasi',
            created_at TEXT DEFAULT {ts_default}
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS order_items (
            id {pk},
            order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            menu_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
            name TEXT NOT NULL,
            price INTEGER NOT NULL,
            qty INTEGER NOT NULL CHECK(qty > 0),
            subtotal INTEGER NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS login_failures (
            client_key TEXT NOT NULL,
            attempted_at DOUBLE PRECISION NOT NULL
        )
        """,
    ]
