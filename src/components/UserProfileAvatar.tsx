
"use client";

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserCircle } from "lucide-react";
import type { User as FirebaseUser } from "firebase/auth"; // Renamed to avoid conflict

interface UserProfileAvatarProps {
  currentUser: FirebaseUser | null;
  isGuest: boolean;
  guestName: string | null;
}

export default function UserProfileAvatar({ currentUser, isGuest, guestName }: UserProfileAvatarProps) {
  if (isGuest) {
    const displayGuestName = guestName || "Guest";
    return (
      <Link href="/profile" className="flex items-center gap-2 text-muted-foreground hover:text-primary" title="Guest Profile">
        <Avatar className="h-8 w-8">
          <AvatarFallback>
            <UserCircle className="h-6 w-6" />
          </AvatarFallback>
        </Avatar>
        <span className="text-sm hidden md:inline">
          {displayGuestName} (Guest)
        </span>
      </Link>
    );
  }
  
  if (!currentUser) {
    return (
      <Link href="/login" className="flex items-center gap-2 text-muted-foreground hover:text-primary" title="Login / Sign Up">
        <Avatar className="h-8 w-8">
          <AvatarFallback>
            <UserCircle className="h-6 w-6" />
          </AvatarFallback>
        </Avatar>
        <span className="text-sm hidden md:inline">Login</span>
      </Link>
    );
  }

  return (
    <Link href="/profile" className="flex items-center gap-2 text-muted-foreground hover:text-primary">
      <Avatar className="h-8 w-8">
        <AvatarImage src={currentUser.photoURL || undefined} alt={currentUser.displayName || currentUser.email || "User"} data-ai-hint="profile avatar" />
        <AvatarFallback>
          {currentUser.displayName ? currentUser.displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-5 w-5" />}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm hidden md:inline">
        {currentUser.displayName || currentUser.email}
      </span>
    </Link>
  );
}
