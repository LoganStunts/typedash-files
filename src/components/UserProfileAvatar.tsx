
"use client";

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const UserAvatar = ({ avatar, name }: { avatar: string | null | undefined, name: string | null }) => {
    const isUrl = avatar && avatar.startsWith('http');
    const fallbackText = name ? name.substring(0, 2).toUpperCase() : null;
    const fallbackIcon = <UserCircle className="h-9 w-9" />;

    return (
        <Avatar className="h-12 w-12">
            {isUrl ? (
                <>
                    <AvatarImage src={avatar} alt={name || "User"} />
                    <AvatarFallback>{fallbackText || fallbackIcon}</AvatarFallback>
                </>
            ) : (
                <AvatarFallback className="bg-transparent text-3xl">
                    {avatar || fallbackIcon}
                </AvatarFallback>
            )}
        </Avatar>
    )
}


export default function UserProfileAvatar({ onOpenLoginDialog, isOnline }: { onOpenLoginDialog: () => void; isOnline: boolean; }) {
  const { currentUser, isGuest, guestName, guestAvatarUrl } = useAuth();

  if (isGuest) {
    const displayGuestName = guestName || "Guest";
    return (
      <Link href="/profile" className="flex items-center gap-3 text-muted-foreground hover:text-primary" title="Guest Profile">
        <UserAvatar avatar={guestAvatarUrl} name={displayGuestName} />
        <span className="text-lg">
          {displayGuestName} (Guest)
        </span>
      </Link>
    );
  }
  
  if (!currentUser) {
    return (
      <button 
        onClick={onOpenLoginDialog} 
        className="flex items-center gap-3 text-muted-foreground hover:text-primary text-left disabled:opacity-70 disabled:pointer-events-none" 
        title="Login / Sign Up"
        disabled={!isOnline}
      >
        <Avatar className="h-12 w-12">
          <AvatarFallback>
            <UserCircle className="h-9 w-9" />
          </AvatarFallback>
        </Avatar>
        <span className="text-lg">Login</span>
      </button>
    );
  }

  return (
    <Link href="/profile" className="flex items-center gap-3 text-muted-foreground hover:text-primary">
      <UserAvatar avatar={currentUser.photoURL} name={currentUser.displayName} />
      <span className="text-lg">
        {currentUser.displayName || "New User"}
      </span>
    </Link>
  );
}
