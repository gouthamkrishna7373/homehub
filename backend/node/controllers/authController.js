const bcrypt = require("bcryptjs");
const db = require("../config/db");
const { getUserByEmail, getCompanyByOwner } = require("../models/queries");
const { signToken, ADMIN_EMAILS } = require("../middleware/auth");

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function register(req, res, next) {
  try {
    const fullName = String(req.body.full_name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const mobile = String(req.body.mobile || "").trim();
    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirm_password || "");

    if (!fullName || !email || !mobile || !password) {
      return res.status(400).json({ message: "All registration fields are required." });
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (password.length < 8 || password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords must match and contain at least 8 characters." });
    }

    const existing = await getUserByEmail(email);
    if (existing) return res.status(409).json({ message: "Email is already registered." });

    const passwordHash = await bcrypt.hash(password, 12);
    const role = ADMIN_EMAILS.has(email) ? "admin" : "home_owner";
    const [result] = await db.execute(
      "INSERT INTO users (full_name, email, mobile, password_hash, role) VALUES (?, ?, ?, ?, ?)",
      [fullName, email, mobile, passwordHash, role]
    );
    const user = { id: result.insertId, full_name: fullName, email, role };
    return res.status(201).json({ token: signToken(user), user });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    if (!validateEmail(email) || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await getUserByEmail(email);
    if (!user || user.account_status !== "active") {
      return res.status(401).json({ message: "Invalid email or password." });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ message: "Invalid email or password." });

    const serverRole = ADMIN_EMAILS.has(email) ? "admin" : user.role === "admin" ? "home_owner" : user.role;
    if (serverRole !== user.role) {
      await db.execute("UPDATE users SET role = ? WHERE id = ?", [serverRole, user.id]);
    }
    const safeUser = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      role: serverRole,
    };
    return res.json({ token: signToken(safeUser), user: safeUser });
  } catch (error) {
    next(error);
  }
}

async function selectRole(req, res, next) {
  try {
    if (req.user.role === "admin") {
      return res.json({ user: req.user, company: await getCompanyByOwner(req.user.id) });
    }
    const role = req.body.role;
    if (!["home_owner", "company_owner"].includes(role)) {
      return res.status(400).json({ message: "Select a valid account role." });
    }

    await db.execute("UPDATE users SET role = ? WHERE id = ?", [role, req.user.id]);
    let company = null;
    if (role === "company_owner") {
      const companyName = String(req.body.company_name || "").trim();
      if (!companyName) {
        return res.status(400).json({ message: "Company name is required." });
      }
      company = await getCompanyByOwner(req.user.id);
      if (!company) {
        const [result] = await db.execute(
          "INSERT INTO companies (owner_user_id, company_name) VALUES (?, ?)",
          [req.user.id, companyName]
        );
        company = { id: result.insertId, owner_user_id: req.user.id, company_name: companyName };
      }
    }

    const user = { ...req.user, role };
    return res.json({ token: signToken(user), user, company });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, selectRole };
