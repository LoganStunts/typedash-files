
import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientProviders from '@/components/ui/ClientProviders';

export const metadata: Metadata = {
  title: 'TypeDash',
  description: 'Test your typing speed and accuracy.',
  manifest: '/manifest.json',
  icons: {
    icon: '/TD.svg',
    apple: '/TD.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TypeDash',
  },
};

export const viewport: Viewport = {
  themeColor: '#64B5F6',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleAdsClientId = 'pub-9258873814142104'; 

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet" />
        {googleAdsClientId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${googleAdsClientId}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="font-body antialiased">
        <ClientProviders>
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
