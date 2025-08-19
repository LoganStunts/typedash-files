
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { addFriendByToken } from "@/services/friendService";
import { Loader2, UserPlus, AlertTriangle, Home, UserCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import LoginDialog from "@/components/LoginDialog";
import SignupDialog from "@/components/SignupDialog";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import TypeDashLogoIcon from "@/components/icons/TypeDashLogoIcon";

type Status = "loading" | "requires_auth" | "adding" | "success" | "error" | "self" | "already_friends";

interface FriendProfile {
    id: string;
    displayName: string;
    photoURL: string | null;
}

const FRIEND_TOKEN_SESSION_KEY = "typedash-friend-token";

export default function AddFriendPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentUser, loading: authLoading, isGuest } = useAuth();
  
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [friendProfile, setFriendProfile] = useState<FriendProfile | null>(null);

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);

  const token = searchParams.get("token");

  const processFriendRequest = useCallback(async () => {
    if (!token) {
        try {
            // If no token in URL, check sessionStorage (for after login redirect)
            const storedToken = sessionStorage.getItem(FRIEND_TOKEN_SESSION_KEY);
            if (storedToken) {
                sessionStorage.removeItem(FRIEND_TOKEN_SESSION_KEY);
                router.replace(`/add-friend?token=${storedToken}`);
                return;
            }
        } catch (e) {
            console.warn("Could not access sessionStorage", e);
        }
        setError("No friend token provided. The link may be invalid.");
        setStatus("error");
        return;
    }
    if (!currentUser) {
        try {
            sessionStorage.setItem(FRIEND_TOKEN_SESSION_KEY, token);
        } catch (e) {
            console.warn("Could not save friend token to sessionStorage", e);
        }
        setStatus("requires_auth");
        return;
    }
     if (isGuest) {
        setError("Guests cannot add friends. Please sign up or log in to connect with others.");
        setStatus("error");
        return;
    }

    setStatus("adding");
    try {
        const result = await addFriendByToken(token, currentUser);

        if (result.success) {
            setStatus("success");
            setFriendProfile(result.friendProfile || null);
            setTimeout(() => {
                router.replace('/profile');
            }, 3000);
        } else {
            setError(result.error || "An unknown error occurred.");
            setStatus(result.status || "error");
        }
    } catch (e: any) {
        setError(e.message || "Failed to process friend request.");
        setStatus("error");
    }
  }, [token, currentUser, router, isGuest]);


  useEffect(() => {
    if (!authLoading) {
      processFriendRequest();
    }
  }, [authLoading, processFriendRequest]);

  const renderContent = () => {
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
       case "adding":
        return (
            <>
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Adding friend to your list...</p>
            </>
        );
      case "success":
        const isUrl = friendProfile?.photoURL && friendProfile.photoURL.startsWith('http');
        return (
            <>
                 <Avatar className="h-24 w-24 mb-4 ring-4 ring-green-500 ring-offset-2 ring-offset-background">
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
                <CardTitle className="text-green-600 dark:text-green-400">Friend Added!</CardTitle>
                <CardDescription>
                    You are now friends with <strong>{friendProfile?.displayName || 'your new friend'}</strong>. Redirecting you to your profile...
                </CardDescription>
            </>
        );
      case "self":
      case "already_friends":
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
        onOpenChange={(isOpen) => {
            setIsLoginDialogOpen(isOpen);
            if (!isOpen) {
               // On close, check for the token and redirect if it exists
                try {
                    const storedToken = sessionStorage.getItem(FRIEND_TOKEN_SESSION_KEY);
                    if (storedToken && currentUser) {
                        router.replace(`/add-friend?token=${storedToken}`);
                    }
                } catch (e) { console.warn(e); }
            }
        }}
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
        onOpenChange={(isOpen) => {
            setIsSignupDialogOpen(isOpen);
             if (!isOpen) {
                // On close, check for the token and redirect if it exists
                try {
                    const storedToken = sessionStorage.getItem(FRIEND_TOKEN_SESSION_KEY);
                    if (storedToken && currentUser) {
                        router.replace(`/add-friend?token=${storedToken}`);
                    }
                } catch (e) { console.warn(e); }
            }
        }}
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
