
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Loader2, UserCircle, Image as ImageIcon, Save } from "lucide-react";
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
    }
  }, [currentUser]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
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

  if (authLoading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

  if (!currentUser && !authLoading) {
     router.push("/login"); // Redirect to login if not authenticated and not loading
     return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
          <p>Redirecting to login...</p>
          <Loader2 className="h-8 w-8 animate-spin text-primary mt-2" />
        </main>
     );
  }
  
  if (!isFirebaseConfigured) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Profile Unavailable</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-destructive">Firebase is not configured. Profile features are disabled.</p>
            <p className="text-sm text-muted-foreground mt-2">Developers: Please check your Firebase environment variables.</p>
             <Button asChild className="mt-4 w-full">
                <Link href="/">Go to Homepage</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }


  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <Avatar className="h-24 w-24 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
            <AvatarImage src={currentUser?.photoURL || undefined} alt={currentUser?.displayName || "User"} data-ai-hint="profile large" />
            <AvatarFallback className="text-3xl">
              {currentUser?.displayName ? currentUser.displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-3xl font-headline text-primary">Your Profile</CardTitle>
          <CardDescription>Manage your account details.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileUpdate} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={currentUser?.email || ""} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your Name"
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
              />
              <p className="text-xs text-muted-foreground">
                Paste a URL to an image. Actual file upload can be added later.
              </p>
            </div>
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex-col items-center pt-6">
            <Button asChild variant="outline" className="w-full">
                <Link href="/">Back to TypeDash</Link>
            </Button>
             <p className="mt-4 text-xs text-muted-foreground">
                Actual file uploads for profile pictures require Firebase Storage setup.
             </p>
        </CardFooter>
      </Card>
    </main>
  );
}
