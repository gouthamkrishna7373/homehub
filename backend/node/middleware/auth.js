const jwt = require("jsonwebtoken");
const db = require("../config/db");

const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await db.execute(
      "SELECT id, full_name, email, role, account_status FROM users WHERE id = ?",
      [payload.sub]
    );
    const user = rows[0];
    if (!user || user.account_status !== "active") {
      return res.status(401).json({ message: "Account is not active." });
    }

    const serverRole = ADMIN_EMAILS.has(user.email.toLowerCase())
      ? "admin"
      : user.role === "admin"
        ? "home_owner"
        : user.role;
    req.user = { ...user, role: serverRole };
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Forbidden." });
    }
    next();
  };
}

module.exports = { authenticate, authorize, signToken, ADMIN_EMAILS };
