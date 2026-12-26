-- Apply after 001_cleanup_application_records.sql.
-- Existing application rows were approved for deletion before this migration.

ALTER TABLE users
    ADD COLUMN email VARCHAR(255) NOT NULL AFTER phone,
    ADD COLUMN role ENUM('normal', 'admin') NOT NULL DEFAULT 'normal' AFTER user_type,
    ADD COLUMN account_status ENUM('active', 'suspended') NOT NULL DEFAULT 'active' AFTER role,
    ADD UNIQUE KEY uq_users_email (email);

ALTER TABLE products
    ADD COLUMN category VARCHAR(50) NOT NULL AFTER quality_rating;

ALTER TABLE comparisons
    ADD UNIQUE KEY uq_user_product (user_id, product_id);
