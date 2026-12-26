-- Apply with a MySQL administrator account.
-- Create the application account separately using scripts/provision_mysql_app_user.py,
-- which reads credentials from environment variables instead of this file.

GRANT SELECT, INSERT, UPDATE ON homehub.users TO 'homehub_app'@'localhost';
GRANT SELECT, INSERT ON homehub.companies TO 'homehub_app'@'localhost';
GRANT SELECT, INSERT ON homehub.products TO 'homehub_app'@'localhost';
GRANT SELECT ON homehub.comparisons TO 'homehub_app'@'localhost';

FLUSH PRIVILEGES;
