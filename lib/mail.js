// Email: SMTP in production (any South African mailbox host works), or written to ./data/outbox locally.
import fs from 'node:fs';
import path from 'node:path';

export async function sendMail({ to, subject, text }) {
  const from = process.env.MAIL_FROM || 'KenCademy <no-reply@localhost>';
  if (process.env.SMTP_URL) {
    const nodemailer = (await import('nodemailer')).default;
    const t = nodemailer.createTransport(process.env.SMTP_URL);
    await t.sendMail({ from, to, subject, text });
    return;
  }
  const dir = path.join(process.cwd(), 'data', 'outbox');
  fs.mkdirSync(dir, { recursive: true });
  const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${subject.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}.txt`;
  fs.writeFileSync(path.join(dir, name), `From: ${from}\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
  console.log(`[mail] ${subject} -> ${to} (saved to data/outbox/${name})`);
}

export const adminEmail = () => process.env.ADMIN_NOTIFY_EMAIL || '';
