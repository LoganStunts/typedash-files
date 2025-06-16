
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Loader2, UserCircle, Save, AlertTriangle, Image as ImageIcon, LogOut } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import Image from 'next/image';

const genericAvatars = [
  { id: 'avatar1', src: 'https://placehold.co/100x100/64B5F6/FFFFFF.png', alt: 'Blue Avatar', hint: 'abstract geometric' },
  { id: 'avatar2', src: 'https://placehold.co/100x100/FFB74D/333333.png', alt: 'Orange Avatar', hint: 'abstract pattern' },
  { id: 'avatar3', src: 'https://placehold.co/100x100/81C784/FFFFFF.png', alt: 'Green Avatar', hint: 'nature leaf' },
  { id: 'avatar4', src: 'https://placehold.co/100x100/E57373/FFFFFF.png', alt: 'Red Avatar', hint: 'abstract shape' },
  { id: 'avatar5', src: 'https://placehold.co/100x100/90A4AE/FFFFFF.png', alt: 'Grey Avatar', hint: 'minimalist texture' },
];

export default function ProfilePage() {
  const { 
    currentUser, 
    updateUserProfile, 
    loading: authLoading, 
    isFirebaseConfigured,
    isGuest,
    guestName: currentGuestName,
    updateGuestName,
    signOutGuest
  } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState(""); 
  const [editableGuestName, setEditableGuestName] = useState(currentGuestName || "Guest");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isGuest) {
      setEditableGuestName(currentGuestName || "Guest");
      setPhotoURL(genericAvatars[0].src); // Default avatar for guests
    } else if (currentUser) {
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || genericAvatars[0].src);
    } else if (!authLoading && !isFirebaseConfigured) {
      setDisplayName("User (Firebase N/A)");
      setPhotoURL(genericAvatars[0].src);
    } else {
      setPhotoURL(genericAvatars[0].src);
    }
  }, [currentUser, authLoading, isFirebaseConfigured, isGuest, currentGuestName]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) { // Guest name update
      setIsLoading(true);
      try {
        updateGuestName(editableGuestName);
        toast({ title: "Guest Name Updated", description: `Your guest name is now ${editableGuestName || "Guest"}.` });
      } catch (error: any) {
        toast({ title: "Update Failed", description: error.message || "Could not update guest name.", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
      return;
    }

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
  
  const handleEndGuestSession = () => {
    signOutGuest();
    router.push("/"); // Redirect to home, which should show auth choice dialog
    toast({ title: "Guest Session Ended"});
  };

  if (authLoading && !isGuest) { // Only show main loader if not already determined as guest
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

  // Redirect non-guest users to login if Firebase is configured but no currentUser
  if (!isGuest && !currentUser && !authLoading && isFirebaseConfigured) {
     router.push("/login");
     return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
          <p>Redirecting to login...</p>
          <Loader2 className="h-8 w-8 animate-spin text-primary mt-2" />
        </main>
     );
  }

  const effectiveDisplayName = isGuest ? (editableGuestName || "Guest") : (currentUser?.displayName || displayName || "User");
  const currentAvatarSrc = isGuest ? genericAvatars[0].src : (photoURL || genericAvatars[0].src);
  const effectiveEmail = currentUser?.email || (isGuest ? "N/A (Guest)" : "Not logged in");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="text-center">
          <Avatar className="h-24 w-24 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
            <AvatarImage src={currentAvatarSrc} alt={effectiveDisplayName} data-ai-hint={isGuest ? "guest avatar" : "profile large"} />
            <AvatarFallback className="text-3xl">
              {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-3xl font-headline text-primary">{isGuest ? "Guest Profile" : "Your Profile"}</CardTitle>
          <CardDescription>{isGuest ? "Manage your guest session." : "Manage your account details."}</CardDescription>
        </CardHeader>
        <CardContent>
          {!isFirebaseConfigured && !isGuest && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive text-destructive text-sm rounded-md flex items-start space-x-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Firebase Not Configured</p>
                <p>Profile features are limited. Changes cannot be saved, and displayed information may be placeholder data. Developers: Please ensure your Firebase environment variables are correctly set.</p>
              </div>
            </div>
          )}
          <form onSubmit={handleProfileUpdate} className="space-y-6">
            {!isGuest && (
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={effectiveEmail} disabled className="bg-muted/50" />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="displayName">{isGuest ? "Guest Name" : "Display Name"}</Label>
              <Input
                id="displayName"
                type="text"
                value={isGuest ? editableGuestName : displayName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => isGuest ? setEditableGuestName(e.target.value) : setDisplayName(e.target.value)}
                placeholder={isGuest ? "Guest" : "Your Name"}
                disabled={isLoading || (!isFirebaseConfigured && !currentUser && !isGuest)}
              />
            </div>
            
            {!isGuest && (
              <div className="space-y-2">
                <Label>Profile Picture</Label>
                <RadioGroup 
                  value={photoURL} 
                  onValueChange={(value) => setPhotoURL(value)}
                  className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3 pt-2"
                  aria-label="Select profile picture"
                  disabled={isLoading || (!isFirebaseConfigured && !currentUser)}
                >
                  {genericAvatars.map((avatar) => (
                    <Label 
                      key={avatar.id}
                      htmlFor={avatar.id}
                      className={`relative flex flex-col items-center justify-center rounded-md border-2 p-1 cursor-pointer transition-all
                                  ${photoURL === avatar.src ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50'}
                                  ${((!isFirebaseConfigured && !currentUser) || isLoading) ? 'opacity-50 cursor-not-allowed' : ''}
                                `}
                    >
                      <RadioGroupItem value={avatar.src} id={avatar.id} className="sr-only" />
                      <Image 
                        src={avatar.src} 
                        alt={avatar.alt} 
                        width={80} 
                        height={80} 
                        className="rounded aspect-square object-cover"
                        data-ai-hint={avatar.hint}
                      />
                    </Label>
                  ))}
                </RadioGroup>
                <p className="text-xs text-muted-foreground">
                  Select a generic avatar. Custom uploads can be added later.
                </p>
              </div>
            )}

            <div className="flex justify-center">
              <Button 
                type="submit" 
                size="sm"
                className="bg-primary hover:bg-primary/90" 
                disabled={isLoading || (!isFirebaseConfigured && !currentUser && !isGuest)}
              >
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                {isGuest ? "Update Guest Name" : "Save Changes"}
              </Button>
            </div>
          </form>

          {isGuest && (
            <div className="mt-6 space-y-2 flex flex-col items-center">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => router.push('/signup')}
              >
                Sign Up to Save Progress Online
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={handleEndGuestSession}
              >
                <LogOut className="mr-2 h-4 w-4" /> End Guest Session
              </Button>
            </div>
          )}

        </CardContent>
        <CardFooter className="flex-col items-center pt-6">
            <Button asChild variant="outline" size="sm">
                <Link href="/">Back to TypeDash</Link>
            </Button>
             {!isGuest && isFirebaseConfigured && currentUser && (
                <p className="mt-4 text-xs text-muted-foreground">
                    To add custom image uploads, Firebase Storage setup is required.
                </p>
             )}
        </CardFooter>
      </Card>
    </main>
  );
}
