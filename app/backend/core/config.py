import os
from getpass import getuser
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL


def get_database_url() -> URL:
    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    return URL.create(
        "postgresql+psycopg",
        username=os.getenv("DB_USER") or getuser(),
        password=os.getenv("DB_PASS") or None,
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "keitaro_campaign_manager"),
    )
