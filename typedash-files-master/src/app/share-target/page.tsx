
"use client";

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export const SHARED_TEXT_SESSION_KEY = 'typedash-shared-text';

export default function ShareTargetPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const text = searchParams.get('text');
    const title = searchParams.get('title');
    const url = searchParams.get('url');

    // Prefer text, but combine title and url as a fallback.
    const contentToShare = text || (title && url ? `${title}\n${url}` : null);
    
    if (contentToShare) {
      try {
        // Use sessionStorage to pass the text to the main page
        sessionStorage.setItem(SHARED_TEXT_SESSION_KEY, contentToShare);
      } catch (e) {
        console.error("Could not save shared text to sessionStorage", e);
      }
    }
    
    // Redirect to the main page, which will pick up the shared text
    router.replace('/');

  }, [router, searchParams]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Loader2 className="mr-2 h-8 w-8 animate-spin text-primary" />
      <p className="mt-2 text-muted-foreground">Preparing your text...</p>
    </main>
  );
}
