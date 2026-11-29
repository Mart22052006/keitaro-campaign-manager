import os
from dataclasses import dataclass, field
from getpass import getuser
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL


ENV_FILE = Path(__file__).resolve().parents[1] / ".env"


def get_database_url() -> URL:
    load_dotenv(ENV_FILE)
    return URL.create(
        "postgresql+psycopg",
        username=os.getenv("DB_USER") or getuser(),
        password=os.getenv("DB_PASS") or None,
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "5432")),
        database=os.getenv("DB_NAME", "keitaro_campaign_manager"),
    )


@dataclass(frozen=True)
class KeitaroSettings:
    base_url: str
    api_key: str = field(repr=False)
    domain_id: int
    group_id: int
    traffic_source_id: int


def get_keitaro_settings() -> KeitaroSettings:
    load_dotenv(ENV_FILE)
    return KeitaroSettings(
        base_url=os.getenv("KEITARO_BASE_URL", ""),
        api_key=os.getenv("KEITARO_API_KEY", ""),
        domain_id=int(os.getenv("KEITARO_DOMAIN_ID", "1813")),
        group_id=int(os.getenv("KEITARO_GROUP_ID", "10332")),
        traffic_source_id=int(os.getenv("KEITARO_TRAFFIC_SOURCE_ID", "836")),
    )
