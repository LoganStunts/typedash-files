
"use client";

import dynamic from 'next/dynamic';
import LoadingScreen from '@/components/LoadingScreen';

// Dynamically import the main providers component with SSR turned off.
// This is necessary because some providers (like AuthContext with its Firebase listeners)
// are client-side only and should not be run on the server.
const Providers = dynamic(() => import('@/app/providers').then((mod) => mod.Providers), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return <Providers>{children}</Providers>;
}
