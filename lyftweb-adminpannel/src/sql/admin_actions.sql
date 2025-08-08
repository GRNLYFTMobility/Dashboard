-- Admin actions table for audit logging
CREATE TABLE IF NOT EXISTS admin_actions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES users(id),
  action_type TEXT NOT NULL, -- e.g., 'manual_driver_assignment', 'auto_driver_assignment', etc.
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS admin_actions_admin_id_idx ON admin_actions(admin_id);
CREATE INDEX IF NOT EXISTS admin_actions_action_type_idx ON admin_actions(action_type);
CREATE INDEX IF NOT EXISTS admin_actions_created_at_idx ON admin_actions(created_at);

-- Grant permissions to authenticated users
ALTER TABLE admin_actions ENABLE ROW LEVEL SECURITY;

-- Policy for admin users to see all actions
CREATE POLICY admin_view_all_actions ON admin_actions
  FOR SELECT USING (auth.jwt() ->> 'role' IN ('admin', 'super_admin'));

-- Policy for admin users to insert actions
CREATE POLICY admin_insert_actions ON admin_actions
  FOR INSERT WITH CHECK (auth.jwt() ->> 'role' IN ('admin', 'super_admin', 'dispatcher'));

-- Function to get recent admin actions
CREATE OR REPLACE FUNCTION get_recent_admin_actions(
  p_limit INTEGER DEFAULT 50,
  p_action_type TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  admin_id UUID,
  admin_email TEXT,
  action_type TEXT,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id,
    a.admin_id,
    u.email AS admin_email,
    a.action_type,
    a.details,
    a.created_at
  FROM
    admin_actions a
    LEFT JOIN users u ON a.admin_id = u.id
  WHERE
    (p_action_type IS NULL OR a.action_type = p_action_type)
  ORDER BY
    a.created_at DESC
  LIMIT p_limit;
END;
$$; 