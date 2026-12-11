// PayFast once-off payments: checkout form + ITN (Instant Transaction Notification) validation.
// Docs: https://developers.payfast.co.za/docs  (signature, ITN security checks, sandbox)
import crypto from 'node:crypto';
import dns from 'node:dns/promises';

export const pfConfig = () => {
  const sandbox = process.env.PAYFAST_SANDBOX !== 'false';
  return {
    sandbox,
    merchantId: process.env.PAYFAST_MERCHANT_ID || '',
    merchantKey: process.env.PAYFAST_MERCHANT_KEY || '',
    passphrase: process.env.PAYFAST_PASSPHRASE || '',
    host: sandbox ? 'sandbox.payfast.co.za' : 'www.payfast.co.za',
  };
};

export const isPayfastConfigured = () => {
  const c = pfConfig();
  return Boolean(c.merchantId && c.merchantKey);
};

// PHP urlencode() semantics, which PayFast's signature expects: spaces as '+', upper-case hex.
const enc = (v) =>
  encodeURIComponent(String(v).trim())
    .replace(/%20/g, '+')
    .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');

// Checkout: fields must be signed in PayFast's documented order, skipping blanks.
const ORDER = [
  'merchant_id', 'merchant_key', 'return_url', 'cancel_url', 'notify_url',
  'name_first', 'name_last', 'email_address', 'cell_number',
  'm_payment_id', 'amount', 'item_name', 'item_description',
  'custom_int1', 'custom_str1', 'email_confirmation', 'confirmation_address',
];

export function checkoutForm({ ref, amountCents, itemName, itemDescription, user, appUrl, cohortSlug }) {
  const c = pfConfig();
  const [first, ...rest] = String(user.name || '').trim().split(/\s+/);
  const data = {
    merchant_id: c.merchantId,
    merchant_key: c.merchantKey,
    return_url: `${appUrl}/enrol/${cohortSlug}/return?ref=${ref}`,
    cancel_url: `${appUrl}/enrol/${cohortSlug}?cancelled=1`,
    notify_url: `${appUrl}/api/payfast/itn`,
    name_first: first || '',
    name_last: rest.join(' '),
    email_address: user.email,
    m_payment_id: ref,
    amount: (amountCents / 100).toFixed(2),
    item_name: itemName.slice(0, 100),
    item_description: (itemDescription || '').slice(0, 255),
  };
  const pairs = ORDER.filter((k) => data[k] !== undefined && data[k] !== '').map((k) => [k, data[k]]);
  let s = pairs.map(([k, v]) => `${k}=${enc(v)}`).join('&');
  if (c.passphrase) s += `&passphrase=${enc(c.passphrase)}`;
  return { action: `https://${c.host}/eng/process`, fields: [...pairs, ['signature', md5(s)]] };
}

// ITN: rebuild the string from the posted fields in the order received (excluding signature).
export function itnParamString(entries) {
  return entries.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${enc(v)}`).join('&');
}

export function itnSignatureValid(entries) {
  const c = pfConfig();
  const sig = entries.find(([k]) => k === 'signature')?.[1];
  let s = itnParamString(entries);
  if (c.passphrase) s += `&passphrase=${enc(c.passphrase)}`;
  return Boolean(sig) && md5(s) === sig;
}

const PF_HOSTS = ['www.payfast.co.za', 'sandbox.payfast.co.za', 'w1w.payfast.co.za', 'w2w.payfast.co.za'];

export async function itnSourceValid(ip) {
  if (!ip) return false;
  const clean = ip.replace(/^::ffff:/, '');
  const lists = await Promise.all(PF_HOSTS.map((h) => dns.resolve4(h).catch(() => [])));
  return lists.flat().includes(clean);
}

export async function itnServerConfirm(entries) {
  const c = pfConfig();
  const res = await fetch(`https://${c.host}/eng/query/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: itnParamString(entries),
  });
  return (await res.text()).trim() === 'VALID';
}
