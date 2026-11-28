# StudAssist

Student-facing order intake and private order tracking for custom college presentations and academic documents.

## Stack
- Next.js 14 / React 18
- Supabase Postgres, Auth, RLS, and private Storage
- Supabase Edge Function for student download links
- Vercel deployment target

## Local setup
1. Use Node.js 20+.
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Run `npm install`, then `npm run dev`.
5. Open http://localhost:3000.

## Implemented
- Public order creation persisted in Supabase.
- Database-authoritative pricing and ₹100 advance calculation.
- Database-enforced maximum of five active orders.
- Per-phone order intake throttling.
- Random 256-bit student tracking token; only its SHA-256 hash is stored.
- Tracking requires both order reference and private token.
- Admin password login, TOTP MFA enrollment/challenge, active membership check, and server-side AAL2 enforcement.
- Admin order queue, payment-ledger visibility, status notes, private file upload, and 60-second admin download links.
- Student downloads served through a Supabase Edge Function using a private bucket and 60-second signed URLs.
- Payment-gated status transitions: advance verification is required before work starts or is marked ready; full verified payment is required before completion.
- GitHub Actions typecheck/build workflow.

## Not yet production-ready
- Online payments are not activated. Razorpay key ID, key secret, and webhook secret are required before checkout and verified payment webhooks can be enabled.
- Vercel project is connected to the GitHub repository. Confirm the latest production deployment and configure its environment variables before accepting real orders.
- Run and pass a production build and security acceptance tests before taking real orders.
- Configure Supabase Auth leaked-password protection and production redirect URLs.
- Configure a CAPTCHA / edge-level abuse control before opening the public order form widely.

## Security
- Never expose Supabase service-role keys, Razorpay secrets, or webhook secrets in client-side code.
- Public order references are not authorization. Students must also possess their private tracking key.
- Business tables use RLS; admin operations require an active admin membership and an AAL2 session.
- Deliverables are stored in a private bucket. Student download links are short-lived and require order tracking credentials.
- Payment status must only be updated by a verified payment-gateway webhook. Do not mark payments as paid manually.
