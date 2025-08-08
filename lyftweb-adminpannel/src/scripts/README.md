# Admin Scripts

This directory contains utility scripts for managing the Lyft India Admin panel.

## Creating Admin Users

The `createAdminUsers.js` script allows you to create super admin and demo user accounts with predefined passwords.

### Prerequisites

- Node.js installed
- Supabase project with Service Role key (admin access)

### Setup

1. Make sure your environment variables are set:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

   You can find these values in your Supabase project dashboard under Settings > API.

2. Install the required dependencies:
   ```bash
   npm install
   ```

### Running the Script

```bash
# From the project root directory
node -r dotenv/config src/scripts/createAdminUsers.js
```

This will create the following user accounts:

| Email                   | Password     | Role         |
|-------------------------|--------------|--------------|
| superadmin@lyftindia.com | lyftindia50k | super_admin  |
| admin@lyftindia.com     | lyftindia50k | admin        |
| operator@lyftindia.com  | lyftindia50k | operator     |
| dispatcher@lyftindia.com | lyftindia50k | dispatcher   |

### Security Notes

- This script should only be run by authorized administrators
- After running in production, consider changing the default passwords
- The service role key has admin privileges, keep it secure
- Do not commit the .env file with your keys to version control 