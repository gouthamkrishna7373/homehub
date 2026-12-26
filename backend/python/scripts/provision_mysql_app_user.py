import os
import re

import mysql.connector


def required(name):
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is required")
    return value


def safe_identifier(value):
    if not re.fullmatch(r"[A-Za-z0-9_]+", value):
        raise RuntimeError("Database identifiers may contain only letters, numbers, and underscores")
    return value


admin_connection = mysql.connector.connect(
    host=os.getenv("DB_ADMIN_HOST", "localhost"),
    user=required("DB_ADMIN_USER"),
    password=required("DB_ADMIN_PASSWORD"),
    database=required("DB_NAME"),
    port=int(os.getenv("DB_ADMIN_PORT", "3306")),
)

app_user = safe_identifier(required("DB_APP_USER"))
app_password = required("DB_APP_PASSWORD")
app_host = safe_identifier(os.getenv("DB_APP_HOST", "localhost"))
database = safe_identifier(required("DB_NAME"))

cursor = admin_connection.cursor()
try:
    cursor.execute(
        f"CREATE USER IF NOT EXISTS '{app_user}'@'{app_host}' IDENTIFIED BY %s",
        (app_password,),
    )
    grants = [
        f"GRANT SELECT, INSERT, UPDATE ON `{database}`.`users` TO '{app_user}'@'{app_host}'",
        f"GRANT SELECT, INSERT ON `{database}`.`companies` TO '{app_user}'@'{app_host}'",
        f"GRANT SELECT, INSERT ON `{database}`.`products` TO '{app_user}'@'{app_host}'",
        f"GRANT SELECT ON `{database}`.`comparisons` TO '{app_user}'@'{app_host}'",
    ]
    for statement in grants:
        cursor.execute(statement)
    admin_connection.commit()
finally:
    cursor.close()
    admin_connection.close()
