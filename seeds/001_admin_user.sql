-- Seed: Default super admin user
-- Password: Admin@123456 (argon2id hash)
INSERT INTO admin_users (email, password_hash, first_name, last_name, role, is_active)
VALUES (
  'admin@headless-ecom.ma',
  '$argon2id$v=19$m=65536,t=3,p=4$xktqGEEsQfSfinmFZGCWTQ$cFNSuCfzN7dtpHRfvR3KdxK3XX4U8Oyk6Xm4WCHdcrU',
  'Super',
  'Admin',
  'super_admin',
  true
) ON CONFLICT (email) DO NOTHING;
