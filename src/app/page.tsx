
"use client";

import { useState, useEffect, ChangeEvent, KeyboardEvent, useCallback } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button, buttonVariants } from "@/components/ui/button";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle, Settings, Keyboard, Bluetooth, User, Globe, Bell, BellOff, Lightbulb, Loader2, Trash2, Users, Zap } from "lucide-react";
import ScoreboardDialog from "@/components/ScoreboardDialog";
import LoginDialog from "@/components/LoginDialog";
import SignupDialog from "@/components/SignupDialog";
import { useTheme } from "@/context/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import UserProfileAvatar from "@/components/UserProfileAvatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import LoadingScreen from "@/components/LoadingScreen";
import { SHARED_TEXT_SESSION_KEY } from "@/app/share-target/page";
import Link from "next/link";
import { validateGuestName } from "@/ai/flows/validate-guest-name-flow";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import FriendActivityDialog from "@/components/FriendActivityDialog";
import type { Challenge, NewScoreData } from "@/types";
import CompleteProfileDialog from "@/components/CompleteProfileDialog";
import SubscriptionDialog from "@/components/SubscriptionDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TYPING_TIPS = [
  "Focus on accuracy, not speed. Speed will naturally increase as your accuracy improves.",
  "Maintain a good posture. Sit up straight, keep your feet flat, and don't slouch.",
  "Use all your fingers, not just your index fingers. Proper hand positioning is key.",
  "Avoid looking at the keyboard. This will train your muscle memory.",
  "Practice consistently, even if it's just for 5-10 minutes a day.",
  "Take short breaks during long practice sessions to avoid fatigue.",
  "Use online typing tutors and games to make practice more fun.",
  "Press keys with a light touch to type faster and with less effort."
];

