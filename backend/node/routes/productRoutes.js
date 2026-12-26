const express = require("express");
const upload = require("../middleware/upload");
const { authenticate, authorize } = require("../middleware/auth");
const product = require("../controllers/productController");

const router = express.Router();

router.get("/", product.listProducts);
router.get("/categories", async (req, res, next) => {
  try {
    const db = require("../config/db");
    const [categories] = await db.execute("SELECT * FROM categories ORDER BY name");
    res.json({ categories });
  } catch (error) {
    next(error);
  }
});
router.get("/:id", product.getProduct);
router.post("/compare", authenticate, authorize("home_owner", "admin"), product.compareProducts);
router.post("/", authenticate, authorize("company_owner", "admin"), upload, product.createProduct);
router.get("/company/mine", authenticate, authorize("company_owner", "admin"), product.companyProducts);
router.patch("/:id", authenticate, authorize("company_owner", "admin"), product.updateProduct);
router.delete("/:id", authenticate, authorize("company_owner", "admin"), product.deleteProduct);

module.exports = router;
