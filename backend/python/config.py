import os
from pathlib import Path

from dotenv import load_dotenv


load_dotenv()

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def required(name):
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is required")
    return value


DB_BACKEND = os.getenv("DB_BACKEND", "mysql").strip().lower()
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_USER = os.getenv("DB_USER", "homehub_app")
DB_PASSWORD = os.getenv("DB_PASSWORD", "")
DB_NAME = os.getenv("DB_NAME", "homehub")
DB_PORT = int(os.getenv("DB_PORT", "3306"))
DB_SQLITE_PATH = os.getenv(
    "DB_SQLITE_PATH",
    str(PROJECT_ROOT / "backend" / "python" / "database" / "homehub.db"),
)
UPLOAD_FOLDER = os.getenv(
    "UPLOAD_FOLDER",
    str(PROJECT_ROOT / "interface" / "uploads"),
)
UPLOAD_BASE_URL = os.getenv("UPLOAD_BASE_URL", "/static/uploads").rstrip("/")
SECRET_KEY = required("SECRET_KEY")
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").strip().lower() == "true"
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USER)
SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "true").strip().lower() == "true"

ADMIN_EMAILS = frozenset(
    {
        "gouthamkrishna7373@gamil.com",
        "bhagavathi810@gmail.com",
    }
)
