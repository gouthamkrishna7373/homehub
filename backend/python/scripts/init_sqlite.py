import os
import sqlite3
from pathlib import Path


project_root = Path(__file__).resolve().parents[3]
database_path = os.getenv(
    "DB_SQLITE_PATH",
    str(project_root / "backend" / "python" / "database" / "homehub.db"),
)
schema_path = Path(__file__).resolve().parents[1] / "tests" / "schema.sql"

Path(database_path).parent.mkdir(parents=True, exist_ok=True)
connection = sqlite3.connect(database_path)
try:
    connection.executescript(schema_path.read_text(encoding="utf-8"))
    connection.commit()
finally:
    connection.close()
