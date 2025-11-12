
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

// This page is no longer directly used for UI as signup is handled by a dialog.
// It can redirect to the main page where the dialog can be triggered.
export default function SignupPageRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/"); // Redirect to home, home page will handle auth dialogs
  }, [router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Loader2 className="mr-2 h-8 w-8 animate-spin text-primary" />
      <p className="mt-2 text-muted-foreground">Redirecting to sign up...</p>
    </main>
  );
}

