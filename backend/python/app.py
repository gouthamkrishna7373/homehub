import re
import sqlite3
import os
import hashlib
import hmac
import secrets
import smtplib
import time
import uuid
from datetime import timedelta
from functools import wraps
from pathlib import Path

import mysql.connector
from flask import (
    Flask,
    abort,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    send_from_directory,
    session,
    url_for,
)
from email.mime.text import MIMEText
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename

if __package__:
    from .config import (
        ADMIN_EMAILS,
        COOKIE_SECURE,
        DB_BACKEND,
        DB_HOST,
        DB_NAME,
        DB_PASSWORD,
        DB_PORT,
        DB_SQLITE_PATH,
        DB_USER,
        SECRET_KEY,
        SMTP_FROM,
        SMTP_HOST,
        SMTP_PASSWORD,
        SMTP_PORT,
        SMTP_USE_TLS,
        SMTP_USER,
        UPLOAD_FOLDER,
        UPLOAD_BASE_URL,
    )
else:
    from config import (
        ADMIN_EMAILS,
        COOKIE_SECURE,
        DB_BACKEND,
        DB_HOST,
        DB_NAME,
        DB_PASSWORD,
        DB_PORT,
        DB_SQLITE_PATH,
        DB_USER,
        SECRET_KEY,
        SMTP_FROM,
        SMTP_HOST,
        SMTP_PASSWORD,
        SMTP_PORT,
        SMTP_USE_TLS,
        SMTP_USER,
        UPLOAD_FOLDER,
        UPLOAD_BASE_URL,
    )


PROJECT_ROOT = Path(__file__).resolve().parents[2]
app = Flask(
    __name__,
    template_folder=str(PROJECT_ROOT / "interface" / "templates"),
    static_folder=str(PROJECT_ROOT / "interface"),
    static_url_path="/static",
)
app.secret_key = SECRET_KEY
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(hours=8)
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = COOKIE_SECURE
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024

ALLOWED_IMAGE_EXTENSIONS = {"jpg", "jpeg", "png", "gif", "webp"}
ALLOWED_VIDEO_EXTENSIONS = {"mp4", "webm", "mov", "m4v"}

CATEGORIES = [
    ("windows", "Ready-made Windows", "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=500&q=80"),
    ("doors", "Doors", "https://images.unsplash.com/photo-1534237710431-e2fc698436d0?auto=format&fit=crop&w=500&q=80"),
    ("tiles", "Tiles", "https://images.unsplash.com/photo-1599619585752-c3edbcca3bd7?auto=format&fit=crop&w=500&q=80"),
    ("pop-ceiling", "POP / POP Ceiling Designs", "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=500&q=80"),
    ("false-ceiling", "False Ceiling", "https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=500&q=80"),
    ("flooring", "Flooring", "https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=500&q=80"),
    ("roofing", "Roofing", "https://images.unsplash.com/photo-1632759145351-1d592919f522?auto=format&fit=crop&w=500&q=80"),
    ("paints", "Paints", "https://images.unsplash.com/photo-1562259929-b4e1fd3aef09?auto=format&fit=crop&w=500&q=80"),
    ("wall-panels", "Wall Panels", "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=500&q=80"),
    ("wallpapers", "Wallpapers", "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=500&q=80"),
    ("electrical", "Electrical Products", "https://images.unsplash.com/photo-1558444479-c8492d9b4049?auto=format&fit=crop&w=500&q=80"),
    ("plumbing", "Plumbing Products", "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=500&q=80"),
]

CATEGORY_SLUGS = {slug for slug, _, _ in CATEGORIES}


def get_db_connection():
    if DB_BACKEND == "sqlite":
        connection = sqlite3.connect(DB_SQLITE_PATH)
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        return connection

    if DB_BACKEND != "mysql":
        raise RuntimeError("DB_BACKEND must be 'mysql' or 'sqlite'")

    return mysql.connector.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASSWORD,
        database=DB_NAME,
        port=DB_PORT,
    )


def adapt_sql(sql):
    if DB_BACKEND == "sqlite":
        return sql.replace("%s", "?")
    return sql