export default function Home() {
  const { currentUser, logout, loading, isFirebaseConfigured, isGuest, signInAsGuest, guestName, deleteCurrentUser, needsInitialSetup } = useAuth();
  const { theme, setTheme, effectiveTheme } = useTheme();
  const router = useRouter();

  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [isFriendFeedOpen, setIsFriendFeedOpen] = useState(false);
  
  const [showWelcomeDialog, setShowWelcomeDialog] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState("");
  const [guestNameError, setGuestNameError] = useState<string | null>(null);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [isGuestFriendInfoDialogOpen, setIsGuestFriendInfoDialogOpen] = useState(false);

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);
  const [isSubscriptionDialogOpen, setIsSubscriptionDialogOpen] = useState(false);
  const [isInitialCheckComplete, setIsInitialCheckComplete] = useState(false);
  const [typingTestRefreshTrigger, setTypingTestRefreshTrigger] = useState(0);

  const [isCompleteProfileOpen, setIsCompleteProfileOpen] = useState(false);

  const [challenge, setChallenge] = useState<Challenge | null>(null);

  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | null>(null);
  const [dailyTip, setDailyTip] = useState<string>("");

  const [isDeleteAccountDialogOpen, setIsDeleteAccountDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  const [latestTestResult, setLatestTestResult] = useState<any>(null);

  const vapidKeyExists = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY.trim() !== "";
  const isSubscribed = currentUser?.subscription?.status === 'active';

  const refreshTypingTest = useCallback(() => {
    setTypingTestRefreshTrigger(prev => prev + 1);
  }, []);

  const handleStartPractice = (text: string, difficulty: Challenge['difficulty']) => {
    setChallenge({ text, difficulty });
    setIsScoreboardOpen(false); 
    setIsFriendFeedOpen(false);
  };

  useEffect(() => {
    // Handle online/offline status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    // Set initial state
    if(typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine);
    }

    setDailyTip(TYPING_TIPS[Math.floor(Math.random() * TYPING_TIPS.length)]);
    // Check initial notification permission status on client-side
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
    
    // Check for shared text when the component mounts
    try {
      const sharedText = sessionStorage.getItem(SHARED_TEXT_SESSION_KEY);
      if (sharedText) {
        sessionStorage.removeItem(SHARED_TEXT_SESSION_KEY); // Clear it after use
        handleStartPractice(sharedText, 'intermediate'); // Default to intermediate for shared text
      }
    } catch (e) {
      console.error("Could not read shared text from sessionStorage", e);
    }

     return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (loading) {
      return; // Wait until auth state is confirmed
    }

    // New logic to handle mandatory profile completion for new users
    if (needsInitialSetup) {
        setIsCompleteProfileOpen(true);
        setShowWelcomeDialog(false);
        setIsInitialCheckComplete(true);
        return;
    } else {
        setIsCompleteProfileOpen(false);
    }
  
    // If a user is logged in (not a guest), we're done.
    if (currentUser || isGuest) {
        if(currentUser) {
          refreshTypingTest();
        }
        setShowWelcomeDialog(false);
    } else {
        // For new, non-guest users, show the welcome dialog.
        setShowWelcomeDialog(true);
    }

    // Mark the initial check as complete to hide the loading screen
    setIsInitialCheckComplete(true);

  }, [currentUser, loading, isGuest, refreshTypingTest, needsInitialSetup]);


  const handleWelcomeDialogSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    await handleWelcomeDialogAction("guest");
  };

  const handleWelcomeDialogAction = async (action: "guest" | "login") => {
    if (action === "guest") {
      setIsGuestLoading(true);
      setGuestNameError(null);
      try {
        const nameToCheck = guestNameInput.trim() || "Guest";
        // Use the new, guest-specific validation flow
        const validationResult = await validateGuestName({ name: nameToCheck });

        if (!validationResult.isValid) {
          setGuestNameError(validationResult.reason || "This name is not appropriate. Please choose another.");
          setIsGuestLoading(false);
          return;
        }

        signInAsGuest(nameToCheck); 
        setShowWelcomeDialog(false);
      } catch (error) {
        console.error("Error validating guest name:", error);
        setGuestNameError("Could not verify name. Please try again.");
      } finally {
        setIsGuestLoading(false);
      }
    } else if (action === "login") {
      setShowWelcomeDialog(false);
      setIsLoginDialogOpen(true);
    }
  };
  
  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const handleDeleteAccount = async () => {
    if (isGuest || !isFirebaseConfigured || !currentUser) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteCurrentUser();
      console.log("Account deleted successfully.");
      setIsDeleteAccountDialogOpen(false);
      router.push('/');
    } catch (error: any) {
      let errorMessage = "Failed to delete account. Please try again later.";
      if (error.code === 'auth/requires-recent-login') {
        errorMessage = "For security, you must have logged in recently to delete your account. Please sign out and sign back in, then try again.";
      }
      console.error("Account deletion error:", error);
      setDeleteError(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubscribe = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert("Push notifications are not supported in this browser.");
      return;
    }

    if (!vapidKeyExists) {
        // This case should be prevented by the disabled button, but it's good practice to have a safeguard.
        alert("Push notifications are not configured for this application.");
        return;
    }
    
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === 'granted') {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
        });

        console.log('Push Subscription:', JSON.stringify(subscription));
        // In a real app, you would send this subscription object to your server.
        // await fetch('/api/save-subscription', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(subscription),
        // });

        console.log("Subscribed!");
      } else {
        console.log("Permission for notifications was not granted.");
      }
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      alert('An error occurred while trying to subscribe to notifications.');
    }
  };

  if (!isInitialCheckComplete) {
    return <LoadingScreen />;
  }

  const NotificationMenuItem = () => {
    const item = (
      <DropdownMenuItem
        onClick={handleSubscribe}
        disabled={!vapidKeyExists || notificationPermission === 'denied' || !isOnline}
        className={notificationPermission === 'granted' ? 'font-semibold text-green-600 dark:text-green-400' : ''}
      >
        {notificationPermission === 'granted' ? (
          <Bell className="mr-2 h-4 w-4" />
        ) : (
          <BellOff className="mr-2 h-4 w-4" />
        )}
        {notificationPermission === 'granted' && 'Notifications Enabled'}
        {notificationPermission === 'denied' && 'Notifications Blocked'}
        {notificationPermission !== 'granted' && notificationPermission !== 'denied' && 'Enable Notifications'}
      </DropdownMenuItem>
    );

    if (!vapidKeyExists) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="relative">{item}</div>
          </TooltipTrigger>
          <TooltipContent side="right" align="start">
            <p>Push notifications are not configured by the site owner.</p>
          </TooltipContent>
        </Tooltip>
      );
    }
    
    return item;
  };

  return (
    <>
    <Dialog open={showWelcomeDialog} onOpenChange={(open) => { if (!open) { handleWelcomeDialogAction("guest") } }}>
      <DialogContent 
        showCloseButton={false} 
        onEscapeKeyDown={(e) => e.preventDefault()} 
        onPointerDownOutside={(e) => e.preventDefault()}
        className="max-w-md"
      >
        <form onSubmit={handleWelcomeDialogSubmit}>
          <DialogHeader>
              <DialogTitle className="text-center text-2xl text-primary font-headline">Welcome to TypeDash!</DialogTitle>
              <DialogDescription className="text-center text-sm">
                  Let's get started!
              </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center text-center space-y-2 pt-2 text-foreground/90">
              <div className="flex items-center space-x-3 text-primary dark:text-foreground/90">
                  <Keyboard className="h-7 w-7" />
                  <Bluetooth className="h-7 w-7" />
              </div>
              <p className="text-sm px-4">
                  TypeDash is great for boosting your speed, especially with a <strong>Bluetooth keyboard</strong>.
              </p>
          </div>
          <div className="space-y-4 pt-4">
              <div>
                  <Label htmlFor="guestName" className="text-sm font-medium">Continue as Guest</Label>
                  <Input
                    id="guestName"
                    placeholder="Enter a name (optional)"
                    value={guestNameInput}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      setGuestNameInput(e.target.value);
                      if (guestNameError) setGuestNameError(null);
                    }}
                    className="mt-1"
                    disabled={!isOnline}
                  />
                   {!isOnline && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Name validation is disabled while offline.
                    </p>
                  )}
                  {guestNameError && <p className="text-sm text-destructive mt-1">{guestNameError}</p>}
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isGuestLoading || !isOnline}>
                  {isGuestLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <User className="mr-2 h-4 w-4" />}
                   Continue as {guestNameInput.trim() || "Guest"}
              </Button>
          </div>
        </form>
          <div className="my-2 relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                    <span className="bg-background px-2 text-muted-foreground">OR</span>
                </div>
            </div>
            <Button onClick={() => handleWelcomeDialogAction("login")} variant="outline" className="w-full" disabled={isGuestLoading || !isOnline}>
                Sign In / Sign Up
            </Button>
            {!isOnline && (
              <p className="text-xs text-muted-foreground text-center mt-2">
                Sign in/up is disabled while offline.
              </p>
            )}
      </DialogContent>
    </Dialog>

    <CompleteProfileDialog isOpen={isCompleteProfileOpen} isOnline={isOnline} />

    <LoginDialog
        isOpen={isLoginDialogOpen}
        onOpenChange={setIsLoginDialogOpen}
        onSwitchToSignup={() => { setIsLoginDialogOpen(false); setIsSignupDialogOpen(true); }}
        onGuestContinue={() => {
            setIsLoginDialogOpen(false);
            signInAsGuest(guestNameInput || "Guest"); 
        }}
        isOnline={isOnline}
    />
    <SignupDialog
        isOpen={isSignupDialogOpen}
        onOpenChange={setIsSignupDialogOpen}
        onSwitchToLogin={() => { setIsSignupDialogOpen(false); setIsLoginDialogOpen(true); }}
        onGuestContinue={() => {
            setIsSignupDialogOpen(false);
            signInAsGuest(guestNameInput || "Guest");
        }}
        isOnline={isOnline}
    />
    <SubscriptionDialog isOpen={isSubscriptionDialogOpen} onOpenChange={setIsSubscriptionDialogOpen} />
    <AlertDialog open={isDeleteAccountDialogOpen} onOpenChange={setIsDeleteAccountDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteError ? (
                <div className="text-destructive font-medium">{deleteError}</div>
              ) : (
                "This action cannot be undone. This will permanently delete your account and remove all of your data, including leaderboard scores, from our servers."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} onClick={() => setDeleteError(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting || !!deleteError}
              onClick={handleDeleteAccount}
              className={buttonVariants({ variant: "destructive" })}
            >
              {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Yes, delete my account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    
    <AlertDialog open={isGuestFriendInfoDialogOpen} onOpenChange={setIsGuestFriendInfoDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Friends Feature</AlertDialogTitle>
                <AlertDialogDescription>
                To add friends, view their activity, and share your profile, you need a TypeDash account. Sign up to save your scores online and connect with the community!
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => { setIsGuestFriendInfoDialogOpen(false); setIsLoginDialogOpen(true); }} className={buttonVariants({ size: 'sm' })}>
                Log In
                </AlertDialogAction>
                <AlertDialogAction onClick={() => { setIsGuestFriendInfoDialogOpen(false); setIsSignupDialogOpen(true); }} className={buttonVariants({variant: 'default', size: 'sm'})}>
                Sign Up
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>


    <main className="relative flex min-h-screen flex-col items-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <div className="w-full flex justify-between items-center p-3 sm:p-4 absolute top-0 left-0 right-0 z-10">
        <div className="flex items-center gap-1 sm:gap-2">
          <UserProfileAvatar onOpenLoginDialog={() => setIsLoginDialogOpen(true)} isOnline={isOnline} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary px-2">
                <Settings className="h-7 w-7" />
                <span className="sr-only">Open Settings</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Settings</DropdownMenuLabel>
              <DropdownMenuSeparator />
               <DropdownMenuItem onClick={() => setTheme('light')} className={effectiveTheme === 'light' ? 'font-semibold text-primary' : ''}>
                <Sun className="mr-2 h-4 w-4" /> Light Theme
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')} className={effectiveTheme === 'dark' ? 'font-semibold text-primary' : ''}>
                <Moon className="mr-2 h-4 w-4" /> Dark Theme
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')} className={theme === 'system' ? 'font-semibold text-primary' : ''}>
                <Laptop className="mr-2 h-4 w-4" /> System Theme
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <NotificationMenuItem />
              {currentUser && !isGuest && (
                 <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setIsSubscriptionDialogOpen(true)}>
                    <Zap className="mr-2 h-4 w-4" />
                    {isSubscribed ? "Manage Subscription" : "Go Ad-Free"}
                  </DropdownMenuItem>
                </>
              )}
              
              {currentUser && isFirebaseConfigured && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                    onClick={() => {
                      setDeleteError(null);
                      setIsDeleteAccountDialogOpen(true);
                    }}
                    disabled={!isOnline}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Account
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          {(currentUser || isGuest) && (
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-primary px-2"
              onClick={() => {
                if (isGuest) {
                  setIsGuestFriendInfoDialogOpen(true);
                } else {
                  setIsFriendFeedOpen(true);
                }
              }}
              title="View Friend Activity"
              disabled={!isOnline && !isGuest}
            >
              <Users className="h-7 w-7" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-primary px-2"
            onClick={() => setIsScoreboardOpen(true)}
            title="View Leaderboards"
          >
            <Trophy className="h-7 w-7" />
          </Button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {!loading && (currentUser || isGuest) ? (
            <Button
              variant={isGuest ? 'default' : 'outline'}
              size="sm"
              onClick={logout}
              className={!isGuest ? 'text-primary border-primary hover:bg-primary/10' : 'bg-primary hover:bg-primary/90'}
            >
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">{isGuest ? "End Guest Session" : "Logout"}</span>
            </Button>
          ) : !loading && !currentUser && !isGuest && isFirebaseConfigured ? (
            <div className="flex gap-1 sm:gap-2">
              <Button onClick={() => setIsLoginDialogOpen(true)} variant="default" size="sm" className="bg-primary hover:bg-primary/90" disabled={!isOnline}>
                Login
              </Button>
              <Button onClick={() => setIsSignupDialogOpen(true)} variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10" disabled={!isOnline}>
                Sign Up
              </Button>
            </div>
          ) : !loading && !currentUser && !isGuest && !isFirebaseConfigured ? (
             <Button onClick={() => setShowWelcomeDialog(true)} variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                Play as Guest / Options
            </Button>
          ): null }
        </div>
      </div>

      <div className="flex flex-col w-full max-w-3xl flex-grow justify-center space-y-6 sm:space-y-8 text-center mt-20 sm:mt-24 landscape:mt-8 landscape:space-y-4">
        <header className="flex flex-col items-center">
          <Image
            src="/TDHeader.png"
            alt="TypeDash Header"
            width={400}
            height={100}
            priority
            className="w-[280px] h-auto sm:w-[400px]"
          />
          <p className="mt-2 text-base sm:text-lg text-muted-foreground landscape:hidden">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>

        <TypingTest
          onOpenLoginDialog={() => setIsLoginDialogOpen(true)}
          onOpenSignupDialog={() => setIsSignupDialogOpen(true)}
          challenge={challenge}
          onChallengeCompleted={() => setChallenge(null)}
          onTestComplete={(result) => setLatestTestResult(result)}
          triggerRefresh={typingTestRefreshTrigger}
          isOnline={isOnline}
        />
        
        <div className="w-full max-w-2xl mx-auto p-3 rounded-md bg-accent/10 border border-accent/20 text-center">
          <div className="flex items-center justify-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-400 flex-shrink-0" />
            <p className="text-sm text-foreground/90 text-left">{dailyTip}</p>
          </div>
        </div>

        {latestTestResult && (
            <Card className="w-full max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle className="text-lg font-semibold">Latest Test Result</CardTitle>
                </CardHeader>
                <CardContent>
                    <pre className="text-sm bg-muted/50 p-4 rounded-md overflow-x-auto">
                        {JSON.stringify(latestTestResult, null, 2)}
                    </pre>
                </CardContent>
            </Card>
        )}

        {isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold">Playing as {guestName || "Guest"}</p>
             <p className="text-sm text-muted-foreground mt-1">
                Your scores are saved locally.{" "}
                <Button onClick={() => { setIsSignupDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center" disabled={!isOnline}>
                  Sign up
                </Button> or {" "}
                <Button onClick={() => { setIsLoginDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center" disabled={!isOnline}>
                  Log in
                </Button>
                {" "}
                to see your scores on the online leaderboard and compete with others!
            </p>
          </div>
        )}
        
        { !loading && !currentUser && !isGuest && isFirebaseConfigured && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary flex items-center justify-center"><Globe className="mr-2 h-5 w-5"/>Compete Online!</p>
            <p className="text-sm text-muted-foreground mt-1">
              Sign up or log in to save your scores to the online leaderboards and see how you rank against other players.
            </p>
            <div className="mt-4 flex justify-center gap-3">
                <Button onClick={() => setIsLoginDialogOpen(true)} variant="default" size="md" className="bg-primary hover:bg-primary/90" disabled={!isOnline}>
                  Login
                </Button>
                <Button onClick={() => setIsSignupDialogOpen(true)} variant="outline" size="md" className="text-primary border-primary hover:bg-primary/10" disabled={!isOnline}>
                  Sign Up
                </Button>
            </div>
          </div>
        )}
        { !loading && !isFirebaseConfigured && !currentUser && !isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-destructive/10 text-destructive shadow-md text-center flex items-start space-x-2 justify-center">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-1" />
            <div>
              <p className="text-md font-semibold">Online Features Unavailable</p>
              <p className="text-sm mt-1">
                Firebase is not configured, so online leaderboards and profile sync are disabled.
                Your scores will be saved locally on this device.
              </p>
              <p className="text-xs mt-1">(Developers: Please check your Firebase configuration.)</p>
            </div>
          </div>
        )}
      </div>
      <footer className="w-full text-center p-4 mt-auto text-sm text-muted-foreground">
        <Link href="/tos" className="hover:text-primary hover:underline mx-2">
          Terms of Service
        </Link>
        &bull;
        <Link href="/privacy" className="hover:text-primary hover:underline mx-2">
          Privacy Policy
        </Link>
      </footer>
    </main>
    <ScoreboardDialog 
      isOpen={isScoreboardOpen} 
      onOpenChange={setIsScoreboardOpen} 
      onStartPractice={handleStartPractice}
      isOnline={isOnline}
    />
    <FriendActivityDialog
      isOpen={isFriendFeedOpen}
      onOpenChange={setIsFriendFeedOpen}
      onStartPractice={handleStartPractice}
      isOnline={isOnline}
    />
    </>
  );
}
