HOW TO WEARING — STORE + ADMIN DASHBOARD

This ZIP is arranged with index.html at the deployment root. It includes:
- Storefront: index.html
- Admin page: /admin.html
- Order API: /.netlify/functions/orders
- Admin API: /.netlify/functions/admin

IMPORTANT: Deploy as a Netlify site with Functions enabled. Do not use a simple static-only host.

RECOMMENDED DEPLOYMENT (Netlify Git deploy):
1. Extract this ZIP and upload the CONTENTS of this folder to a GitHub repository (index.html must be at the repository root).
2. In Netlify, choose Add new site -> Import an existing project and connect that repository.
3. Keep the build settings from netlify.toml. Netlify will install @netlify/blobs and deploy the functions.
4. In Site configuration -> Environment variables, add:
   ADMIN_PASSWORD = a strong, unique admin password
   SESSION_SECRET = a separate long random secret (recommended)
5. Redeploy the site after adding the variables.
6. Open https://YOUR-SITE.netlify.app/admin.html and sign in with ADMIN_PASSWORD.

ALTERNATIVE (Netlify CLI):
1. Install Node.js 20 or newer and Netlify CLI.
2. In this folder run: npm install
3. Link the folder to your Netlify site: npx netlify link
4. Set ADMIN_PASSWORD and SESSION_SECRET in the Netlify site environment variables.
5. Deploy: npx netlify deploy --prod --dir=. --functions=functions

ORDER STORAGE:
Orders are stored using Netlify Blobs. This requires a real Netlify deployment with Functions/Blobs support. A local preview or static-only upload will not save orders.

BEFORE GOING LIVE:
- Test the storefront and submit a clearly marked test order.
- Confirm it appears in /admin.html.
- Delete/cancel the test order as appropriate.
- Do not share the admin password.
