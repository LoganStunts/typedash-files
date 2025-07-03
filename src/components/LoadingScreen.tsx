"use client";

import TypeDashLogoIcon from '@/components/icons/TypeDashLogoIcon';

export default function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-primary">
      <div className="relative flex h-28 w-28 items-center justify-center animate-breath">
        <TypeDashLogoIcon className="h-20 w-20" />
      </div>
      <p className="mt-6 text-lg font-semibold tracking-wider text-muted-foreground animate-pulse">
        LOADING...
      </p>
    </div>
  );
}
