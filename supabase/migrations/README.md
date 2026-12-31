# Defuzz database

Apply all SQL files in filename order to a fresh Supabase project. The local database test runs them against PGlite with a minimal auth schema. Never repeat the initial migrations on an existing schema.

Browser storage is the default. To enable cloud storage, configure anonymous sign-ins, manual identity linking and Google in Supabase Auth. Allow the exact redirect https://defuzz-blue.vercel.app/app/ and http://localhost:3000/app/ for local testing. Use the callback shown in the Google provider panel for Google OAuth. Keep the client secret in the provider panel.

Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (publishable key) in ignored .env.local before building. Static deployments embed both public values during the build. Never use privileged credentials. Test with synthetic content in separate browser profiles before releasing cloud mode.

Verify Q12 and Q17 in docs/QA.md. Check a guest save, a reload, a competing edit, denial from the second profile, Google linking without a change of user ID, sign out, sign in and confirmed deletion. Local copies remain accessible in the browser profile after sign out.
For a CP06 database migrated through 20261231155112, apply only 20261231180000_client_signoff.sql once. Verify hosted Q19 before deploying CP07.

Defuzz production already received 20261231180000_client_signoff.sql manually. Hosted Q19 passed on 1 Jan 2027. The migration ledger still ends at 20261231155112. Compare the deployed schema and reconcile migration history before automated pushes. Do not replay CP07 on production.
