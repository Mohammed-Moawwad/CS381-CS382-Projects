-- Run once in MySQL Workbench as root, after schema.sql and seed.sql.
-- Creates the least-privilege account the PHP application uses (no DROP/ALTER rights).
CREATE USER IF NOT EXISTS 'yic_app'@'localhost' IDENTIFIED BY 'YicApp@2026';
GRANT SELECT, INSERT, UPDATE, DELETE ON yic_insights.* TO 'yic_app'@'localhost';
FLUSH PRIVILEGES;
