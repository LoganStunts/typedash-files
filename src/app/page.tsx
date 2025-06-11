
"use client";

import { useState } from "react";
import TypingTest from "@/components/typing-test";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, UserCircle, Trophy } from "lucide-react";
import ScoreboardDialog from "@/components/ScoreboardDialog";

export default function Home() {
  const { currentUser, logout, loading } = useAuth();
  const router = useRouter();
  const [isScoreboardOpen, setIsScoreboardOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      router.push("/login"); // Redirect to login after logout
    } catch (error) {
      console.error("Failed to log out", error);
      // Optionally show a toast message for logout failure
    }
  };

  return (
    <>
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10 flex items-center gap-2 sm:gap-4">
        {currentUser && (
           <Button 
              onClick={() => setIsScoreboardOpen(true)} 
              variant="ghost" 
              size="sm"
              className="hidden sm:inline-flex text-muted-foreground hover:text-primary"
              title="View Scoreboard"
            >
              <Trophy className="h-5 w-5" />
           </Button>
        )}
        {!loading && currentUser ? (
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-sm text-muted-foreground hidden sm:inline">
              <UserCircle className="inline mr-1 h-4 w-4" />
              {currentUser.email}
            </span>
             <Button variant="outline" size="sm" onClick={handleLogout} className="text-primary border-primary hover:bg-primary/10">
              <LogOut className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        ) : !loading && (
          <div className="flex gap-2 sm:gap-4">
            <Button asChild variant="default" size="sm" className="bg-primary hover:bg-primary/90">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
              <Link href="/signup">Sign Up</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="w-full max-w-3xl space-y-6 sm:space-y-8 text-center">
        <header>
          <h1 className="text-5xl sm:text-6xl font-bold font-headline text-primary drop-shadow-sm">
            TypeDash
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Sharpen Your Keystrokes, Master Your Speed.
          </p>
        </header>

        {/* Central Scoreboard button: Show if logged in OR if Firebase is not configured (local play mode) */}
        { (currentUser || (process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim() === "")) && (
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
        )}
         {/* Show central scoreboard button also if Firebase is configured but user is not logged in, it makes sense to view scores */}
         { !currentUser && process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim() !== "" && (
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
         )}


        <TypingTest /> {/* TypingTest is now always rendered here */}
        
        {/* Prompt to login/signup, shown only if not loading, not logged in, AND Firebase is configured */}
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
         {/* Placeholder for content while auth is loading, if needed (currently minimal) */}
         {loading && !currentUser && (
          <div className="mt-8 p-6">
            {/* Minimal content or loader if TypingTest itself doesn't cover loading state sufficiently */}
          </div>
        )}
      </div>
    </main>
    <ScoreboardDialog isOpen={isScoreboardOpen} onOpenChange={setIsScoreboardOpen} />
    </>
  );
}
