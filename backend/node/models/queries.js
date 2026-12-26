const db = require("../config/db");

async function getUserByEmail(email) {
  const [rows] = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0];
}

async function getCompanyByOwner(ownerUserId) {
  const [rows] = await db.execute(
    "SELECT * FROM companies WHERE owner_user_id = ?",
    [ownerUserId]
  );
  return rows[0];
}

async function getProductById(id) {
  const [rows] = await db.execute(
    `SELECT p.*, c.company_name, c.owner_user_id, cat.name AS category_name, cat.slug AS category_slug
     FROM products p
     JOIN companies c ON c.id = p.company_id
     JOIN categories cat ON cat.id = p.category_id
     WHERE p.id = ?`,
    [id]
  );
  return rows[0];
}

async function getMedia(productId) {
  const [images] = await db.execute(
    "SELECT id, file_path FROM product_images WHERE product_id = ?",
    [productId]
  );
  const [videos] = await db.execute(
    "SELECT id, file_path FROM product_videos WHERE product_id = ?",
    [productId]
  );
  return { images, videos };
}

module.exports = { getUserByEmail, getCompanyByOwner, getProductById, getMedia };
