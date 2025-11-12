
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { addFriendById } from "@/services/friendService";
import { Loader2, UserPlus, AlertTriangle, Home, UserCircle, Send, UserCheck, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import LoginDialog from "@/components/LoginDialog";
import SignupDialog from "@/components/SignupDialog";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import TypeDashLogoIcon from "@/components/icons/TypeDashLogoIcon";

type Status = "loading" | "requires_auth" | "sending" | "success" | "error" | "self" | "already_friends" | "request_sent" | "blocked";

interface FriendProfile {
    id: string;
    displayName: string;
    photoURL: string | null;
}

const FRIEND_UID_SESSION_KEY = "typedash-friend-uid";

export default function AddFriendPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, loading: authLoading, isGuest } = useAuth();
  
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [friendProfile, setFriendProfile] = useState<FriendProfile | null>(null);

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);

  const uidFromUrl = searchParams.get("uid");

  // Note: No useCallback here because this function depends on `isGuest` which changes.
  // The useEffect that calls it is correctly configured to re-run when `isGuest` changes.
  const processFriendRequest = async (user: any, uidToProcess: string) => {
    if (isGuest) {
      setError("Guests cannot add friends. Please sign up or log in to connect with others.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const result = await addFriendById(uidToProcess, user);
      setFriendProfile(result.friendProfile || null);
      setStatus(result.status);
      if (result.error) {
        setError(result.error);
      }
    } catch (e: any) {
      setError(e.message || "Failed to process friend request.");
      setStatus("error");
    }
  };


  useEffect(() => {
    if (authLoading) {
      return;
    }

    // This logic runs when the page loads.
    // We check for a UID from the URL first.
    let uidToProcess: string | null = uidFromUrl;

    // If the user is logged in, we can proceed.
    if (currentUser && !isGuest) {
      // If there's no UID in the URL, check session storage (e.g., after login redirect)
      if (!uidToProcess) {
        try {
          const storedUid = sessionStorage.getItem(FRIEND_UID_SESSION_KEY);
          if (storedUid) {
            uidToProcess = storedUid;
            sessionStorage.removeItem(FRIEND_UID_SESSION_KEY); // Clean up after use
          }
        } catch (e) {
          console.warn("Could not access sessionStorage", e);
        }
      }

      // If we have a UID from either source, process it.
      if (uidToProcess) {
        processFriendRequest(currentUser, uidToProcess);
      } else {
        // Logged in but no UID anywhere, this is an invalid state.
        setError("No friend ID provided. The link may be invalid.");
        setStatus("error");
      }

    } else { // Not logged in, or is a guest.
      if (uidFromUrl) {
        try {
          // Store the UID for after they log in or sign up.
          sessionStorage.setItem(FRIEND_UID_SESSION_KEY, uidFromUrl);
        } catch (e) {
          console.warn("Could not save friend UID to sessionStorage", e);
        }
        
        // If they are a guest, show error. Otherwise, require auth.
        if (isGuest) {
            setError("Guests cannot add friends. Please sign up or log in to connect with others.");
            setStatus("error");
        } else {
            setStatus("requires_auth");
        }
      } else {
        // No user, no UID, invalid state.
        setError("No friend ID provided. The link may be invalid.");
        setStatus("error");
      }
    }
  }, [authLoading, currentUser, uidFromUrl, isGuest]);

  const renderContent = () => {
    const FriendAvatar = () => {
       const isUrl = friendProfile?.photoURL && friendProfile.photoURL.startsWith('http');
       return (
            <Avatar className="h-24 w-24 mb-4 ring-4 ring-primary ring-offset-2 ring-offset-background">
                {isUrl ? (
                    <>
                        <AvatarImage src={friendProfile?.photoURL!} alt={friendProfile?.displayName || "Friend"} />
                        <AvatarFallback className="text-4xl">{friendProfile?.displayName?.substring(0, 2).toUpperCase()}</AvatarFallback>
                    </>
                ) : (
                    <AvatarFallback className="bg-transparent text-6xl">
                        {friendProfile?.photoURL || <UserCircle className="h-20 w-20" />}
                    </AvatarFallback>
                )}
            </Avatar>
       );
    };

    switch (status) {
      case "loading":
        return (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Verifying friend link...</p>
          </>
        );
      case "requires_auth":
        return (
          <>
            <div className="flex items-center gap-3 mb-2 text-primary">
                <TypeDashLogoIcon className="h-10 w-10" />
                <span className="text-2xl font-bold font-headline">TypeDash</span>
            </div>
            <CardTitle className="mt-4 flex items-center gap-2">
                <UserPlus className="h-6 w-6" />
                Log in to Add a Friend
            </CardTitle>
            <CardDescription className="max-w-sm">
                To connect with friends on TypeDash, you need to be logged in. Please log in to your account or create a new one to continue.
            </CardDescription>
            <div className="flex gap-4 mt-6">
                <Button onClick={() => setIsLoginDialogOpen(true)}>Login</Button>
                <Button variant="outline" onClick={() => setIsSignupDialogOpen(true)}>Sign Up</Button>
            </div>
          </>
        );
       case "sending":
        return (
            <>
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Sending friend request...</p>
            </>
        );
      case "success":
        return (
            <>
                <FriendAvatar />
                <CardTitle className="text-green-600 dark:text-green-400 flex items-center gap-2">
                    <Send className="h-6 w-6"/>
                    Friend Request Sent!
                </CardTitle>
                <CardDescription>
                    Your friend request to <strong>{friendProfile?.displayName || 'your new friend'}</strong> has been sent. You will be notified when they accept.
                </CardDescription>
                 <Button asChild variant="outline" className="mt-6">
                    <Link href="/">
                        <Home className="mr-2 h-4 w-4" /> Go to Homepage
                    </Link>
                </Button>
            </>
        );
      case "already_friends":
        return (
           <>
                <FriendAvatar />
                <CardTitle className="text-primary flex items-center gap-2">
                    <UserCheck className="h-6 w-6"/>
                    Already Friends
                </CardTitle>
                <CardDescription>
                    You are already friends with <strong>{friendProfile?.displayName || 'this user'}</strong>.
                </CardDescription>
                 <Button asChild variant="outline" className="mt-6">
                    <Link href="/">
                        <Home className="mr-2 h-4 w-4" /> Go to Homepage
                    </Link>
                </Button>
            </>
        );
      case "request_sent":
         return (
           <>
                <FriendAvatar />
                <CardTitle className="text-primary flex items-center gap-2">
                    <CheckCircle className="h-6 w-6"/>
                    Request Already Sent
                </CardTitle>
                <CardDescription>
                    You have already sent a friend request to <strong>{friendProfile?.displayName || 'this user'}</strong>. They will appear in your friends list when they accept.
                </CardDescription>
                 <Button asChild variant="outline" className="mt-6">
                    <Link href="/">
                        <Home className="mr-2 h-4 w-4" /> Go to Homepage
                    </Link>
                </Button>
            </>
        );
      case "self":
      case "blocked":
      case "error":
        return (
            <>
                <AlertTriangle className="h-12 w-12 text-destructive" />
                <CardTitle className="mt-4">Something went wrong</CardTitle>
                <CardDescription className="text-destructive max-w-sm">
                    {error || "An unknown error occurred. Please try the link again."}
                </CardDescription>
                 <Button asChild variant="outline" className="mt-6">
                    <Link href="/">
                        <Home className="mr-2 h-4 w-4" /> Go to Homepage
                    </Link>
                </Button>
            </>
        );
    }
  };


  return (
    <>
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
            <CardHeader />
            <CardContent className="flex flex-col items-center text-center space-y-4 p-8">
                {renderContent()}
            </CardContent>
        </Card>
      </main>

      <LoginDialog
        isOpen={isLoginDialogOpen}
        onOpenChange={setIsLoginDialogOpen}
        onSwitchToSignup={() => { setIsLoginDialogOpen(false); setIsSignupDialogOpen(true); }}
        onGuestContinue={() => {
             setStatus("error");
             setError("Guests cannot add friends. Please sign up or log in.");
             setIsLoginDialogOpen(false);
        }}
        isOnline={true}
      />
      <SignupDialog
        isOpen={isSignupDialogOpen}
        onOpenChange={setIsSignupDialogOpen}
        onSwitchToLogin={() => { setIsSignupDialogOpen(false); setIsLoginDialogOpen(true); }}
        onGuestContinue={() => {
             setStatus("error");
             setError("Guests cannot add friends. Please sign up or log in.");
             setIsSignupDialogOpen(false);
        }}
        isOnline={true}
      />
    </>
  );
}
