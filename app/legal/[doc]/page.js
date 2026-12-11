import { notFound } from 'next/navigation';
import { Bar, Text } from '@/components/ui';
import { Footer } from '@/components/footer';
import { currentUser } from '@/lib/auth.js';
import { business, missingBusinessFields } from '@/lib/business.js';

// Starting drafts. Have an attorney review all three before taking payments.
const DOCS = {
  terms: ['Terms of enrolment', (b) => `These terms apply when you create a KenCademy account or enrol in a cohort. KenCademy is run by ${b.legalName || b.tradingName}.

What you get
- Access to the cohort you paid for: weekly lessons, live calls and recordings, workbooks, templates and your scorecards.
- Each week opens on its Monday at 06:00. Live calls are on the day and time shown for your cohort.
- You keep access to the workbooks and your scorecards after the cohort ends, for as long as KenCademy runs.

Payment
- Prices are in South African rand and include any VAT that applies. You pay once, through PayFast.
- A founding price, where offered, applies to the number of seats or the date shown, whichever comes first.

Refunds
- See the refund policy. In short: a full refund if you ask within 7 days of paying, or until the end of week 1, whichever is later.

Your account
- Your account is for you only. Don't share your login or course files. We may close accounts that share paid content, and refund any unused part.

Results
- KenCademy teaches business methods. We don't promise any income, and results vary with your effort, time, budget and area.
- Nothing in KenCademy is financial or investment advice.

Conduct
- Be respectful in calls and the community. We may remove anyone who harasses others, spams, or sells to members without permission.

Contact
- ${b.email || 'Email: to be added'}. ${b.phone || 'Phone: to be added'}. ${b.address || 'Address: to be added'}.`],
  refunds: ['Refund policy', (b) => `You can ask for a full refund, with no conditions, within 7 days of paying, or until 23:59 on the Sunday of week 1 of your cohort, whichever is later.

How to ask
- Log in, go to Account, and choose "Request a full refund". Or email ${b.email || 'us (address to be added)'} with your reference number.

What happens next
- We confirm by email and pay the full amount back to the card or account you paid with, within 30 days at the latest (Electronic Communications and Transactions Act, section 44).
- Your access ends when the refund is paid.

After the refund period
- If something has gone wrong on our side, such as a cancelled call that wasn't rescheduled, email us and we will put it right.`],
  privacy: ['Privacy policy', (b) => `This explains what personal information KenCademy collects and why, under the Protection of Personal Information Act (POPIA).

Who is responsible
- ${b.legalName || b.tradingName}. Information Officer: ${b.infoOfficer || 'to be added'}. Contact: ${b.email || 'to be added'}.

What we collect and why
- Name, email and password (stored as a secure hash): to run your account.
- WhatsApp number, if you give it: to add you to your cohort's community.
- Payment records from PayFast (reference, amount, date; never your card number): to confirm your seat and process refunds.
- Your task progress and scorecards: so you and the Kengan team can track your progress. We never share them outside KenCademy, and we only publish a member's results with their written, dated consent.

Marketing
- We only send marketing emails if you ticked the box. Every email explains how to unsubscribe, and you can untick it in Account at any time.

Where it is kept
- On servers chosen for KenCademy. We will tell you here if any of your information is stored outside South Africa, and on what basis.

Your rights
- You can ask to see, correct or delete your information by emailing ${b.email || 'us (address to be added)'}. You can complain to the Information Regulator (inforegulator.org.za).`],
};

export async function generateMetadata({ params }) {
  const { doc } = await params;
  return { title: DOCS[doc]?.[0] ?? 'Not found' };
}

export default async function Legal({ params }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  const user = await currentUser();
  const missing = missingBusinessFields();
  return (
    <>
      <Bar user={user} />
      <main id="main" className="wrap section">
        <div className="card read" style={{ margin: '0 auto' }}>
          <h1 style={{ fontSize: '2rem' }}>{d[0]}</h1>
          {missing.length > 0 && <p className="warn">Draft: business details still to be added ({missing.join(', ')}). Have an attorney review this page before taking payments.</p>}
          <Text>{d[1](business())}</Text>
        </div>
      </main>
      <Footer />
    </>
  );
}
