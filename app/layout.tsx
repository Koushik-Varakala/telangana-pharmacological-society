import type { Metadata } from 'next';
import './styles.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.telanganapharmacologicalsociety.com'),
  title: {
    default: 'Telangana Pharmacological Society | Pharmacology, Research & Education',
    template: '%s | Telangana Pharmacological Society',
  },
  description: 'The Telangana Pharmacological Society connects people who study, teach and advance pharmacology and therapeutics through research, education and professional collaboration.',
  applicationName: 'Telangana Pharmacological Society',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'Telangana Pharmacological Society',
    title: 'Telangana Pharmacological Society | Pharmacology, Research & Education',
    description: 'A professional community advancing pharmacology, therapeutics, research and medical education across Telangana.',
  },
  twitter: {
    card: 'summary',
    title: 'Telangana Pharmacological Society | Pharmacology, Research & Education',
    description: 'A professional community advancing pharmacology, therapeutics, research and medical education across Telangana.',
  },
  robots: { index: true, follow: true },
  icons: {
    icon: '/icon.png',
    apple: '/apple-icon.png',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
