
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle, Settings, Keyboard, Bluetooth, User, LogIn, Loader2, Globe, UserPlus } from "lucide-react";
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as IntroAlertDialogFooter,
  AlertDialogHeader as IntroAlertDialogHeader,
  AlertDialogTitle as IntroAlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const HIDE_INTRO_KEY = 'typedash-hide-intro-session'; 
const HIDE_AUTH_CHOICE_KEY = 'typedash-hide-auth-choice-session'; 

export default function Home() {
  const { currentUser, logout, loading, isFirebaseConfigured, isGuest, signInAsGuest, guestName } = useAuth();
  const { theme, setTheme, effectiveTheme } = useTheme();

  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [showIntroDialog, setShowIntroDialog] = useState(false);
  const [dontShowIntroAgain, setDontShowIntroAgain] = useState(false);
  const [showAuthChoiceDialog, setShowAuthChoiceDialog] = useState(false);
  const [dontShowAuthChoiceAgain, setDontShowAuthChoiceAgain] = useState(false);
  const [enteredGuestName, setEnteredGuestName] = useState("");

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);

  useEffect(() => {
    if (loading) return; 

    // If user is logged into Firebase, don't show initial dialogs
    if (currentUser) {
      setShowIntroDialog(false);
      setShowAuthChoiceDialog(false);
      return;
    }

    // User is not logged into Firebase (could be guest, could be new).
    // Proceed to check dialog preferences from sessionStorage.
    const hideIntroPreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_INTRO_KEY) : null;
    const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;

    if (hideIntroPreference === 'true') {
      // Intro is hidden, check auth choice
      setShowIntroDialog(false); 
      if (hideAuthChoicePreference !== 'true') {
        // Auth choice is NOT hidden this session, show it
        setShowAuthChoiceDialog(true);
      } else {
        // Both intro and auth choice are hidden this session
        setShowAuthChoiceDialog(false); 
      }
    } else {
      // Intro is NOT hidden this session, show it
      // (Auth choice will be potentially handled when intro closes)
      setShowIntroDialog(true);
      setShowAuthChoiceDialog(false); 
    }
  }, [currentUser, loading]); // Dependencies: only currentUser and loading directly affect this bypass.

  const handleIntroDialogClose = () => {
    if (dontShowIntroAgain && typeof window !== "undefined") {
      sessionStorage.setItem(HIDE_INTRO_KEY, 'true');
    }
    setShowIntroDialog(false);

    // After intro closes, if user is not logged into Firebase,
    // check if AuthChoice dialog should appear based on its sessionStorage preference.
    if (!currentUser) {
        const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;
        if (hideAuthChoicePreference !== 'true') {
            setShowAuthChoiceDialog(true);
        }
    }
  };

  const handleAuthChoiceDialogClose = (action?: "guest" | "login" | "dismiss") => {
    if (dontShowAuthChoiceAgain && (action === "dismiss" || action === "guest") && typeof window !== "undefined") {
      sessionStorage.setItem(HIDE_AUTH_CHOICE_KEY, 'true');
    }
    setShowAuthChoiceDialog(false);
    if (action === "guest") {
      signInAsGuest(enteredGuestName);
    } else if (action === "login") {
      setIsLoginDialogOpen(true); 
    }
    // If action is "dismiss", AuthChoiceDialog is simply closed.
    // If action is "login", LoginDialog opens. AuthChoiceDialog will reopen if LoginDialog is closed without login,
    // handled by handleDialogCloseReopenAuthChoice.
  };

  const handleLogout = async () => {
    try {
      await logout(); // This clears guest state and Firebase state
      // After logout, the main useEffect will re-evaluate and show AuthChoiceDialog if not hidden by sessionStorage
      const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;
      if (hideAuthChoicePreference !== 'true') {
          setShowAuthChoiceDialog(true);
      }
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };
  
  const handleOpenLoginDialogFromAuthChoice = () => {
    setShowAuthChoiceDialog(false); 
    setIsLoginDialogOpen(true);
  };

  const handleOpenSignupDialogFromAuthChoice = () => {
    setShowAuthChoiceDialog(false); 
    setIsSignupDialogOpen(true);
  };
  
  // This is called when Login or Signup dialogs close
  const handleDialogCloseReopenAuthChoice = (open: boolean) => {
    if (!open && !currentUser) { // If a dialog closed AND user is NOT logged into Firebase
        const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;
        if (hideAuthChoicePreference !== 'true') { // And AuthChoice not hidden this session
            setShowAuthChoiceDialog(true); // Re-show AuthChoice
        }
    }
  };


  if (loading && !isGuest && !currentUser) { // Show loader only if true auth state is pending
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
        <IntroAlertDialogHeader>
          <IntroAlertDialogTitle className="text-center text-2xl text-primary font-headline">Welcome to TypeDash!</IntroAlertDialogTitle>
        </IntroAlertDialogHeader>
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
        <IntroAlertDialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between items-center pt-4">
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
        </IntroAlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Dialog open={showAuthChoiceDialog} onOpenChange={(open) => {
        if (!open) handleAuthChoiceDialogClose("dismiss"); 
        else setShowAuthChoiceDialog(open);
      }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl text-primary font-headline">Join or Continue</DialogTitle>
          <DialogDescription className="text-center text-sm">
            Sign in/up to compete online, or continue as guest for local play.
          </DialogDescription>
        </DialogHeader>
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
          {isFirebaseConfigured && ( // Keep this check for the main button visibility
            <Button onClick={handleOpenLoginDialogFromAuthChoice} variant="outline" className="w-full">
                <LogIn className="mr-2 h-4 w-4" /> Sign In / Sign Up
            </Button>
          )}
        </div>
        <DialogFooter className="flex flex-col sm:flex-row sm:justify-between items-center pt-4">
           <div className="flex items-center space-x-2 mt-2 sm:mt-0">
            <Checkbox
              id="dont-show-auth-choice-again"
              checked={dontShowAuthChoiceAgain}
              onCheckedChange={(checked) => setDontShowAuthChoiceAgain(checked as boolean)}
            />
            <Label htmlFor="dont-show-auth-choice-again" className="text-sm font-normal text-muted-foreground">
              Don't show this again
            </Label>
          </div>
          {/* Always show this link as an alternative way to get to Login/Signup */}
          <Button onClick={handleOpenLoginDialogFromAuthChoice} variant="link" className="text-sm">
            Login / Sign Up
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <LoginDialog 
        isOpen={isLoginDialogOpen} 
        onOpenChange={(open) => {
            setIsLoginDialogOpen(open);
            handleDialogCloseReopenAuthChoice(open);
        }}
        onSwitchToSignup={() => { setIsLoginDialogOpen(false); setIsSignupDialogOpen(true); }}
        onGuestContinue={() => {
            setIsLoginDialogOpen(false);
            signInAsGuest(enteredGuestName); // This sets isGuest=true, which will hide AuthChoiceDialog via main useEffect if it runs after this
        }}
    />
    <SignupDialog 
        isOpen={isSignupDialogOpen}
        onOpenChange={(open) => {
            setIsSignupDialogOpen(open);
            handleDialogCloseReopenAuthChoice(open);
        }}
        onSwitchToLogin={() => { setIsSignupDialogOpen(false); setIsLoginDialogOpen(true); }}
        onGuestContinue={() => {
            setIsSignupDialogOpen(false);
            signInAsGuest(enteredGuestName);
        }}
    />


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
              <Button onClick={() => setIsLoginDialogOpen(true)} variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                Login
              </Button>
              <Button onClick={() => setIsSignupDialogOpen(true)} variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                Sign Up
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

        { /* Message for users who are neither logged in NOR guests, if Firebase IS configured */ }
        { !loading && !currentUser && !isGuest && isFirebaseConfigured && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary flex items-center justify-center"><Globe className="mr-2 h-5 w-5"/>Compete Online!</p>
            <p className="text-sm text-muted-foreground mt-1">
              Sign up or log in to save your scores to the online leaderboards and see how you rank against other players.
            </p>
            <div className="mt-4 flex justify-center gap-3">
                <Button onClick={() => setIsLoginDialogOpen(true)} variant="default" size="md" className="bg-primary hover:bg-primary/90">
                  Login
                </Button>
                <Button onClick={() => setIsSignupDialogOpen(true)} variant="outline" size="md" className="text-primary border-primary hover:bg-primary/10">
                  Sign Up
                </Button>
            </div>
          </div>
        )}
        { /* General warning if Firebase is not configured, shown to users not logged in and not guests */ }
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
        { /* Message specifically for GUESTS */ }
        {isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Playing as {guestName || "Guest"}</p>
             <p className="text-sm text-muted-foreground mt-1">
                Your scores are saved locally.{" "}
                <Button onClick={() => { setIsSignupDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center">
                  <UserPlus className="mr-1 h-3 w-3" />Sign up
                </Button> or {" "}
                <Button onClick={() => { setIsLoginDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center">
                  <LogIn className="mr-1 h-3 w-3" />Log in
                </Button>
                {" "}to see your scores on the online leaderboard and compete with others!
            </p>
          </div>
        )}
      </div>
    </main>
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}
    

    