// Business details the ECT Act s43 requires on the site. Fill these in .env before going live:
// they are shown on /legal pages and the enrol page. Anything missing is flagged as "To be added".
export const business = () => ({
  tradingName: 'Kengan Automations',
  legalName: process.env.BIZ_LEGAL_NAME || '',
  regNumber: process.env.BIZ_REG_NUMBER || '',
  address: process.env.BIZ_ADDRESS || '',
  phone: process.env.BIZ_PHONE || '',
  email: process.env.BIZ_EMAIL || '',
  infoOfficer: process.env.BIZ_INFO_OFFICER || '',
  website: 'https://kenganautomation.co.za',
});

export const missingBusinessFields = () =>
  Object.entries(business()).filter(([, v]) => !v).map(([k]) => k);

export const appUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
