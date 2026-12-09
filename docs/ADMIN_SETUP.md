# Questborne Academy admin setup

The admin dashboard is protected on the server. A signed-in account is not an administrator unless its email is explicitly allowlisted.

## Required Vercel environment variables

Add these to the Questborne Vercel project for **Production** (and Preview if you want to test there):

- `FIREBASE_SERVICE_ACCOUNT_JSON`: the complete Firebase service-account JSON for the `questborne-fff9a` project. Create/download it from Firebase Console → Project settings → Service accounts → Generate new private key. Paste the complete JSON as the value. Treat it as a secret; never commit it or paste it into chat.
- `QUESTBORNE_ADMIN_EMAILS`: comma-separated exact email addresses permitted to access the admin dashboard, for example `admin@example.com`. Use the email attached to the administrator's Firebase Authentication account.

Save the variables and redeploy the project. The server verifies the Firebase ID token and checks the email allowlist on every admin request. Do not rely on hiding the menu item as a security control.

## What the dashboard counts

The public landing-page number and admin registered-student total count documents in Firestore's `users` collection. A profile is written when an account first syncs with the Academy. Accounts that have never created/synced a profile are not included yet.

The directory shows the latest 100 synced profiles. The activity, course and exam summary cards are calculated from those latest 100 profiles; the all-time registered-student total uses Firestore's server-side count aggregation.

## Data protection

The service-account key is used only by server-side Vercel functions. The public endpoint returns only the aggregate registration count. Student emails and learning summaries are returned only after successful administrator verification.
