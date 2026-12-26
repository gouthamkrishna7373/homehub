ALTER USER 'root'@'localhost' IDENTIFIED BY 'HumeHubLocal2026!';
CREATE USER IF NOT EXISTS 'humehub'@'localhost' IDENTIFIED BY 'HumeHubLocal2026!';
GRANT ALL PRIVILEGES ON humehub.* TO 'humehub'@'localhost';
FLUSH PRIVILEGES;
