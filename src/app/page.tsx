
"use client";

import { useState } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Trophy, Sun, Moon, Laptop, AlertTriangle } from "lucide-react";
import ScoreboardDialog from "@/components/ScoreboardDialog";
import { useTheme } from "@/context/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import UserProfileAvatar from "@/components/UserProfileAvatar";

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
  const { currentUser, logout, loading, isFirebaseConfigured } = useAuth();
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
      
      <div className="w-full flex justify-between items-center p-3 sm:p-4 absolute top-0 left-0 right-0">
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Profile Avatar always visible, links to profile page */}
          { !loading && <UserProfileAvatar currentUser={currentUser} /> }
        </div>
        
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeSwitcher />
          {currentUser && isFirebaseConfigured && (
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
            <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
              <LogOut className="h-4 w-4 md:mr-2" />
              <span className="hidden md:inline">Logout</span>
            </Button>
          ) : !loading && !currentUser && isFirebaseConfigured ? (
            <div className="flex gap-1 sm:gap-2">
              <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          ) : null }
          {/* If Firebase is not configured, the login/signup buttons won't show, which is fine. 
              The profile page will handle explaining the limited functionality. */}
        </div>
      </div>
      
      <div className="w-full max-w-3xl space-y-6 sm:space-y-8 text-center mt-20 sm:mt-24"> {/* Increased top margin slightly */}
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
            // Button is available, but scoreboard might show error if Firebase is down.
          >
            <Trophy className="mr-2 h-5 w-5" /> View Scoreboard
          </Button>
        </div>

        <TypingTest />
        
        { !loading && !currentUser && isFirebaseConfigured && (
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
