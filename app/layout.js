import { Bricolage_Grotesque, Figtree } from 'next/font/google';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });
const body = Figtree({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: { default: 'KenCademy by Kengan Automations', template: '%s | KenCademy' },
  description: 'A 12-week cohort for South Africans learning to earn online: websites, AI automations, freelancing, Takealot and Amazon, content and streaming. Everyone starts on the same day.',
};

export const viewport = { themeColor: '#0b1f1c' };

export default function RootLayout({ children }) {
  return (
    <html lang="en-ZA" className={`${display.variable} ${body.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
