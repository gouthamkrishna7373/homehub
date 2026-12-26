const db = require("../config/db");

async function homeDashboard(req, res, next) {
  try {
    const company = req.query.company || null;
    const category = req.query.category || null;
    const conditions = ["p.status = 'approved'"];
    const params = [];
    if (company) { conditions.push("c.company_name = ?"); params.push(company); }
    if (category) { conditions.push("cat.slug = ?"); params.push(category); }
    const where = conditions.join(" AND ");

    const [[totals]] = await db.execute(
      `SELECT COUNT(*) AS total_products, COUNT(DISTINCT c.id) AS total_companies,
              AVG(p.rating) AS average_rating
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id WHERE ${where}`,
      params
    );
    const [categoryCounts] = await db.execute(
      `SELECT cat.name, COUNT(*) AS count FROM products p
       JOIN categories cat ON cat.id = p.category_id JOIN companies c ON c.id = p.company_id
       WHERE ${where} GROUP BY cat.id, cat.name ORDER BY count DESC`,
      params
    );
    const [companyCounts] = await db.execute(
      `SELECT c.company_name, COUNT(*) AS count FROM products p
       JOIN companies c ON c.id = p.company_id JOIN categories cat ON cat.id = p.category_id
       WHERE ${where} GROUP BY c.id, c.company_name ORDER BY count DESC`,
      params
    );
    const [priceData] = await db.execute(
      `SELECT p.product_name, p.price, p.rating, p.quality
       FROM products p JOIN companies c ON c.id = p.company_id
       JOIN categories cat ON cat.id = p.category_id
       WHERE ${where} ORDER BY p.price`,
      params
    );
    const [companies] = await db.execute("SELECT company_name FROM companies ORDER BY company_name");
    return res.json({ totals, categoryCounts, companyCounts, priceData, companies });
  } catch (error) {
    next(error);
  }
}

module.exports = { homeDashboard };
