# StudAssist

Next.js starter for the StudAssist college document service.

## Run locally
- Node.js 20+
- `npm install`
- `npm run dev`
- Open http://localhost:3000

## Current status
This is a frontend prototype. The form and tracking UI are demonstrational; they do not persist orders or collect payments.

## Next integrations
- Supabase database and private file storage
- Phone OTP
- Razorpay/Cashfree checkout and verified webhooks
- Admin dashboard with secure file upload
- WhatsApp/SMS notifications and signed download links
- Server-side five-active-order capacity enforcement

Never expose payment secrets or Supabase service-role keys in client-side code.