def db_fetchone(sql, params=()):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True) if DB_BACKEND == "mysql" else connection.cursor()
    try:
        cursor.execute(adapt_sql(sql), params)
        row = cursor.fetchone()
        return dict(row) if row else None
    finally:
        cursor.close()
        connection.close()


def db_fetchall(sql, params=()):
    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True) if DB_BACKEND == "mysql" else connection.cursor()
    try:
        cursor.execute(adapt_sql(sql), params)
        return [dict(row) for row in cursor.fetchall()]
    finally:
        cursor.close()
        connection.close()


def db_execute(sql, params=()):
    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        cursor.execute(adapt_sql(sql), params)
        connection.commit()
        return cursor.lastrowid if cursor.lastrowid else cursor.rowcount
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()


def db_transaction(callback):
    connection = get_db_connection()
    cursor = connection.cursor()
    try:
        result = callback(cursor)
        connection.commit()
        return result
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()


def execute_cursor(cursor, sql, params=()):
    cursor.execute(adapt_sql(sql), params)


def is_admin_email(email):
    return bool(email) and email.strip().lower() in ADMIN_EMAILS


def normalize_email(email):
    return email.strip().lower()


def valid_email(email):
    return re.fullmatch(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", email) is not None


def save_media_upload(upload, media_type):
    if not upload or not upload.filename:
        return None

    extension = upload.filename.rsplit(".", 1)[-1].lower() if "." in upload.filename else ""
    allowed_extensions = (
        ALLOWED_IMAGE_EXTENSIONS
        if media_type == "image"
        else ALLOWED_VIDEO_EXTENSIONS
    )
    if extension not in allowed_extensions:
        raise ValueError(
            f"Unsupported {media_type} format. "
            f"Allowed formats: {', '.join(sorted(allowed_extensions))}"
        )

    safe_name = secure_filename(upload.filename)
    if not safe_name:
        raise ValueError("The selected file name is invalid.")

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}_{safe_name}"
    destination = os.path.join(UPLOAD_FOLDER, unique_name)
    upload.save(destination)
    if UPLOAD_BASE_URL == "/static/uploads":
        return url_for("static", filename=f"uploads/{unique_name}")
    return f"{UPLOAD_BASE_URL}/{unique_name}"


def remove_media_upload(media_url):
    if not media_url or not media_url.startswith(f"{UPLOAD_BASE_URL}/"):
        return
    filename = media_url.rsplit("/", 1)[-1]
    destination = os.path.join(UPLOAD_FOLDER, filename)
    try:
        os.remove(destination)
    except FileNotFoundError:
        pass


@app.route("/uploads/<path:filename>")
def uploaded_media(filename):
    return send_from_directory(UPLOAD_FOLDER, filename)


def send_otp_email(email, otp):
    if not SMTP_HOST:
        raise RuntimeError("SMTP_HOST is not configured")

    message = MIMEText(
        f"Your HomeHub password reset OTP is {otp}. "
        "It expires in 10 minutes. Do not share this OTP with anyone.",
        "plain",
        "utf-8",
    )
    message["Subject"] = "HomeHub password reset OTP"
    message["From"] = SMTP_FROM
    message["To"] = email

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as smtp:
        smtp.ehlo()
        if SMTP_USE_TLS:
            smtp.starttls()
            smtp.ehlo()
        if SMTP_USER:
            smtp.login(SMTP_USER, SMTP_PASSWORD)
        smtp.send_message(message)


def password_reset_otp_hash(email, otp):
    value = f"{email}:{otp}:{SECRET_KEY}".encode("utf-8")
    return hashlib.sha256(value).hexdigest()


def clear_password_reset_session():
    for key in (
        "password_reset_email",
        "password_reset_otp_hash",
        "password_reset_expires",
        "password_reset_attempts",
        "password_reset_verified",
    ):
        session.pop(key, None)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        return view(*args, **kwargs)

    return wrapped


def admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        if not session.get("is_admin") or not is_admin_email(session.get("email")):
            abort(403)
        return view(*args, **kwargs)

    return wrapped


