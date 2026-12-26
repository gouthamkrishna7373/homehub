const fs = require("fs");
const path = require("path");
const db = require("../config/db");
const { getProductById, getMedia } = require("../models/queries");

function cleanupFiles(files = []) {
  for (const file of files) {
    try { fs.unlinkSync(file.path); } catch (error) {
      if (error.code !== "ENOENT") console.error(error);
    }
  }
}

async function createProduct(req, res, next) {
  const files = [...(req.files?.images || []), ...(req.files?.videos || [])];
  try {
    const { product_name, description, quality, price, rating, category_id } = req.body;
    const numericPrice = Number(price);
    const numericRating = Number(rating);
    if (!product_name || !description || !quality || !category_id ||
      !Number.isFinite(numericPrice) || numericPrice < 0 ||
      !Number.isFinite(numericRating) || numericRating < 0 || numericRating > 5) {
      cleanupFiles(files);
      return res.status(400).json({ message: "Complete every product field with valid values." });
    }

    const [companyRows] = await db.execute(
      "SELECT id FROM companies WHERE owner_user_id = ?",
      [req.user.id]
    );
    if (!companyRows[0]) {
      cleanupFiles(files);
      return res.status(400).json({ message: "Create a company profile before adding products." });
    }

    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute(
        `INSERT INTO products
         (company_id, owner_user_id, category_id, product_name, description, quality, price, rating)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [companyRows[0].id, req.user.id, category_id, product_name, description, quality, numericPrice, numericRating]
      );
      const productId = result.insertId;
      for (const file of req.files?.images || []) {
        await connection.execute(
          "INSERT INTO product_images (product_id, file_path) VALUES (?, ?)",
          [productId, `/uploads/${path.basename(file.path)}`]
        );
      }
      for (const file of req.files?.videos || []) {
        await connection.execute(
          "INSERT INTO product_videos (product_id, file_path) VALUES (?, ?)",
          [productId, `/uploads/${path.basename(file.path)}`]
        );
      }
      await connection.commit();
      return res.status(201).json({ message: "Product submitted for approval.", productId });
    } catch (error) {
      await connection.rollback();
      cleanupFiles(files);
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    next(error);
  }
}

async function listProducts(req, res, next) {
  try {
    const conditions = ["p.status = 'approved'"];
    const params = [];
    if (req.query.search) {
      conditions.push("(p.product_name LIKE ? OR c.company_name LIKE ?)");
      params.push(`%${req.query.search}%`, `%${req.query.search}%`);
    }
    if (req.query.category) {
      conditions.push("cat.slug = ?");
      params.push(req.query.category);
    }
    if (req.query.min_price) {
      conditions.push("p.price >= ?");
      params.push(Number(req.query.min_price));
    }
    if (req.query.max_price) {
      conditions.push("p.price <= ?");
      params.push(Number(req.query.max_price));
    }
    if (req.query.min_rating) {
      conditions.push("p.rating >= ?");
      params.push(Number(req.query.min_rating));
    }

    const [rows] = await db.execute(
      `SELECT p.*, c.company_name, cat.name AS category_name, cat.slug AS category_slug
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.created_at DESC`,
      params
    );
    const products = await Promise.all(rows.map(async (product) => ({
      ...product,
      ...(await getMedia(product.id)),
    })));
    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await getProductById(req.params.id);
    if (!product || product.status !== "approved") {
      return res.status(404).json({ message: "Product not found." });
    }
    return res.json({ product: { ...product, ...(await getMedia(product.id)) } });
  } catch (error) {
    next(error);
  }
}

async function companyProducts(req, res, next) {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, c.company_name, cat.name AS category_name
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE p.owner_user_id = ? ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    const products = await Promise.all(rows.map(async (p) => ({ ...p, ...(await getMedia(p.id)) })));
    return res.json({ products });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const [rows] = await db.execute(
      "SELECT id FROM products WHERE id = ? AND owner_user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ message: "Product not found." });
    const allowed = ["product_name", "description", "quality", "price", "rating", "category_id"];
    const fields = allowed.filter((field) => req.body[field] !== undefined);
    if (!fields.length) return res.status(400).json({ message: "No fields supplied." });
    await db.execute(
      `UPDATE products SET ${fields.map((field) => `${field} = ?`).join(", ")}, status = 'pending'
       WHERE id = ?`,
      [...fields.map((field) => req.body[field]), req.params.id]
    );
    return res.json({ message: "Product updated and submitted for approval." });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const product = await getProductById(req.params.id);
    if (!product || product.owner_user_id !== req.user.id) {
      return res.status(404).json({ message: "Product not found." });
    }
    const media = await getMedia(product.id);
    await db.execute("DELETE FROM products WHERE id = ?", [product.id]);
    for (const item of [...media.images, ...media.videos]) {
      try { fs.unlinkSync(path.join(__dirname, "..", "uploads", path.basename(item.file_path))); } catch (_) {}
    }
    return res.json({ message: "Product deleted." });
  } catch (error) {
    next(error);
  }
}

async function compareProducts(req, res, next) {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : [];
    if (!ids.length || ids.length > 4) {
      return res.status(400).json({ message: "Select between 1 and 4 products." });
    }
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await db.execute(
      `SELECT p.*, c.company_name, cat.name AS category_name
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE p.status = 'approved' AND p.id IN (${placeholders})`,
      ids
    );
    return res.json({ products: rows });
  } catch (error) {
    next(error);
  }
}

module.exports = { createProduct, listProducts, getProduct, companyProducts, updateProduct, deleteProduct, compareProducts };
