-- Lyft India Admin Users Seed Script
-- Note: This file is for reference only. Users should be created using the Supabase auth API
-- along with insertions into the users table.

/*
-- Important Note: These inserts will only add records to the users table,
-- but they will not create the authentication records in Supabase Auth.
-- Use the JavaScript function provided in the admin panel to create both.

-- Super Admin user
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000001', 'superadmin@lyftindia.com', 'Super Admin', 'super_admin');

-- Regular Admin user
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000002', 'admin@lyftindia.com', 'Admin User', 'admin');

-- Demo Operator user
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000003', 'operator@lyftindia.com', 'Demo Operator', 'operator');

-- Demo Dispatcher user
INSERT INTO users (id, email, full_name, role) 
VALUES ('00000000-0000-0000-0000-000000000004', 'dispatcher@lyftindia.com', 'Demo Dispatcher', 'dispatcher');
*/

-- The correct way to create users is to use the Supabase auth API first, then insert into users table.
-- See the CreateAdminUsers.js script for implementation details. 