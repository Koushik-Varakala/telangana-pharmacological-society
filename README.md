# Telangana Pharmacological Society website

Next.js App Router website and protected administration area for the Telangana Pharmacological Society.

## Local development

```sh
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Public pages work without credentials. Live records, uploads and administration require a Society-owned Supabase project.

## Society information currently used on the site

- The Society name and emblem are used across public pages.
- Society contact details: `telanganapharmasociety@gmail.com` and `+91 75694 34904`.
- Membership categories: Student, Academia and Industry. The one-time life-membership fee is ₹2,000 for each category. Eligibility is MD Pharmacology graduates and current MD Pharmacology postgraduate students.
- The registration certificate supplied for the project identifies registration number 267 of 2026 under the Telangana Societies Registration Act, 2001. The certificate address is not published as a public contact address.
- No social-media profiles have been provided, so none are linked as Society accounts.

## Supabase setup

1. Create a Supabase project owned by the Society.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. The app also accepts the older anon-key variable for compatibility.
3. Apply every SQL migration in `supabase/migrations/` in timestamp order. The migrations create the database schema, access policies, storage setup, membership workflow, gallery controls and event-registration features.
4. Create an administrator in Supabase Auth, then insert that user's UUID into `public.admin_profiles` with role `admin` using a trusted database session.
5. Keep the service-role key on the server only. Production forms are disabled by default. Enable public forms only after the Society has reviewed the data practices and the production Supabase access rules.

Admins can manage and publish Society announcements, committee profiles, events, gallery albums, publications and resources; review membership and event registrations; manage contact messages; and export registration records. Only published records are shown publicly. Committee profiles require an explicit confirmation in the admin form before publication.

## Payments and email

Payment and email features require provider accounts controlled by the Society. Resend can deliver messages after a verified sender and Society-controlled recipient are configured. Razorpay event and membership checkout use server-created orders, signature verification and a signed webhook at `/api/payments/razorpay/webhook`. Checkout accepts INR. Use Razorpay test credentials during verification and do not enable live payment until the Society has approved the account and completed a real end-to-end review.

Set `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_TO` only in the server environment. Never put secret values in browser code, the repository or chat. Payments and email must not be described as successful unless the provider confirms them.

## Production switches

`.env.example` documents production variables. Keep these switches false until the Society has approved and verified the corresponding live arrangements:

- `PUBLIC_FORMS_ENABLED`
- `MEMBERSHIP_PRIVACY_APPROVED`
- `MEMBERSHIP_OPERATIONS_APPROVED`

Membership submissions require all three switches to be enabled in production. Contact and event forms require `PUBLIC_FORMS_ENABLED=true`. The website does not enable live provider activity by itself; provider credentials and webhook setup are also required.

## Checks

```sh
npm run lint
npm run typecheck
npm run build
```
