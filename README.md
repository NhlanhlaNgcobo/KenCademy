# KenCademy

Kengan Automations' own cohort course platform: prices in rands, PayFast payments, and fixed start dates. Every member of a cohort starts on the same Monday, and each week opens at 06:00 SAST on its Monday.

Stage 1 (this version) has:
- Sales page
- Accounts and password reset
- PayFast checkout and payment confirmation
- Classroom: weeks that unlock on the cohort calendar, tasks, Friday proof prompts, weekly scorecards, protected workbook downloads, and a video player that loads only when tapped
- Refund requests
- Admin: cohort settings, week editor, file uploads, members, CSV export, refund handling, a payment log, and "create the next cohort from this one"

The community runs in a WhatsApp Community for Cohort 1. Stage 2 (for Cohort 2) adds an in-app community feed, calendar and leaderboard.

## Run it locally

```
npm install
cp .env.example .env          # then set ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed                  # Cohort 1 (1 Feb 2027) + admin account
npm run seed:demo             # optional: a demo cohort already in week 4, member demo@kencademy.local / demo-password-123
npm run build && npm start    # http://localhost:3000
```

Locally the database is PGlite, an embedded Postgres stored in `data/pglite`. Nothing needs installing.

- Stop the server before running `seed`: only one process can open the database at a time.
- The first page load after starting takes a few seconds while the database boots.
- Emails are saved to `data/outbox/` instead of being sent.
- On the payment page, "Simulate a successful payment" lets you test enrolment without PayFast. It only appears when `ALLOW_DEV_PAYMENTS=true` and never in production.

## Going live

1. **Hosting.** Use a South African VPS (any SA host with Node 20+ and Postgres), so the database and files stay in South Africa. Run `npm run build`, then `npm start` behind nginx with HTTPS, using pm2 or systemd. Point `academy.kenganautomation.co.za` at it.
2. **Database.** Set `DATABASE_URL` to the Postgres database. Tables are created automatically on first start. Run `npm run seed` once. Never run `seed:demo` in production.
3. **Files.** Workbooks and uploads live in `storage/`. Back it up together with the database. `storage/` and the database are why a VPS is recommended over Vercel: Vercel has no permanent disk.
4. **PayFast.**
   - Set `PAYFAST_SANDBOX=false` and add your live merchant ID, merchant key and passphrase (PayFast dashboard, Settings, Developer settings).
   - `APP_URL` must be the public https address, because PayFast sends payment confirmations to `APP_URL/api/payfast/itn`.
5. **Email.** Set `SMTP_URL` to any mailbox you control, and `ADMIN_NOTIFY_EMAIL` to where enrolment and refund alerts should go.
6. **Business details (ECT Act s43).** Fill in the `BIZ_*` values. They appear in the footer and on the terms, privacy and refund pages. Until they are filled in, those pages show a "Draft" warning.
7. **Legal review.** The terms, privacy and refund pages are starting drafts. Have an attorney review them, and register the Information Officer with the Information Regulator.
8. **In /admin, for Cohort 1:**
   - Add the WhatsApp community link and the live call link.
   - Add each week's kick-off video (unlisted YouTube works).
   - Replace the Word workbooks with PDFs if you have them.

### Testing the PayFast confirmation before launch

PayFast can't reach localhost, so test payment confirmations through a public tunnel:

1. Run `ngrok http 3000` (ngrok is installed on this machine; it needs your own ngrok account).
2. Set `APP_URL` to the ngrok https address and restart the app.
3. Pay with the sandbox wallet.
4. In /admin, under "Latest payment notifications", the payment should show as valid and "activated", and the member should land in the classroom.

Every notification is checked in four ways before anyone is let in: the signature, that it came from a PayFast server, that the amount matches, and PayFast's own confirmation. Anything that fails is logged and ignored.

## How the dates work

- `starts_on` is the Monday of week 1. Week *n* opens on Monday of week *n* at 06:00 SAST. Week 0 (welcome week) opens when a member pays.
- A week can be set to open at a different time in the week editor. Cohort 1 uses this for weeks 8 and 9, which open on Sunday evening because their Mondays are public holidays (22 and 29 March).
- Enrolment opens and closes at the cohort's dates. The founding price applies until the founding seats are taken or its end date passes, whichever comes first. An unpaid checkout holds its seat for 30 minutes.
- Refunds can be requested within 7 days of paying, or until Sunday 23:59 of week 1, whichever is later. Refund the payment in the PayFast dashboard, then click "Mark refunded" in /admin; that removes access and emails the member.
- To set up Cohort 2, open Cohort 1 in /admin, choose "Create the next cohort from this one", and give it the start date 3 May 2027.

## Where things are

| Path | What |
|---|---|
| `app/page.js` | Sales page |
| `app/learn/` | Member classroom |
| `app/admin/` | Admin pages and actions |
| `app/api/payfast/itn/route.js` | PayFast payment notifications |
| `lib/payfast.js` | Checkout signature and notification checks |
| `lib/schedule.js` | Cohort calendar (all times SAST) |
| `lib/cohort.js` | Seats, pricing, enrolment, refund deadline |
| `scripts/content.js` | The 13 weeks of Cohort 1 content |
| `migrations/` | Database schema |
