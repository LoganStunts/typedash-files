
"use client";

import { useState, useEffect } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserCircle, Trophy, Sun, Moon, Laptop, AlertTriangle } from "lucide-react"; // Added AlertTriangle
import ScoreboardDialog from "@/components/ScoreboardDialog";
import { useTheme } from "@/context/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function ThemeSwitcher() {
  const { theme, setTheme, effectiveTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary px-2 sm:px-3">
          {effectiveTheme === 'light' && <Sun className="h-5 w-5" />}
          {effectiveTheme === 'dark' && <Moon className="h-5 w-5" />}
          <span className="sr-only">Toggle theme ({theme})</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme('light')} className={theme === 'light' ? 'font-semibold text-primary' : ''}>
          <Sun className="mr-2 h-4 w-4" />
          <span>Light</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className={theme === 'dark' ? 'font-semibold text-primary' : ''}>
          <Moon className="mr-2 h-4 w-4" />
          <span>Dark</span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className={theme === 'system' ? 'font-semibold text-primary' : ''}>
          <Laptop className="mr-2 h-4 w-4" />
          <span>System</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


export default function Home() {
  const { currentUser, logout, loading, isFirebaseConfigured } = useAuth(); // Get isFirebaseConfigured
  const router = useRouter();
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);

  const handleLogout = async () => {
    if (!isFirebaseConfigured) return;
    try {
      await logout();
      router.push("/login"); 
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <>
    <main className="flex min-h-screen flex-col items-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      
      <div className="w-full flex justify-end items-center p-3 sm:p-4 gap-1 sm:gap-2 absolute top-0 right-0">
        <ThemeSwitcher />
        {currentUser && isFirebaseConfigured && ( // Only show if firebase is configured
            <Button 
              onClick={() => setIsScoreboardOpen(true)} 
              variant="ghost" 
              size="sm"
              className="text-muted-foreground hover:text-primary px-2 sm:px-3"
              title="View Scoreboard"
            >
              <Trophy className="h-5 w-5" />
            </Button>
        )}
        {!loading && currentUser && isFirebaseConfigured ? (
          <div className="flex items-center gap-1 sm:gap-2">
            <span className="text-sm text-muted-foreground hidden md:flex items-center">
              <UserCircle className="inline mr-1 h-4 w-4" />
              {currentUser.email}
            </span>
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">Logout</span>
            </Button>
          </div>
        ) : !loading && !currentUser && isFirebaseConfigured ? (
          <div className="flex gap-1 sm:gap-2">
            <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
              <Link href="/signup">Sign Up</Link>
            </Button>
          </div>
        ) : !loading && !isFirebaseConfigured && (
           <div className="text-xs text-destructive/80 flex items-center gap-1 px-2 py-1 bg-destructive/10 rounded-md border border-destructive/20" title="Firebase is not configured. Authentication features are disabled. Please check environment variables.">
             <AlertTriangle className="h-3 w-3"/> Auth Disabled
           </div>
        )}
      </div>
      
      <div className="w-full max-w-3xl space-y-6 sm:space-y-8 text-center mt-16 sm:mt-20">
        <header className="flex flex-col items-center">
          <h1 className="text-5xl sm:text-6xl font-bold font-headline text-primary drop-shadow-sm">
            TypeDash
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>

        <div className="my-4">
          <Button 
            onClick={() => setIsScoreboardOpen(true)} 
            variant="outline"
            size="lg"
            className="text-primary border-primary hover:bg-primary/10"
            // Scoreboard can still be viewed if db is available, even if auth is not fully configured for login/signup yet.
            // However, if firebase is not configured at all, db will also be null.
            disabled={!isFirebaseConfigured && !process.env.NEXT_PUBLIC_FIREBASE_API_KEY} 
          >
            <Trophy className="mr-2 h-5 w-5" /> View Scoreboard
          </Button>
        </div>

        <TypingTest />
        
        { !loading && !currentUser && isFirebaseConfigured && process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim() !== "" && (
          <div className="mt-6 p-4 border rounded-md bg-card shadow-md text-center">
            <p className="text-md font-semibold text-primary">Want to save your scores and compete?</p>
            <p className="text-sm text-muted-foreground mt-1">
              Log in or sign up to track your progress on the leaderboard.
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
        { !loading && !currentUser && !isFirebaseConfigured && (
          <div className="mt-6 p-4 border rounded-md bg-destructive/10 text-destructive shadow-md text-center flex items-start space-x-2 justify-center">
            <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-1" />
            <div>
              <p className="text-md font-semibold">Authentication Unavailable</p>
              <p className="text-sm mt-1">
                Saving scores and competing on the leaderboard requires login/signup, which is currently disabled.
              </p>
              <p className="text-xs mt-1">(Developers: Please check your Firebase configuration.)</p>
            </div>
          </div>
        )}
          {loading && !currentUser && (
          <div className="mt-8 p-6">
          </div>
        )}
      </div>
    </main>
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}
