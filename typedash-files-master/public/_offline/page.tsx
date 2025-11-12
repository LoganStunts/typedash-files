
'use client';

import { WifiOff, Home } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import TypeDashLogoIcon from '@/components/icons/TypeDashLogoIcon';

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background text-foreground">
      <Card className="w-full max-w-md text-center shadow-xl">
        <CardHeader>
          <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit">
            <WifiOff className="h-16 w-16 text-primary" />
          </div>
          <CardTitle className="mt-4 text-2xl font-headline">
            You are currently offline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            Please check your internet connection to access all features. Some
            functionality, like online leaderboards and account syncing, is
            disabled.
          </p>
          <div className="flex items-center justify-center text-muted-foreground">
            <TypeDashLogoIcon className="h-8 w-8 mr-2" />
            <span>TypeDash</span>
          </div>
          <Button asChild>
            <Link href="/">
              <Home className="mr-2 h-4 w-4" /> Go to Homepage
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
