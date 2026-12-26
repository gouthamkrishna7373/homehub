const db = require("../config/db");

async function users(req, res, next) {
  try {
    const search = req.query.search ? `%${req.query.search}%` : "%";
    const [rows] = await db.execute(
      `SELECT id, full_name, email, mobile, role, account_status, created_at
       FROM users WHERE full_name LIKE ? OR email LIKE ? ORDER BY created_at DESC`,
      [search, search]
    );
    return res.json({ users: rows });
  } catch (error) {
    next(error);
  }
}

async function companies(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT c.*, u.full_name AS owner_name, u.email AS owner_email
       FROM companies c JOIN users u ON u.id = c.owner_user_id ORDER BY c.created_at DESC`
    );
    return res.json({ companies: rows });
  } catch (error) {
    next(error);
  }
}

async function products(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, c.company_name, cat.name AS category_name, u.email AS owner_email
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       JOIN users u ON u.id = p.owner_user_id ORDER BY p.created_at DESC`
    );
    return res.json({ products: rows });
  } catch (error) {
    next(error);
  }
}

async function updateProductStatus(req, res, next) {
  try {
    if (!["approved", "rejected"].includes(req.body.status)) {
      return res.status(400).json({ message: "Status must be approved or rejected." });
    }
    await db.execute("UPDATE products SET status = ? WHERE id = ?", [req.body.status, req.params.id]);
    return res.json({ message: `Product ${req.body.status}.` });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    await db.execute("DELETE FROM products WHERE id = ?", [req.params.id]);
    return res.json({ message: "Product deleted." });
  } catch (error) {
    next(error);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    if (!["active", "suspended"].includes(req.body.status)) {
      return res.status(400).json({ message: "Status must be active or suspended." });
    }
    await db.execute("UPDATE users SET account_status = ? WHERE id = ?", [req.body.status, req.params.id]);
    return res.json({ message: "User status updated." });
  } catch (error) {
    next(error);
  }
}

module.exports = { users, companies, products, updateProductStatus, deleteProduct, updateUserStatus };
