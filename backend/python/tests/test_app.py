import os
import sqlite3
from io import BytesIO
from pathlib import Path

import pytest


os.environ["DB_BACKEND"] = "sqlite"
os.environ["DB_SQLITE_PATH"] = ":memory:"
os.environ["SECRET_KEY"] = "test-secret-key"

from backend.python import app as app_module


SCHEMA = Path(__file__).with_name("schema.sql").read_text(encoding="utf-8")


@pytest.fixture
def client(tmp_path):
    database_path = tmp_path / "homehub-test.db"
    connection = sqlite3.connect(database_path)
    connection.executescript(SCHEMA)
    connection.close()

    app_module.DB_BACKEND = "sqlite"
    app_module.DB_SQLITE_PATH = str(database_path)
    app_module.UPLOAD_FOLDER = str(tmp_path / "uploads")
    app_module.app.config.update(TESTING=True)

    with app_module.app.test_client() as test_client:
        yield test_client


def register(client, email, phone, user_type="house_owner", role="normal"):
    data = {
        "name": "Test User",
        "email": email,
        "phone": phone,
        "password": "secure-password",
        "user_type": user_type,
        "role": role,
    }
    if user_type == "company_owner":
        data["company_name"] = "Test Company"
    return client.post("/register", data=data)


def login(client, identifier):
    return client.post(
        "/login",
        data={"identifier": identifier, "password": "secure-password"},
    )


def test_empty_database_has_no_dummy_records(client):
    response = client.get("/")
    assert response.status_code == 200
    html = response.get_data(as_text=True)
    assert "No data available yet" in html
    assert ">34<" not in html
    assert ">92<" not in html


def test_registration_saves_real_user_and_ignores_frontend_role(client):
    response = register(
        client,
        "normal@example.com",
        "9000000001",
        role="admin",
    )
    assert response.status_code == 302

    connection = sqlite3.connect(app_module.DB_SQLITE_PATH)
    user = connection.execute(
        "SELECT email, role, account_status FROM users WHERE email = ?",
        ("normal@example.com",),
    ).fetchone()
    connection.close()

    assert user == ("normal@example.com", "normal", "active")


def test_company_data_is_saved_and_only_new_product_is_displayed(client):
    assert register(
        client,
        "owner@example.com",
        "9000000002",
        user_type="company_owner",
    ).status_code == 302
    assert login(client, "owner@example.com").status_code == 302

    response = client.post(
        "/company-dashboard",
        data={
            "product_name": "Newly Added Door",
            "description": "Actual database record",
            "price": "1250",
            "quality_rating": "4.5",
            "category": "doors",
        },
    )
    assert response.status_code == 302

    dashboard = client.get("/company-dashboard")
    assert dashboard.status_code == 200
    html = dashboard.get_data(as_text=True)
    assert "Newly Added Door" in html
    assert "No data available yet" not in html

    index = client.get("/")
    assert "Newly Added Door" in index.get_data(as_text=True)


@pytest.mark.parametrize(
    "email",
    ["gouthamkrishna7373@gamil.com", "bhagavathi810@gmail.com"],
)
def test_authorized_admin_email_can_access_admin_pages(client, email):
    assert register(client, email, "9000000003").status_code == 302
    assert login(client, email).status_code == 302

    assert client.get("/admin/dashboard").status_code == 200
    assert client.get("/admin/users").status_code == 200
    assert client.get("/api/admin/users").status_code == 200


def test_normal_user_cannot_access_admin_pages_or_api(client):
    assert register(client, "normal@example.com", "9000000004").status_code == 302
    assert login(client, "normal@example.com").status_code == 302

    assert client.get("/admin/dashboard").status_code == 403
    assert client.get("/admin/users").status_code == 403
    assert client.get("/api/admin/users").status_code == 403


def test_refresh_preserves_database_records(client):
    assert register(
        client,
        "owner@example.com",
        "9000000005",
        user_type="company_owner",
    ).status_code == 302
    assert login(client, "owner@example.com").status_code == 302
    assert client.post(
        "/company-dashboard",
        data={
            "product_name": "Persistent Product",
            "description": "Database-backed",
            "price": "99",
            "quality_rating": "4",
            "category": "paints",
        },
    ).status_code == 302

    first = client.get("/")
    second = client.get("/")
    assert "Persistent Product" in first.get_data(as_text=True)
    assert "Persistent Product" in second.get_data(as_text=True)


def test_company_can_upload_image_from_gallery(client):
    assert register(
        client,
        "gallery-owner@example.com",
        "9000000006",
        user_type="company_owner",
    ).status_code == 302
    assert login(client, "gallery-owner@example.com").status_code == 302

    response = client.post(
        "/company-dashboard",
        data={
            "product_name": "Gallery Image Product",
            "description": "Uploaded from gallery",
            "price": "500",
            "quality_rating": "4",
            "category": "doors",
            "product_image_file": (BytesIO(b"image-data"), "door.png"),
        },
        content_type="multipart/form-data",
    )
    assert response.status_code == 302

    connection = sqlite3.connect(app_module.DB_SQLITE_PATH)
    image_url = connection.execute(
        "SELECT product_image FROM products WHERE product_name = ?",
        ("Gallery Image Product",),
    ).fetchone()[0]
    connection.close()

    assert image_url.startswith("/static/uploads/")
    assert image_url.endswith("_door.png")
    assert (Path(app_module.UPLOAD_FOLDER) / image_url.rsplit("/", 1)[-1]).exists()


def test_forgot_password_sends_otp_and_resets_password(client, monkeypatch):
    assert register(client, "reset@example.com", "9000000007").status_code == 302

    sent = {}

    def capture_otp(email, otp):
        sent["email"] = email
        sent["otp"] = otp

    monkeypatch.setattr(app_module, "send_otp_email", capture_otp)

    forgot = client.post("/forgot-password", data={"email": "reset@example.com"})
    assert forgot.status_code == 302
    assert sent["email"] == "reset@example.com"
    assert len(sent["otp"]) == 6

    verify = client.post("/verify-otp", data={"otp": sent["otp"]})
    assert verify.status_code == 302

    reset = client.post(
        "/reset-password",
        data={
            "password": "new-secure-password",
            "confirm_password": "new-secure-password",
        },
    )
    assert reset.status_code == 302

    login_response = client.post(
        "/login",
        data={
            "identifier": "reset@example.com",
            "password": "new-secure-password",
        },
    )
    assert login_response.status_code == 302


def test_forgot_password_does_not_reveal_unknown_email(client, monkeypatch):
    sent = []
    monkeypatch.setattr(app_module, "send_otp_email", lambda email, otp: sent.append(email))

    response = client.post(
        "/forgot-password",
        data={"email": "unknown@example.com"},
    )

    assert response.status_code == 302
    assert sent == []
    assert "If an active account uses that email" in client.get(
        "/forgot-password"
    ).get_data(as_text=True)


def test_missing_smtp_shows_clear_error_instead_of_503(client, monkeypatch):
    assert register(client, "smtp-missing@example.com", "9000000008").status_code == 302

    def missing_smtp(email, otp):
        raise RuntimeError("SMTP_HOST is not configured")

    monkeypatch.setattr(app_module, "send_otp_email", missing_smtp)

    response = client.post(
        "/forgot-password",
        data={"email": "smtp-missing@example.com"},
    )

    assert response.status_code == 302
    assert response.headers["Location"].endswith("/forgot-password")
    page = client.get("/forgot-password")
    assert "Email service is not configured" in page.get_data(as_text=True)
