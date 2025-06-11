
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Loader2, UserCircle, Image as ImageIcon, Save, AlertTriangle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";

export default function ProfilePage() {
  const { currentUser, updateUserProfile, loading: authLoading, isFirebaseConfigured } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || "");
    } else if (!authLoading && !isFirebaseConfigured) {
      // If not loading, not configured, and no current user, set placeholders
      setDisplayName("Guest User");
      setPhotoURL("");
    }
  }, [currentUser, authLoading, isFirebaseConfigured]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseConfigured) {
       toast({ title: "Firebase Not Configured", description: "Profile cannot be updated. Please check Firebase setup.", variant: "destructive" });
       return;
    }
    if (!currentUser || !updateUserProfile) {
      toast({ title: "Error", description: "Not logged in or update function unavailable.", variant: "destructive" });
      return;
    }
    setIsLoading(true);
    try {
      await updateUserProfile({ displayName, photoURL });
      toast({ title: "Profile Updated", description: "Your profile has been successfully updated." });
    } catch (error: any) {
      console.error("Profile update error:", error);
      toast({ title: "Update Failed", description: error.message || "Could not update profile.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  if (authLoading && isFirebaseConfigured) { // Only show main loader if Firebase is expected to work
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

  // If not authenticated AND Firebase IS configured, redirect to login.
  // If Firebase is NOT configured, we'll show the profile page with a warning.
  if (!currentUser && !authLoading && isFirebaseConfigured) {
     router.push("/login");
     return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
          <p>Redirecting to login...</p>
          <Loader2 className="h-8 w-8 animate-spin text-primary mt-2" />
        </main>
     );
  }

  const effectiveDisplayName = currentUser?.displayName || displayName || "User";
  const effectivePhotoURL = currentUser?.photoURL || photoURL;
  const effectiveEmail = currentUser?.email || "Not logged in";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <Avatar className="h-24 w-24 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
            <AvatarImage src={effectivePhotoURL || undefined} alt={effectiveDisplayName} data-ai-hint="profile large" />
            <AvatarFallback className="text-3xl">
              {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-3xl font-headline text-primary">Your Profile</CardTitle>
          <CardDescription>Manage your account details.</CardDescription>
        </CardHeader>
        <CardContent>
          {!isFirebaseConfigured && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive text-destructive text-sm rounded-md flex items-start space-x-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Firebase Not Configured</p>
                <p>Profile features are limited. Changes cannot be saved, and displayed information may be placeholder data. Developers: Please ensure your Firebase environment variables are correctly set.</p>
              </div>
            </div>
          )}
          <form onSubmit={handleProfileUpdate} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={effectiveEmail} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your Name"
                disabled={!isFirebaseConfigured && !currentUser}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="photoURL">Profile Picture URL</Label>
              <Input
                id="photoURL"
                type="url"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://example.com/your-image.png"
                disabled={!isFirebaseConfigured && !currentUser}
              />
              <p className="text-xs text-muted-foreground">
                Paste a URL to an image. Actual file upload can be added later.
              </p>
            </div>
            <Button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary/90" 
              disabled={isLoading || (!isFirebaseConfigured && !!currentUser) || (!isFirebaseConfigured && !currentUser)}
            >
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex-col items-center pt-6">
            <Button asChild variant="outline" className="w-full">
                <Link href="/">Back to TypeDash</Link>
            </Button>
             {isFirebaseConfigured && (
                <p className="mt-4 text-xs text-muted-foreground">
                    Actual file uploads for profile pictures require Firebase Storage setup.
                </p>
             )}
        </CardFooter>
      </Card>
    </main>
  );
}
