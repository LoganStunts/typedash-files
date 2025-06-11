
"use client";

import { useState } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserCircle, Trophy, Sun, Moon, Laptop } from "lucide-react";
import ScoreboardDialog from "@/components/ScoreboardDialog";
import { useTheme } from "@/context/ThemeContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import TypeDashLogoIcon from '@/components/icons/TypeDashLogoIcon';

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
  const { currentUser, logout, loading } = useAuth();
  const router = useRouter();
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);

  const handleLogout = async () => {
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
      
      {/* Top Navigation Bar */}
      <div className="w-full fixed top-0 left-0 right-0 z-20 p-3 sm:p-4 flex justify-between items-center bg-background/80 backdrop-blur-sm shadow-sm border-b border-border">
        {/* Left: Logo */}
        <div>
          <TypeDashLogoIcon className="h-10 w-auto sm:h-12" />
        </div>

        {/* Right: Actions (Theme Switcher, Scoreboard, Auth) */}
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeSwitcher />
          {currentUser && (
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
          {!loading && currentUser ? (
            <div className="flex items-center gap-1 sm:gap-2">
              <span className="text-sm text-muted-foreground hidden md:flex items-center"> {/* Changed sm:inline to md:flex and added items-center */}
                <UserCircle className="inline mr-1 h-4 w-4" />
                {currentUser.email}
              </span>
               <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
                <LogOut className="h-4 w-4 md:mr-2" /> {/* Changed sm:mr-2 to md:mr-2 */}
                <span className="hidden md:inline">Logout</span> {/* Changed sm:inline to md:inline */}
              </Button>
            </div>
          ) : !loading && (
            <div className="flex gap-1 sm:gap-2">
              <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                <Link href="/signup">Sign Up</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
      
      {/* Main Content Area - Pushed down to account for fixed top bar */}
      <div className="w-full max-w-3xl space-y-6 sm:space-y-8 text-center mt-24 sm:mt-28"> {/* Increased top margin */}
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
          >
            <Trophy className="mr-2 h-5 w-5" /> View Scoreboard
          </Button>
        </div>

        <TypingTest />
        
        { !loading && !currentUser && process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim() !== "" && (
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
