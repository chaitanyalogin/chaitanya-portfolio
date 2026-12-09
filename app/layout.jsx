import './globals.css';
import { siteURL, title, description } from '../lib/metadata';

const publicURL = process.env.PORTFOLIO_SITE_URL || siteURL;
export const metadata = {
  metadataBase: new URL(publicURL),
  alternates: { canonical: '/' },
  title,
  description,
  icons: { icon: '/assets/favicon.svg' },
  openGraph: {
    title, description, type: 'website', url: publicURL,
    images: [{ url: '/assets/reporting-social.png', width: 1200, height: 630, alt: 'Chaitanya Kulkarni, Reporting and Data Analytics' }],
  },
  twitter: { card: 'summary_large_image' },
};
export const viewport = { themeColor: '#f7f7fb' };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
