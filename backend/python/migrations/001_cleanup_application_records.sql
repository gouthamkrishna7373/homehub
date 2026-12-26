-- Run only after production-record deletion has been explicitly approved.
-- This removes application rows in child-to-parent order and preserves tables,
-- schemas, relationships, and authentication configuration.

START TRANSACTION;

DELETE FROM comparisons;
DELETE FROM products;
DELETE FROM companies;
DELETE FROM users;

COMMIT;
