# Lyft India Admin Panel - Vercel Deployment Guide

This guide explains how to deploy the Lyft India Admin Panel to Vercel for production.

## Prerequisites

1. A Vercel account
2. Supabase project with proper configuration
3. Git repository setup (GitHub, GitLab, or Bitbucket)

## Environment Variables Setup

Before deploying, you need to set up the following environment variables in Vercel:

1. Log in to [Vercel](https://vercel.com)
2. Go to your project settings
3. Navigate to the "Environment Variables" tab
4. Add the following environment variables:

```
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
SUPABASE_JWT_SECRET=your-supabase-jwt-secret

# Application URLs
NEXT_PUBLIC_ADMIN_URL=https://admin.lyftindia.in
NEXT_PUBLIC_RIDER_APP_URL=https://rider.lyftindia.in
NEXT_PUBLIC_DRIVER_APP_URL=https://driver.lyftindia.in

# Application Mode
NEXT_PUBLIC_APPLICATION_MODE=production
```

## Deployment Methods

### Method 1: Deploy via Vercel Dashboard

1. Connect your Git repository to Vercel
2. Configure the project settings:
   - Framework Preset: Next.js
   - Root Directory: `./` (or the directory containing your Next.js app)
   - Build Command: `npm run build`
   - Output Directory: `.next`
3. Click "Deploy"

### Method 2: Deploy via Vercel CLI

1. Make sure you have the Vercel CLI installed:
   ```
   npm install -g vercel
   ```

2. Log in to your Vercel account:
   ```
   vercel login
   ```

3. Run the deployment script:
   ```
   npm run deploy
   ```

   For production deployment:
   ```
   npm run deploy:prod
   ```

## Domain Configuration

After deploying, set up your custom domain:

1. Go to your project settings in Vercel
2. Navigate to the "Domains" tab
3. Add your domain (e.g. `admin.lyftindia.in`)
4. Follow the DNS configuration instructions

## Post-Deployment Verification

After deployment, verify that:

1. The application loads correctly at the production URL
2. Authentication works properly
3. API endpoints return expected responses with correct CORS headers
4. Real-time features work as expected

## Monitoring and Logs

1. Use Vercel Analytics to monitor performance
2. Check deployment logs in the Vercel dashboard
3. Set up error monitoring with Sentry or a similar service

## Troubleshooting

If you encounter deployment issues:

1. Check the build logs in Vercel dashboard
2. Verify environment variables are set correctly
3. Ensure serverless function sizes don't exceed limits (50MB)
4. Check for incompatible Node.js APIs not supported in serverless environments

## Additional Optimizations

1. Enable Vercel Edge Functions for better performance
2. Configure caching for static assets
3. Use Vercel's Image Optimization API for images
 