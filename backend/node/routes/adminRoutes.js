const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");
const admin = require("../controllers/adminController");

const router = express.Router();
router.use(authenticate, authorize("admin"));

router.get("/users", admin.users);
router.get("/companies", admin.companies);
router.get("/products", admin.products);
router.patch("/products/:id/status", admin.updateProductStatus);
router.delete("/products/:id", admin.deleteProduct);
router.patch("/users/:id/status", admin.updateUserStatus);

module.exports = router;
