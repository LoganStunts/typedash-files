
"use client";

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function UserProfileAvatar({ onOpenLoginDialog }: { onOpenLoginDialog: () => void; }) {
  const { currentUser, isGuest, guestName, guestAvatarUrl } = useAuth();

  if (isGuest) {
    const displayGuestName = guestName || "Guest";
    return (
      <Link href="/profile" className="flex items-center gap-3 text-muted-foreground hover:text-primary" title="Guest Profile">
        <Avatar className="h-9 w-9">
          <AvatarImage src={guestAvatarUrl || undefined} alt={displayGuestName} data-ai-hint="guest avatar" />
          <AvatarFallback>
            <UserCircle className="h-7 w-7" />
          </AvatarFallback>
        </Avatar>
        <span className="text-base">
          {displayGuestName} (Guest)
        </span>
      </Link>
    );
  }
  
  if (!currentUser) {
    return (
      <button onClick={onOpenLoginDialog} className="flex items-center gap-3 text-muted-foreground hover:text-primary text-left" title="Login / Sign Up">
        <Avatar className="h-9 w-9">
          <AvatarFallback>
            <UserCircle className="h-7 w-7" />
          </AvatarFallback>
        </Avatar>
        <span className="text-base">Login</span>
      </button>
    );
  }

  return (
    <Link href="/profile" className="flex items-center gap-3 text-muted-foreground hover:text-primary">
      <Avatar className="h-9 w-9">
        <AvatarImage src={currentUser.photoURL || undefined} alt={currentUser.displayName || currentUser.email || "User"} data-ai-hint="profile avatar" />
        <AvatarFallback>
          {currentUser.displayName ? currentUser.displayName.substring(0, 2).toUpperCase() : (currentUser.email ? currentUser.email.substring(0,2).toUpperCase() : <UserCircle className="h-6 w-6" />)}
        </AvatarFallback>
      </Avatar>
      <span className="text-base">
        {currentUser.displayName || currentUser.email}
      </span>
    </Link>
  );
}
