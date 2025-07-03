
"use client";

import { useState, useEffect, ChangeEvent, KeyboardEvent } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle, Settings, Keyboard, Bluetooth, User, Globe, DatabaseZap, FileText } from "lucide-react";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { useToast } from "@/hooks/use-toast";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ScrollArea } from "@/components/ui/scroll-area";
import LoadingScreen from "@/components/LoadingScreen";

const HIDE_INTRO_KEY = 'typedash-hide-intro-session';
const HIDE_AUTH_CHOICE_KEY = 'typedash-hide-auth-choice-session';

export default function Home() {
  const { currentUser, logout, loading, isFirebaseConfigured, isGuest, signInAsGuest, guestName } = useAuth();
  const { theme, setTheme, effectiveTheme } = useTheme();
  const { toast } = useToast();

  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);
  const [isDevNotesOpen, setIsDevNotesOpen] = useState(false);
  const [showIntroDialog, setShowIntroDialog] = useState(false);
  const [dontShowIntroAgain, setDontShowIntroAgain] = useState(false);
  const [showAuthChoiceDialog, setShowAuthChoiceDialog] = useState(false);
  const [dontShowAuthChoiceAgain, setDontShowAuthChoiceAgain] = useState(false);
  const [enteredGuestName, setEnteredGuestName] = useState("");

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);
  const [clientSideReady, setClientSideReady] = useState(false);

  useEffect(() => {
    setClientSideReady(true);
  }, []);

  useEffect(() => {
    if (!clientSideReady || loading) return;

    if (currentUser || isGuest) { 
      setShowIntroDialog(false);
      setShowAuthChoiceDialog(false);
      return;
    }
    
    const hideIntroPreference = sessionStorage.getItem(HIDE_INTRO_KEY);
    
    if (hideIntroPreference === 'true') {
      setShowIntroDialog(false);
      const hideAuthChoicePreference = sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY);
      if (hideAuthChoicePreference !== 'true') { 
        setShowAuthChoiceDialog(true);
      } else {
        setShowAuthChoiceDialog(false);
      }
    } else {
      setShowIntroDialog(true);
      setShowAuthChoiceDialog(false); 
    }
  }, [currentUser, loading, isGuest, clientSideReady]);


  const handleIntroDialogClose = () => {
    if (dontShowIntroAgain && typeof window !== "undefined") {
      sessionStorage.setItem(HIDE_INTRO_KEY, 'true');
    }
    setShowIntroDialog(false);

    if (!currentUser && !isGuest) { 
        const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;
        if (hideAuthChoicePreference !== 'true') {
            setShowAuthChoiceDialog(true);
        }
    }
  };
  
  const handleIntroDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && showIntroDialog) {
      event.preventDefault();
      handleIntroDialogClose();
    }
  };

  const handleAuthChoiceDialogAction = (action: "guest" | "login") => {
    if (dontShowAuthChoiceAgain && typeof window !== "undefined") { 
        sessionStorage.setItem(HIDE_AUTH_CHOICE_KEY, 'true');
    }
    setShowAuthChoiceDialog(false); 

    if (action === "guest") {
      signInAsGuest(enteredGuestName || "Guest"); 
    } else if (action === "login") {
      setIsLoginDialogOpen(true);
    }
  };
  
  const handleGuestNameInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAuthChoiceDialogAction("guest");
    }
  };

  const handleLogout = async () => {
    try {
      await logout(); 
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
  
  const handleDialogCloseReopenAuthChoice = (open: boolean) => {
    if (!open && !currentUser && !isGuest) { 
        const hideAuthChoicePreference = typeof window !== "undefined" ? sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) : null;
        if (hideAuthChoicePreference !== 'true') {
            setShowAuthChoiceDialog(true); 
        }
    }
  };

  const handleTestFirestoreWrite = async () => {
    if (!isFirebaseConfigured || !db) {
      toast({ title: "Firestore Test Error", description: "Firestore (db) is not configured or initialized.", variant: "destructive" });
      return;
    }
    try {
      const testDocRef = doc(db, "testCollection", "testDocManual");
      await setDoc(testDocRef, {
        message: "Hello from TypeDash Firestore test!",
        lastTested: serverTimestamp(),
        status: "write_successful",
        timestamp_client: new Date().toISOString()
      });
      toast({ title: "Firestore Write Test", description: "Document 'testCollection/testDocManual' written successfully." });
    } catch (error: any) {
      toast({ title: "Firestore Write Test Failed", description: error.message || "Could not write to Firestore.", variant: "destructive" });
      console.error("Firestore write test error:", error);
    }
  };

  const handleTestFirestoreRead = async () => {
    if (!isFirebaseConfigured || !db) {
      toast({ title: "Firestore Test Error", description: "Firestore (db) is not configured or initialized.", variant: "destructive" });
      return;
    }
    try {
      const testDocRef = doc(db, "testCollection", "testDocManual");
      const docSnap = await getDoc(testDocRef);
      if (docSnap.exists()) {
        toast({ title: "Firestore Read Test", description: `Read data: ${JSON.stringify(docSnap.data())}` });
      } else {
        toast({ title: "Firestore Read Test", description: "Document 'testCollection/testDocManual' does not exist. Try writing it first.", variant: "default" });
      }
    } catch (error: any) {
      toast({ title: "Firestore Read Test Failed", description: error.message || "Could not read from Firestore.", variant: "destructive" });
      console.error("Firestore read test error:", error);
    }
  };


  if (clientSideReady && loading && !sessionStorage.getItem(HIDE_INTRO_KEY) && !sessionStorage.getItem(HIDE_AUTH_CHOICE_KEY) && !currentUser && !isGuest) {
    return <LoadingScreen />;
  }


  return (
    <>
    <AlertDialog 
      open={showIntroDialog} 
      onOpenChange={(open) => { if (!open) handleIntroDialogClose(); else setShowIntroDialog(open); }}
    >
      <AlertDialogContent onKeyDown={handleIntroDialogKeyDown}>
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
              Don't show this again (this session)
            </Label>
          </div>
          <AlertDialogAction onClick={handleIntroDialogClose} className="w-full sm:w-auto bg-primary hover:bg-primary/90">Got it!</AlertDialogAction>
        </IntroAlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Dialog
      open={showAuthChoiceDialog}
       onOpenChange={(openValue) => {
        if (openValue) { 
          setShowAuthChoiceDialog(true);
        }
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="text-center text-2xl text-primary font-headline">Join or Continue</DialogTitle>
          <DialogDescription className="text-center text-sm">
            Choose an option to proceed.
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
              onKeyDown={handleGuestNameInputKeyDown}
              className="mt-1 text-center"
            />
          </div>
          <Button onClick={() => handleAuthChoiceDialogAction("guest")} className="w-full bg-primary hover:bg-primary/90">
            <User className="mr-2 h-4 w-4" /> Continue
          </Button>
          <Button onClick={handleOpenLoginDialogFromAuthChoice} variant="outline" className="w-full">
              Sign In / Sign Up
          </Button>
        </div>
        <DialogFooter className="flex flex-col sm:flex-row sm:justify-between items-center pt-4">
           <div className="flex items-center space-x-2 mt-2 sm:mt-0">
            <Checkbox
              id="dont-show-auth-choice-again"
              checked={dontShowAuthChoiceAgain}
              onCheckedChange={(checked) => setDontShowAuthChoiceAgain(checked as boolean)}
            />
            <Label htmlFor="dont-show-auth-choice-again" className="text-sm font-normal text-muted-foreground">
              Don't show this again (this session)
            </Label>
          </div>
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
            signInAsGuest(enteredGuestName || "Guest"); 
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
            signInAsGuest(enteredGuestName || "Guest");
        }}
    />

    <Dialog open={isDevNotesOpen} onOpenChange={setIsDevNotesOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-headline text-primary">Developer Notes & Next Steps</DialogTitle>
          <DialogDescription>
            A checklist for getting this application production-ready.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <div className="space-y-4 py-4">
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">1. Firebase Project Setup</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-4 text-sm text-muted-foreground">
                <p><strong>Firebase Authentication &amp; Firestore:</strong> To enable all online features, you must first connect the app to your Firebase project. Create a file named <code>.env.local</code> in the root directory of your project (the same level as `package.json`). Then, find your web app's configuration keys in your Firebase project settings and add them to the file using the template below. The app will automatically detect these and enable online functionality.</p>
                <div className="mt-2 p-3 bg-muted rounded-md font-mono text-xs text-muted-foreground/90 overflow-x-auto">
                  <pre className="whitespace-pre-wrap">
{`NEXT_PUBLIC_FIREBASE_API_KEY="YOUR_API_KEY"
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="YOUR_AUTH_DOMAIN"
NEXT_PUBLIC_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="YOUR_STORAGE_BUCKET"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
NEXT_PUBLIC_FIREBASE_APP_ID="YOUR_APP_ID"`}
                  </pre>
                </div>
                <p className="mt-4"><strong>Important:</strong> After saving this file, you must <strong>restart the development server</strong> for the changes to apply.</p>
                <p className="mt-4">Once connected, remember to enable Email/Password, Google, and Facebook sign-in methods in the Firebase Console's Authentication tab.</p>
                <p><strong>Facebook Login:</strong> This requires creating a Facebook Developer App to get an App ID and App Secret. These must be added to the Firebase Console's Facebook auth settings.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">2. Firestore Security Rules</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-4 text-sm text-muted-foreground">
                  <p>For security, you must apply rules to your database. This is critical to prevent cheating and to allow the test buttons to work.</p>
                  
                  <div className="mt-4 p-3 bg-yellow-50 border border-yellow-300 dark:bg-yellow-900/30 dark:border-yellow-700 rounded-md text-yellow-800 dark:text-yellow-300">
                    <p className="font-bold flex items-center"><AlertTriangle className="h-4 w-4 mr-2" />Important</p>
                    <p className="text-xs mt-1">Make sure you are in the **Cloud Firestore** section of the Firebase Console, NOT the Realtime Database section. The rules formats are different and will cause an error.</p>
                  </div>
              
                  <p className="mt-4">In your Firebase project, navigate to **Build &gt; Cloud Firestore**, then click the **Rules** tab. Replace the entire contents of the editor with the following code and click **Publish**.</p>
                  
                  <div className="mt-2 p-3 bg-muted rounded-md font-mono text-xs text-muted-foreground/90 overflow-x-auto">
                    <pre className="whitespace-pre-wrap">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Allow read/write for the test collection for verification.
    match /testCollection/{testDoc} {
      allow read, write: if true;
    }

    // Leaderboard rules
    match /leaderboard/{scoreDocument} {
      // Anyone can read the leaderboard.
      allow read;

      // Users can only create scores for themselves, and data must be valid.
      // Only 'expert' difficulty scores are saved to the online leaderboard.
      allow create: if request.auth != null &&
                       request.resource.data.userId == request.auth.uid &&
                       request.resource.data.wpm is number &&
                       request.resource.data.accuracy is number &&
                       request.resource.data.score is number &&
                       request.resource.data.difficulty == 'expert';

      // Scores cannot be updated or deleted by users.
      allow update, delete: if false;
    }
  }
}`}
                    </pre>
                  </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">3. User Profile Pictures</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 text-sm text-muted-foreground">
                <p>Profile pictures are automatically synced for users signing in with Google or Facebook. For users who sign up with an email and password, they can choose from a selection of preset avatars on their profile page. Guest users can also select a preset avatar for their session.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">4. Launchable Offline Version (PWA)</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2 text-sm text-muted-foreground">
                <p>To make the app installable on a phone and work offline, you need to turn it into a Progressive Web App (PWA). This involves:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Installing a PWA package: `npm install @ducanh2912/next-pwa`</li>
                  <li>Wrapping your `next.config.ts` with the PWA configuration.</li>
                  <li>Creating a `public/manifest.json` file and adding appropriate app icons.</li>
                </ul>
                <p><em>(Note: PWA functionality was previously disabled to fix a build error but can be re-enabled for production.)</em></p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="p-4">
                <CardTitle className="text-lg">5. Production Deployment</CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2 text-sm text-muted-foreground">
                <p><strong>Environment Variables:</strong> Ensure all `NEXT_PUBLIC_` variables from your `.env.local` file are configured in your hosting provider's settings (e.g., Vercel, Firebase Hosting).</p>
                 <p><strong>Custom Domain:</strong> For social logins (Google, Facebook) to work reliably in production, you must configure your custom domain in the Firebase Console's authorized domains list and within each OAuth provider's settings.</p>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>
        <DialogFooter>
          <Button onClick={() => setIsDevNotesOpen(false)} variant="outline">Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>


    <main className="flex min-h-screen flex-col items-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <div className="w-full flex justify-between items-center p-3 sm:p-4 absolute top-0 left-0 right-0">
        <div className="flex items-center gap-1 sm:gap-2">
          <UserProfileAvatar />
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
              <DropdownMenuItem onClick={() => setIsScoreboardOpen(true)}>
                <Trophy className="mr-2 h-4 w-4" /> View Leaderboards
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsDevNotesOpen(true)}>
                <FileText className="mr-2 h-4 w-4" /> Developer Notes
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
          <h1 className="text-5xl font-bold font-headline text-primary drop-shadow-sm">
            TypeDash
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>

        <TypingTest
          onOpenLoginDialog={() => setIsLoginDialogOpen(true)}
          onOpenSignupDialog={() => setIsSignupDialogOpen(true)}
        />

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
        {isGuest && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Playing as {guestName || "Guest"}</p>
             <p className="text-sm text-muted-foreground mt-1">
                Your scores are saved locally.{" "}
                <Button onClick={() => { setIsSignupDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center">
                  Sign up
                </Button> or {" "}
                <Button onClick={() => { setIsLoginDialogOpen(true); }} variant="link" className="p-0 h-auto text-sm ml-1 inline-flex items-center">
                  Log in
                </Button>
                {" "}to see your scores on the online leaderboard and compete with others!
            </p>
          </div>
        )}

        {/* Firestore Test Section */}
        {isFirebaseConfigured && (
          <div className="mt-8 p-4 border-dashed border-2 border-primary/50 rounded-lg bg-card shadow">
            <h3 className="text-lg font-semibold text-primary mb-3 flex items-center justify-center">
              <DatabaseZap className="mr-2 h-5 w-5" /> Firestore Test Controls (Dev)
            </h3>
            <p className="text-xs text-muted-foreground mb-4 text-center">
              Use these buttons to manually test Firestore read/write. Check console & Firebase dashboard.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <Button onClick={handleTestFirestoreWrite} variant="outline" size="sm" className="border-green-500 text-green-600 hover:bg-green-500/10">
                Test Firestore Write
              </Button>
              <Button onClick={handleTestFirestoreRead} variant="outline" size="sm" className="border-blue-500 text-blue-600 hover:bg-blue-500/10">
                Test Firestore Read
              </Button>
            </div>
          </div>
        )}
      </div>
    </main>
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}

    