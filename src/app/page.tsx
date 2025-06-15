
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle, Settings, Keyboard, Bluetooth, User, LogIn, Loader2 } from "lucide-react";
import ScoreboardDialog from "@/components/ScoreboardDialog";
import { useTheme } from "@/context/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import UserProfileAvatar from "@/components/UserProfileAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const HIDE_INTRO_KEY = 'typedash-hide-intro';
const HIDE_AUTH_CHOICE_KEY = 'typedash-hide-auth-choice';

export default function Home() {
  const { currentUser, logout, loading, isFirebaseConfigured, isGuest, signInAsGuest, guestName } = useAuth();
  const { theme, setTheme, effectiveTheme } = useTheme();
  const router = useRouter();

  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);

  const [showIntroDialog, setShowIntroDialog] = useState(false);
  const [dontShowIntroAgain, setDontShowIntroAgain] = useState(false);

  const [showAuthChoiceDialog, setShowAuthChoiceDialog] = useState(false);
  const [dontShowAuthChoiceAgain, setDontShowAuthChoiceAgain] = useState(false);
  const [enteredGuestName, setEnteredGuestName] = useState("");

  useEffect(() => {
    const hideIntroPreference = localStorage.getItem(HIDE_INTRO_KEY);
    if (hideIntroPreference === 'true') {
      setShowIntroDialog(false);
      // Check if we need to show auth choice dialog only if not logged in and not a guest
      if (!currentUser && !isGuest) {
        const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);
        if (hideAuthChoicePreference !== 'true') {
          setShowAuthChoiceDialog(true);
        }
      }
    } else {
      setShowIntroDialog(true);
    }
  }, [currentUser, isGuest, loading]); // Added loading to dependencies

  const handleIntroDialogClose = () => {
    if (dontShowIntroAgain) {
      localStorage.setItem(HIDE_INTRO_KEY, 'true');
    }
    setShowIntroDialog(false);
    // Check if we need to show auth choice dialog
    if (!currentUser && !isGuest) { // Only if not logged in (Firebase) and not already a guest
        const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);
        if (hideAuthChoicePreference !== 'true') {
            setShowAuthChoiceDialog(true);
        }
    }
  };

  const handleAuthChoiceDialogClose = (action: "guest" | "login" | "dismiss") => {
    if (dontShowAuthChoiceAgain && (action === "dismiss" || action === "guest")) { // also save pref if chose guest
      localStorage.setItem(HIDE_AUTH_CHOICE_KEY, 'true');
    }
    setShowAuthChoiceDialog(false);

    if (action === "guest") {
      signInAsGuest(enteredGuestName);
    } else if (action === "login") {
      router.push("/login");
    }
  };

  const handleLogout = async () => {
    // For local scores, logout might mean ending guest session or Firebase logout
    try {
      await logout(); // AuthContext's logout handles both guest and Firebase
      // After logout, decide if auth choice dialog should reappear
      const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);
      if (hideAuthChoicePreference !== 'true') {
          setShowAuthChoiceDialog(true);
      }
      router.push("/"); // Ensure redirection to home
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

  return (
    <>
    <AlertDialog open={showIntroDialog} onOpenChange={(open) => { if (!open) handleIntroDialogClose(); else setShowIntroDialog(open); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-center text-2xl text-primary font-headline">Welcome to TypeDash!</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="flex flex-col items-center text-center space-y-4 pt-3 text-foreground/90">
          <div className="flex items-center space-x-3">
            <Keyboard className="h-8 w-8 text-accent" />
            <Bluetooth className="h-8 w-8 text-accent" />
          </div>
          <p className="text-base">
            TypeDash is designed to help you boost your typing speed and accuracy,
            especially when using a <strong>Bluetooth keyboard</strong> with your mobile device or computer.
          </p>
          <p className="text-sm text-muted-foreground">Practice regularly to see improvement!</p>
        </div>
        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between items-center pt-4">
          <div className="flex items-center space-x-2 mt-4 sm:mt-0">
            <Checkbox
              id="dont-show-intro-again"
              checked={dontShowIntroAgain}
              onCheckedChange={(checked) => setDontShowIntroAgain(checked as boolean)}
            />
            <Label htmlFor="dont-show-intro-again" className="text-sm font-normal text-muted-foreground">
              Don't show this again
            </Label>
          </div>
          <AlertDialogAction onClick={handleIntroDialogClose} className="w-full sm:w-auto bg-primary hover:bg-primary/90">Got it!</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog open={showAuthChoiceDialog} onOpenChange={(open) => {
        if (!open) handleAuthChoiceDialogClose("dismiss");
        else setShowAuthChoiceDialog(open);
      }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-center text-2xl text-primary font-headline">Join or Continue</AlertDialogTitle>
          <AlertDialogDescription className="text-center">
            Sign in/up for online features (profile sync) or continue as guest for local play.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-4">
          <div className="text-center">
            <Label htmlFor="guestName" className="text-sm font-medium">Enter Guest Name (Optional)</Label>
            <Input
              id="guestName"
              placeholder="Guest"
              value={enteredGuestName}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setEnteredGuestName(e.target.value)}
              className="mt-1 text-center"
            />
          </div>
          <Button onClick={() => handleAuthChoiceDialogClose("guest")} className="w-full bg-primary hover:bg-primary/90">
            <User className="mr-2 h-4 w-4" /> Continue as Guest
          </Button>
          {isFirebaseConfigured && (
            <Button onClick={() => handleAuthChoiceDialogClose("login")} variant="outline" className="w-full">
                <LogIn className="mr-2 h-4 w-4" /> Sign In / Sign Up
            </Button>
          )}
        </div>
        <AlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between items-center pt-4">
           <div className="flex items-center space-x-2 mt-4 sm:mt-0">
            <Checkbox
              id="dont-show-auth-choice-again"
              checked={dontShowAuthChoiceAgain}
              onCheckedChange={(checked) => setDontShowAuthChoiceAgain(checked as boolean)}
            />
            <Label htmlFor="dont-show-auth-choice-again" className="text-sm font-normal text-muted-foreground">
              Don't show this again
            </Label>
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <main className="flex min-h-screen flex-col items-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">

      <div className="w-full flex justify-between items-center p-3 sm:p-4 absolute top-0 left-0 right-0">
        <div className="flex items-center gap-1 sm:gap-2">
          <UserProfileAvatar currentUser={currentUser} isGuest={isGuest} guestName={guestName} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary px-2">
                <Settings className="h-5 w-5" />
                <span className="sr-only">Open Settings</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Settings</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  {effectiveTheme === 'light' && <Sun className="mr-2 h-4 w-4" />}
                  {effectiveTheme === 'dark' && <Moon className="mr-2 h-4 w-4" />}
                  <span className="capitalize">Theme: {theme === 'system' ? `System (${effectiveTheme})` : theme}</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => setTheme('light')} className={theme === 'light' ? 'font-semibold text-primary' : ''}>
                      <Sun className="mr-2 h-4 w-4" /> Light
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setTheme('dark')} className={theme === 'dark' ? 'font-semibold text-primary' : ''}>
                      <Moon className="mr-2 h-4 w-4" /> Dark
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setTheme('system')} className={theme === 'system' ? 'font-semibold text-primary' : ''}>
                      <Laptop className="mr-2 h-4 w-4" /> System
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
              {/* Local Scoreboard item always available */}
              <DropdownMenuItem onClick={() => setIsScoreboardOpen(true)}>
                <Trophy className="mr-2 h-4 w-4" /> View Local Scores
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Local Scoreboard button always available */}
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-primary px-2"
            onClick={() => setIsScoreboardOpen(true)}
            title="View Local High Scores"
          >
            <Trophy className="h-5 w-5" />
            <span className="sr-only">View Local High Scores</span>
          </Button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {!loading && (currentUser || isGuest) ? (
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">{isGuest ? "End Guest Session" : "Logout"}</span>
            </Button>
          ) : !loading && !currentUser && !isGuest && isFirebaseConfigured ? (
            // This block is for when Firebase is configured but user is neither logged in via Firebase nor as guest
            <div className="flex gap-1 sm:gap-2">
              <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          ) : !loading && !currentUser && !isGuest && !isFirebaseConfigured ? (
            // This block is for when Firebase is NOT configured and user is not a guest (initial state before choosing guest)
             <Button onClick={() => setShowAuthChoiceDialog(true)} variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                Play as Guest / Options
            </Button>
          ): null }
        </div>
      </div>

      <div className="w-full max-w-3xl space-y-6 sm:space-y-8 text-center mt-20 sm:mt-24">
        <header className="flex flex-col items-center">
          <h1 className="text-5xl sm:text-6xl font-bold font-headline text-primary drop-shadow-sm">
            TypeDash
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>

        <TypingTest />

        { /* Prompt to login/signup if Firebase is configured AND user is not logged in AND not a guest */ }
        { !loading && !currentUser && !isGuest && isFirebaseConfigured && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Want to sync your profile (display name, avatar)?</p>
            <p className="text-sm text-muted-foreground mt-1">
              Log in or sign up. Scores are saved locally on this device.
            </p>
            <div className="mt-4 flex justify-center gap-3">
                <Button asChild variant="default" size="md" className="bg-primary hover:bg-primary/90">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild variant="outline" size="md" className="text-primary border-primary hover:bg-primary/10">
                  <Link href="/signup">Sign Up</Link>
                </Button>
            </div>
          </div>
        )}
        { /* Message if Firebase is NOT configured AND user is not a guest */ }
        { !loading && !isFirebaseConfigured && !isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-destructive/10 text-destructive shadow-md text-center flex items-start space-x-2 justify-center">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-1" />
            <div>
              <p className="text-md font-semibold">Online Profile Sync Unavailable</p>
              <p className="text-sm mt-1">
                Firebase is not configured, so online profile features like display name and avatar sync are disabled.
                 You can continue as a guest; scores are saved locally on this device.
              </p>
              <p className="text-xs mt-1">(Developers: Please check your Firebase configuration for online profile features.)</p>
            </div>
          </div>
        )}
        {isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Playing as {guestName || "Guest"}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Your scores are saved locally on this device. 
              {isFirebaseConfigured ? (
                <Link href="/signup" className="font-medium text-primary hover:underline ml-1">Sign up</Link>
              ) : (
                " Sign up"
              )}
              {isFirebaseConfigured ? " to sync your profile online." : "."}
            </p>
          </div>
        )}
      </div>
    </main>
    {/* ScoreboardDialog is now always available to show local scores */}
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}
