
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";

export const metadata: Metadata = {
  title: 'TypeDash',
  description: 'Test your typing speed and accuracy.',
  manifest: '/manifest.json', // Added manifest link
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const googleAdsClientId = 'pub-9258873814142104'; // Replace with your actual client ID

  if (!googleAdsClientId) {
    console.warn("NEXT_PUBLIC_GOOGLE_ADS_CLIENT_ID is not set. Google Ads will not be loaded.");
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet" />
        <meta name="theme-color" content="#64B5F6" /> {/* Added theme-color meta tag */}
        {googleAdsClientId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${googleAdsClientId}`}
            crossOrigin="anonymous"></script>
        )}
        {/* You would place your actual app icons here as link rel="icon" or apple-touch-icon if not solely relying on manifest */}
      </head>
      <body className="font-body antialiased">
        <ThemeProvider>{/* Uses default props from ThemeContext.tsx */}
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
