
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle, Settings, Keyboard, Bluetooth, User, LogIn, Loader2, Globe } from "lucide-react";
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
    if (loading) {
      // Still determining auth state, wait before deciding on dialogs
      return;
    }

    // If user is logged in or already a guest, no initial dialogs needed
    if (currentUser || isGuest) {
      setShowIntroDialog(false);
      setShowAuthChoiceDialog(false);
      return;
    }

    // User is not logged in and not a guest. Decide which dialog to show.
    const hideIntroPreference = localStorage.getItem(HIDE_INTRO_KEY);
    const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);

    if (hideIntroPreference === 'true') {
      setShowIntroDialog(false); // Ensure intro is hidden
      if (hideAuthChoicePreference !== 'true') {
        setShowAuthChoiceDialog(true); // Show auth choice
      } else {
        setShowAuthChoiceDialog(false); // Ensure auth choice is hidden
      }
    } else {
      // Intro not hidden (or preference not set), so show intro dialog.
      // Auth choice dialog will be handled when intro is closed.
      setShowIntroDialog(true);
      setShowAuthChoiceDialog(false); 
    }
  }, [currentUser, isGuest, loading]);

  const handleIntroDialogClose = () => {
    if (dontShowIntroAgain) {
      localStorage.setItem(HIDE_INTRO_KEY, 'true');
    }
    setShowIntroDialog(false);
    // After intro closes, if user is still not identified, check if auth choice should show
    if (!currentUser && !isGuest) {
        const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);
        if (hideAuthChoicePreference !== 'true') {
            setShowAuthChoiceDialog(true);
        }
    }
  };

  const handleAuthChoiceDialogClose = (action: "guest" | "login" | "dismiss") => {
    if (dontShowAuthChoiceAgain && (action === "dismiss" || action === "guest")) {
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
    try {
      await logout(); 
      // After logout, re-evaluate if auth choice dialog should be shown,
      // but only if the user hasn't chosen to hide it.
      const hideAuthChoicePreference = localStorage.getItem(HIDE_AUTH_CHOICE_KEY);
      if (hideAuthChoicePreference !== 'true') {
          setShowAuthChoiceDialog(true);
      }
      // No explicit router.push("/") here, as AuthContext state change should trigger re-render
      // and the useEffect will handle dialog visibility if needed.
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  if (loading && !isGuest && !currentUser) { 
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
          <AlertDialogDescription className="text-center text-sm">
            Sign in/up to compete online, or continue as guest for local play.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-4 py-4">
        <div className="text-center">
            <Label htmlFor="guestName" className="text-sm font-medium text-center">Enter Guest Name (Optional)</Label>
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
              <DropdownMenuItem onClick={() => setIsScoreboardOpen(true)}>
                <Trophy className="mr-2 h-4 w-4" /> View Leaderboards
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-primary px-2"
            onClick={() => setIsScoreboardOpen(true)}
            title="View Leaderboards"
          >
            <Trophy className="h-5 w-5" />
            <span className="sr-only">View Leaderboards</span>
          </Button>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {!loading && (currentUser || isGuest) ? (
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">{isGuest ? "End Guest Session" : "Logout"}</span>
            </Button>
          ) : !loading && !currentUser && !isGuest && isFirebaseConfigured ? (
            <div className="flex gap-1 sm:gap-2">
              <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          ) : !loading && !currentUser && !isGuest && !isFirebaseConfigured ? (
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

        { !loading && !currentUser && !isGuest && isFirebaseConfigured && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary flex items-center justify-center"><Globe className="mr-2 h-5 w-5"/>Compete Online!</p>
            <p className="text-sm text-muted-foreground mt-1">
              Sign up or log in to save your scores to the online leaderboards and see how you rank against other players.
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
        { !loading && !isFirebaseConfigured && !isGuest && !currentUser && (
          <div className="mt-6 p-4 border rounded-md bg-destructive/10 text-destructive shadow-md text-center flex items-start space-x-2 justify-center">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-1" />
            <div>
              <p className="text-md font-semibold">Online Features Unavailable</p>
              <p className="text-sm mt-1">
                Firebase is not configured, so online leaderboards and profile sync are disabled.
                 Your scores are saved locally on this device.
              </p>
              <p className="text-xs mt-1">(Developers: Please check your Firebase configuration.)</p>
            </div>
          </div>
        )}
        {isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Playing as {guestName || "Guest"}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Your scores are saved locally on this device. 
              {isFirebaseConfigured ? (
                <>
                  <Link href="/signup" className="font-medium text-primary hover:underline">Sign up</Link>
                  {" or "}
                  <Link href="/login" className="font-medium text-primary hover:underline">Log in</Link>
                  {" "}to join the online leaderboards and see how your scores compare!
                </>
              ) : (
                " Online competition and profile sync are currently unavailable."
              )}
            </p>
          </div>
        )}
      </div>
    </main>
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}
