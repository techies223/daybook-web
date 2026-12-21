# Daybook Web

A static demonstration of a daily task manager, workflow checklists and inventory-report formatter. All sample names and quantities are fictional. Public demo changes are temporary and never reach a database.

## Run locally
Use Node.js and run `npm install`, `npm run build`, and `npm run serve`. Open http://localhost:8000. Run `npm test` for mock sync tests.

## Optional authentication and synchronization
The public demo can be explored without signing in. The account-only workspace is disabled until its backend has been configured and verified. It uses Supabase Auth and a single versioned workspace row with restrictive row-level security (RLS). Use the SQL in `supabase/schema.sql` only after provisioning the intended user and replacing the deny-by-default UUID. Disable public sign-ups and use only the public publishable key in the static configuration. Never commit passwords, service-role keys, or actual work data.

The demo is educational; do not send or rely on sample reports for real operations.
