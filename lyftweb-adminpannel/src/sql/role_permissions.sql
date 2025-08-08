-- Role Permissions table to store access control settings
CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role TEXT NOT NULL,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(role, resource, action)
);

-- Roles table to store role definitions
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_system_role BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Update users table to reference roles by ID
ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id UUID REFERENCES roles(id);

-- Create function for setting up default roles and permissions
CREATE OR REPLACE FUNCTION initialize_rbac_system()
RETURNS VOID AS $$
DECLARE
  super_admin_role_id UUID;
  admin_role_id UUID;
  operator_role_id UUID;
  dispatcher_role_id UUID;
BEGIN
  -- Create tables if they don't exist
  CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    is_system_role BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
  );
  
  CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role TEXT NOT NULL,
    resource TEXT NOT NULL,
    action TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(role, resource, action)
  );
  
  -- Insert default roles if not exists
  INSERT INTO roles (name, description, is_system_role)
  VALUES 
    ('super_admin', 'Super Administrator with full system access', TRUE),
    ('admin', 'Administrator with management access', TRUE),
    ('operator', 'Operator with limited access', TRUE),
    ('dispatcher', 'Dispatcher with ride management access', TRUE)
  ON CONFLICT (name) DO NOTHING;
  
  -- Get role IDs for reference
  SELECT id INTO super_admin_role_id FROM roles WHERE name = 'super_admin';
  SELECT id INTO admin_role_id FROM roles WHERE name = 'admin';
  SELECT id INTO operator_role_id FROM roles WHERE name = 'operator';
  SELECT id INTO dispatcher_role_id FROM roles WHERE name = 'dispatcher';
  
  -- Insert default permissions
  -- Super Admin has all permissions
  INSERT INTO role_permissions (role, resource, action)
  VALUES
    ('super_admin', '*', '*')
  ON CONFLICT (role, resource, action) DO NOTHING;
  
  -- Admin permissions
  INSERT INTO role_permissions (role, resource, action)
  VALUES
    ('admin', '*', '*')
  ON CONFLICT (role, resource, action) DO NOTHING;
  
  -- Operator permissions
  INSERT INTO role_permissions (role, resource, action)
  VALUES
    ('operator', 'rides', 'view'),
    ('operator', 'rides', 'create'),
    ('operator', 'rides', 'edit'),
    ('operator', 'drivers', 'view'),
    ('operator', 'riders', 'view'),
    ('operator', 'notifications', 'view')
  ON CONFLICT (role, resource, action) DO NOTHING;
  
  -- Dispatcher permissions
  INSERT INTO role_permissions (role, resource, action)
  VALUES
    ('dispatcher', 'rides', 'view'),
    ('dispatcher', 'rides', 'create'),
    ('dispatcher', 'rides', 'edit'),
    ('dispatcher', 'drivers', 'view'),
    ('dispatcher', 'promos', 'view'),
    ('dispatcher', 'promos', 'use')
  ON CONFLICT (role, resource, action) DO NOTHING;
END;
$$ LANGUAGE plpgsql;

-- Function to check if a user has a permission
CREATE OR REPLACE FUNCTION user_has_permission(
  user_id UUID,
  required_resource TEXT,
  required_action TEXT
) RETURNS BOOLEAN AS $$
DECLARE
  user_role TEXT;
  has_permission BOOLEAN;
BEGIN
  -- Get the user's role
  SELECT role INTO user_role FROM users WHERE id = user_id;
  
  -- Check for direct permission or wildcard
  SELECT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE 
      role = user_role 
      AND (resource = required_resource OR resource = '*')
      AND (action = required_action OR action = '*')
  ) INTO has_permission;
  
  RETURN has_permission;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER; 