def api_admin_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            abort(401)
        if not session.get("is_admin") or not is_admin_email(session.get("email")):
            abort(403)
        return view(*args, **kwargs)

    return wrapped


@app.context_processor
def inject_globals():
    dashboard_endpoint = "owner_dashboard"
    if session.get("is_admin"):
        dashboard_endpoint = "admin_dashboard"
    elif session.get("user_type") == "company_owner":
        dashboard_endpoint = "company_dashboard"
    return {
        "current_user": session.get("name"),
        "current_user_is_admin": session.get("is_admin", False),
        "current_dashboard": dashboard_endpoint,
        "categories": CATEGORIES,
    }


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.path.startswith("/admin") or request.path.startswith("/api/admin"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.route("/")
def index():
    try:
        company_count = db_fetchone("SELECT COUNT(*) AS count FROM companies")["count"]
        product_count = db_fetchone("SELECT COUNT(*) AS count FROM products")["count"]
        featured_products = db_fetchall(
            """
            SELECT p.id, p.product_name, p.description, p.price, p.quality_rating,
                   p.product_image, c.company_name
            FROM products p
            JOIN companies c ON c.id = p.company_id
            ORDER BY p.created_at DESC
            LIMIT 4
            """
        )
        featured_companies = db_fetchall(
            """
            SELECT id, company_name, description, phone, address
            FROM companies
            ORDER BY created_at DESC
            LIMIT 4
            """
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load homepage database data")
        abort(503)

    return render_template(
        "index.html",
        company_count=company_count,
        product_count=product_count,
        category_count=len(CATEGORIES),
        featured_products=featured_products,
        featured_companies=featured_companies,
    )


@app.route("/products")
def products():
    category = request.args.get("category", "").strip()
    search = request.args.get("search", "").strip()
    params = []
    conditions = []
    if category:
        conditions.append("p.category = %s")
        params.append(category)
    if search:
        conditions.append("(p.product_name LIKE %s OR p.description LIKE %s OR c.company_name LIKE %s)")
        term = f"%{search}%"
        params.extend([term, term, term])

    sql = """
        SELECT p.id, p.product_name, p.description, p.price, p.quality_rating,
               p.product_image, p.product_video, p.category, c.company_name
        FROM products p
        JOIN companies c ON c.id = p.company_id
    """
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += " ORDER BY p.created_at DESC"

    try:
        product_rows = db_fetchall(sql, tuple(params))
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load products")
        abort(503)

    return render_template(
        "products.html",
        category=category,
        search=search,
        products=product_rows,
    )


@app.route("/companies")
def companies():
    try:
        company_rows = db_fetchall(
            """
            SELECT id, company_name, description, phone, address, created_at
            FROM companies
            ORDER BY created_at DESC
            """
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load companies")
        abort(503)
    return render_template("companies.html", companies=company_rows)


@app.route("/compare")
@login_required
def compare():
    try:
        comparison_rows = db_fetchall(
            """
            SELECT co.id, p.product_name, p.price, p.quality_rating,
                   c.company_name
            FROM comparisons co
            JOIN products p ON p.id = co.product_id
            JOIN companies c ON c.id = p.company_id
            WHERE co.user_id = %s
            ORDER BY co.created_at DESC
            """,
            (session["user_id"],),
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load comparisons")
        abort(503)
    return render_template("compare.html", comparisons=comparison_rows)


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        name = request.form.get("name", "").strip()
        phone = request.form.get("phone", "").strip()
        email = normalize_email(request.form.get("email", ""))
        password = request.form.get("password", "")
        user_type = request.form.get("user_type", "house_owner")
        company_name = request.form.get("company_name", "").strip()

        if not name or not phone or not email or not password:
            flash("Please complete all required fields.")
            return redirect(url_for("register"))
        if not valid_email(email):
            flash("Please enter a valid email address.")
            return redirect(url_for("register"))
        if user_type not in {"house_owner", "company_owner"}:
            flash("Invalid account type.")
            return redirect(url_for("register"))
        if user_type == "company_owner" and not company_name:
            flash("Please enter your company name.")
            return redirect(url_for("register"))

        try:
            existing = db_fetchone(
                "SELECT id FROM users WHERE email = %s OR phone = %s",
                (email, phone),
            )
            if existing:
                flash("Email address or phone number already registered.")
                return redirect(url_for("register"))

            role = "admin" if is_admin_email(email) else "normal"

            def insert_user(cursor):
                execute_cursor(
                    cursor,
                    """
                    INSERT INTO users
                    (name, phone, email, password, user_type, role, account_status)
                    VALUES (%s, %s, %s, %s, %s, %s, 'active')
                    """,
                    (name, phone, email, generate_password_hash(password), user_type, role),
                )
                user_id = cursor.lastrowid
                if user_type == "company_owner":
                    execute_cursor(
                        cursor,
                        """
                        INSERT INTO companies (user_id, company_name, phone)
                        VALUES (%s, %s, %s)
                        """,
                        (user_id, company_name, phone),
                    )
                return user_id

            db_transaction(insert_user)
        except (mysql.connector.IntegrityError, sqlite3.IntegrityError):
            flash("Email address or phone number already registered.")
            return redirect(url_for("register"))
        except (mysql.connector.Error, sqlite3.Error):
            app.logger.exception("Unable to register user")
            abort(503)

        flash("Registration successful. Please login.")
        return redirect(url_for("login"))

    return render_template("register.html")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        identifier = request.form.get("identifier", "").strip()
        password = request.form.get("password", "")

        try:
            user = db_fetchone(
                """
                SELECT id, name, phone, email, password, user_type, role, account_status
                FROM users
                WHERE email = %s OR phone = %s
                """,
                (identifier.lower(), identifier),
            )
        except (mysql.connector.Error, sqlite3.Error):
            app.logger.exception("Unable to authenticate user")
            abort(503)

        if not user or user["account_status"] != "active":
            flash("Invalid email/phone or password.")
            return redirect(url_for("login"))

        try:
            password_valid = check_password_hash(user["password"], password)
        except ValueError:
            password_valid = False

        if password_valid:
            is_admin = is_admin_email(user["email"])
            role = "admin" if is_admin else "normal"
            try:
                db_execute(
                    "UPDATE users SET role = %s WHERE id = %s",
                    (role, user["id"]),
                )
            except (mysql.connector.Error, sqlite3.Error):
                app.logger.exception("Unable to synchronize account role")
                abort(503)

            session.clear()
            session.permanent = True
            session["user_id"] = user["id"]
            session["name"] = user["name"]
            session["email"] = user["email"]
            session["user_type"] = user["user_type"]
            session["role"] = role
            session["is_admin"] = is_admin

            if is_admin:
                return redirect(url_for("admin_dashboard"))
            if user["user_type"] == "company_owner":
                return redirect(url_for("company_dashboard"))
            return redirect(url_for("owner_dashboard"))

        flash("Invalid email/phone or password.")
        return redirect(url_for("login"))

    return render_template("login.html")


@app.route("/forgot-password", methods=["GET", "POST"])
def forgot_password():
    if request.method == "POST":
        email = normalize_email(request.form.get("email", ""))
        if not valid_email(email):
            flash("Please enter a valid email address.")
            return redirect(url_for("forgot_password"))

        try:
            user = db_fetchone(
                "SELECT id FROM users WHERE email = %s AND account_status = 'active'",
                (email,),
            )
        except (mysql.connector.Error, sqlite3.Error):
            app.logger.exception("Unable to look up password reset account")
            abort(503)

        if user:
            otp = f"{secrets.randbelow(1000000):06d}"
            session["password_reset_email"] = email
            session["password_reset_otp_hash"] = password_reset_otp_hash(email, otp)
            session["password_reset_expires"] = time.time() + 600
            session["password_reset_attempts"] = 0
            session.pop("password_reset_verified", None)

            try:
                send_otp_email(email, otp)
            except (OSError, smtplib.SMTPException, RuntimeError):
                clear_password_reset_session()
                app.logger.exception("Unable to send password reset OTP")
                flash(
                    "Email service is not configured. "
                    "Please configure SMTP credentials and try again."
                )
                return redirect(url_for("forgot_password"))

        flash("If an active account uses that email, an OTP has been sent.")
        return redirect(url_for("verify_otp"))

    return render_template("forgot_password.html")


@app.route("/verify-otp", methods=["GET", "POST"])
def verify_otp():
    if "password_reset_email" not in session:
        return redirect(url_for("forgot_password"))

    if request.method == "POST":
        otp = request.form.get("otp", "").strip()
        if not re.fullmatch(r"\d{6}", otp):
            flash("Enter the 6-digit OTP.")
            return redirect(url_for("verify_otp"))

        if time.time() > session.get("password_reset_expires", 0):
            clear_password_reset_session()
            flash("The OTP expired. Request a new one.")
            return redirect(url_for("forgot_password"))

        attempts = session.get("password_reset_attempts", 0)
        expected_hash = session.get("password_reset_otp_hash", "")
        actual_hash = password_reset_otp_hash(
            session["password_reset_email"],
            otp,
        )
        if not hmac.compare_digest(expected_hash, actual_hash):
            attempts += 1
            session["password_reset_attempts"] = attempts
            if attempts >= 5:
                clear_password_reset_session()
                flash("Too many incorrect attempts. Request a new OTP.")
                return redirect(url_for("forgot_password"))
            flash("Incorrect OTP.")
            return redirect(url_for("verify_otp"))

        session["password_reset_verified"] = True
        session.pop("password_reset_otp_hash", None)
        session.pop("password_reset_expires", None)
        session.pop("password_reset_attempts", None)
        return redirect(url_for("reset_password"))

    return render_template("verify_otp.html")


@app.route("/reset-password", methods=["GET", "POST"])
def reset_password():
    if not session.get("password_reset_verified"):
        return redirect(url_for("forgot_password"))

    if request.method == "POST":
        password = request.form.get("password", "")
        confirm_password = request.form.get("confirm_password", "")
        if len(password) < 8:
            flash("Password must contain at least 8 characters.")
            return redirect(url_for("reset_password"))
        if password != confirm_password:
            flash("Passwords do not match.")
            return redirect(url_for("reset_password"))

        email = session.get("password_reset_email")
        try:
            db_execute(
                "UPDATE users SET password = %s WHERE email = %s",
                (generate_password_hash(password), email),
            )
        except (mysql.connector.Error, sqlite3.Error):
            app.logger.exception("Unable to reset password")
            abort(503)

        clear_password_reset_session()
        flash("Password updated successfully. Please login.")
        return redirect(url_for("login"))

    return render_template("reset_password.html")


@app.route("/owner-dashboard")
@login_required
def owner_dashboard():
    if session.get("user_type") == "company_owner":
        return redirect(url_for("company_dashboard"))
    try:
        comparison_rows = db_fetchall(
            """
            SELECT co.id, p.product_name, p.price, p.quality_rating,
                   c.company_name
            FROM comparisons co
            JOIN products p ON p.id = co.product_id
            JOIN companies c ON c.id = p.company_id
            WHERE co.user_id = %s
            ORDER BY co.created_at DESC
            """,
            (session["user_id"],),
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load owner dashboard")
        abort(503)
    return render_template(
        "owner_dashboard.html",
        name=session["name"],
        comparisons=comparison_rows,
    )


@app.route("/company-dashboard", methods=["GET", "POST"])
@login_required
def company_dashboard():
    if session.get("user_type") != "company_owner":
        return redirect(url_for("owner_dashboard"))

    try:
        company = db_fetchone(
            "SELECT id, company_name FROM companies WHERE user_id = %s",
            (session["user_id"],),
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load company")
        abort(503)

    if not company:
        abort(404)

    if request.method == "POST":
        product_name = request.form.get("product_name", "").strip()
        description = request.form.get("description", "").strip()
        price = request.form.get("price", "").strip()
        quality_rating = request.form.get("quality_rating", "0").strip()
        category = request.form.get("category", "").strip()
        product_image = request.form.get("product_image", "").strip()
        product_video = request.form.get("product_video", "").strip()
        image_upload = request.files.get("product_image_file")
        video_upload = request.files.get("product_video_file")

        if not product_name or not price or category not in CATEGORY_SLUGS:
            flash("Please complete the product name, price, and category.")
            return redirect(url_for("company_dashboard"))

        try:
            price_value = float(price)
            rating_value = float(quality_rating)
        except ValueError:
            flash("Price and rating must be numbers.")
            return redirect(url_for("company_dashboard"))

        if price_value < 0 or rating_value < 0 or rating_value > 5:
            flash("Price cannot be negative and rating must be between 0 and 5.")
            return redirect(url_for("company_dashboard"))

        uploaded_image_url = None
        uploaded_video_url = None
        try:
            uploaded_image_url = save_media_upload(image_upload, "image")
            uploaded_video_url = save_media_upload(video_upload, "video")
        except (OSError, ValueError) as error:
            remove_media_upload(uploaded_image_url)
            remove_media_upload(uploaded_video_url)
            flash(str(error))
            return redirect(url_for("company_dashboard"))

        product_image = uploaded_image_url or product_image or None
        product_video = uploaded_video_url or product_video or None

        try:
            db_execute(
                """
                INSERT INTO products
                (company_id, product_name, description, price, quality_rating,
                 category, product_image, product_video)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    company["id"],
                    product_name,
                    description,
                    price_value,
                    rating_value,
                    category,
                    product_image,
                    product_video,
                ),
            )
        except (mysql.connector.Error, sqlite3.Error):
            remove_media_upload(uploaded_image_url)
            remove_media_upload(uploaded_video_url)
            app.logger.exception("Unable to add product")
            abort(503)

        flash("Product published.")
        return redirect(url_for("company_dashboard"))

    try:
        product_rows = db_fetchall(
            """
            SELECT id, product_name, description, price, quality_rating,
                   category, product_image, product_video, created_at
            FROM products
            WHERE company_id = %s
            ORDER BY created_at DESC
            """,
            (company["id"],),
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load company products")
        abort(503)

    return render_template(
        "company_dashboard.html",
        name=session["name"],
        company=company,
        products=product_rows,
    )


@app.route("/admin/dashboard")
@admin_required
def admin_dashboard():
    try:
        counts = {
            "users": db_fetchone("SELECT COUNT(*) AS count FROM users")["count"],
            "companies": db_fetchone("SELECT COUNT(*) AS count FROM companies")["count"],
            "products": db_fetchone("SELECT COUNT(*) AS count FROM products")["count"],
            "comparisons": db_fetchone("SELECT COUNT(*) AS count FROM comparisons")["count"],
        }
        recent_users = db_fetchall(
            """
            SELECT id, name, email, phone, created_at, account_status, role
            FROM users
            ORDER BY created_at DESC
            LIMIT 5
            """
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load admin dashboard")
        abort(503)
    return render_template(
        "admin_dashboard.html",
        counts=counts,
        recent_users=recent_users,
    )


@app.route("/admin/users")
@admin_required
def admin_users():
    try:
        user_rows = db_fetchall(
            """
            SELECT id, name, email, phone, created_at, account_status, role
            FROM users
            ORDER BY created_at DESC
            """
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load user management")
        abort(503)
    return render_template("admin_users.html", users=user_rows)


@app.route("/admin/users/<int:user_id>/status", methods=["POST"])
@admin_required
def update_user_status(user_id):
    status = request.form.get("account_status")
    if status not in {"active", "suspended"}:
        abort(400)
    try:
        db_execute(
            "UPDATE users SET account_status = %s WHERE id = %s",
            (status, user_id),
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to update user status")
        abort(503)
    flash("Account status updated.")
    return redirect(url_for("admin_users"))


@app.route("/api/admin/users")
@api_admin_required
def api_admin_users():
    try:
        user_rows = db_fetchall(
            """
            SELECT id, name, email, phone, created_at, account_status, role
            FROM users
            ORDER BY created_at DESC
            """
        )
    except (mysql.connector.Error, sqlite3.Error):
        app.logger.exception("Unable to load admin API users")
        abort(503)
    return jsonify({"users": user_rows})


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("index"))


if __name__ == "__main__":
    app.run(debug=False)
