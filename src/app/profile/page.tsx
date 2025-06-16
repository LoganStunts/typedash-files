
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
  { id: 'avatar_female_1', src: 'https://placehold.co/100x100/E9D8A6/2A2A2A.png', alt: 'Female character avatar, option 1', hint: 'woman portrait' },
  { id: 'avatar_male_1',   src: 'https://placehold.co/100x100/A6B0E9/FEFEFE.png', alt: 'Male character avatar, option 1',   hint: 'man portrait' },
  { id: 'avatar_nb_1',     src: 'https://placehold.co/100x100/A6E9B4/2A2A2A.png', alt: 'Non-binary character avatar, option 1', hint: 'person neutral' },
  { id: 'avatar_female_2', src: 'https://placehold.co/100x100/E9A6B0/FEFEFE.png', alt: 'Female character avatar, option 2', hint: 'woman face' },
  { id: 'avatar_male_2',   src: 'https://placehold.co/100x100/B0A6E9/2A2A2A.png', alt: 'Male character avatar, option 2',   hint: 'man face' },
  { id: 'avatar_diverse_1',src: 'https://placehold.co/100x100/C0C0C0/333333.png', alt: 'Avatar representing diverse background', hint: 'person smiling' },
];
const DEFAULT_GUEST_AVATAR_URL = genericAvatars[0].src;

export default function ProfilePage() {
  const { 
    currentUser, 
    updateUserProfile, 
    loading: authLoading, 
    isFirebaseConfigured,
    isGuest,
    guestName: currentGuestName,
    guestAvatarUrl,
    updateGuestName,
    updateGuestAvatarUrl,
    signOutGuest
  } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  // State for authenticated user's profile
  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState(""); 
  
  // State for guest's editable name (avatar is handled by context)
  const [editableGuestName, setEditableGuestName] = useState(currentGuestName || "Guest");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isGuest) {
      setEditableGuestName(currentGuestName || "Guest");
      // Guest avatar is directly from context: guestAvatarUrl
    } else if (currentUser) {
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || DEFAULT_GUEST_AVATAR_URL);
    } else if (!authLoading && !isFirebaseConfigured) {
      setDisplayName("User (Firebase N/A)");
      setPhotoURL(DEFAULT_GUEST_AVATAR_URL);
    }
  }, [currentUser, authLoading, isFirebaseConfigured, isGuest, currentGuestName]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    if (isGuest) { 
      try {
        updateGuestName(editableGuestName);
        // Guest avatar is updated directly via RadioGroup's onValueChange
        toast({ title: "Guest Profile Updated", description: `Your guest name is now ${editableGuestName || "Guest"}. Avatar selection saved.` });
      } catch (error: any) {
        toast({ title: "Update Failed", description: error.message || "Could not update guest profile.", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!isFirebaseConfigured || !currentUser || !updateUserProfile) {
       toast({ title: "Error", description: "Profile cannot be updated. Ensure you are logged in and Firebase is configured.", variant: "destructive" });
       setIsLoading(false);
       return;
    }
    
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
    router.push("/"); 
    toast({ title: "Guest Session Ended"});
  };

  if (authLoading && !isGuest) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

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
  const currentAvatarSrc = isGuest ? (guestAvatarUrl || DEFAULT_GUEST_AVATAR_URL) : (photoURL || DEFAULT_GUEST_AVATAR_URL);
  const effectiveEmail = currentUser?.email || (isGuest ? "N/A (Guest)" : "Not logged in");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="text-center">
          <Avatar className="h-24 w-24 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
            <AvatarImage src={currentAvatarSrc} alt={effectiveDisplayName} data-ai-hint={isGuest ? (genericAvatars.find(a => a.src === currentAvatarSrc)?.hint || "guest avatar large") : (genericAvatars.find(a => a.src === currentAvatarSrc)?.hint || "profile large")} />
            <AvatarFallback className="text-3xl">
              {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-3xl font-headline text-primary">{isGuest ? "Guest Profile" : "Your Profile"}</CardTitle>
          <CardDescription>{isGuest ? "Manage your guest session and appearance." : "Manage your account details."}</CardDescription>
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
                disabled={isLoading || (!isFirebaseConfigured && !isGuest && !currentUser)}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Profile Picture</Label>
              <RadioGroup 
                value={currentAvatarSrc} 
                onValueChange={(value) => {
                  if (isGuest) {
                    updateGuestAvatarUrl(value);
                  } else {
                    setPhotoURL(value);
                  }
                }}
                className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3 pt-2"
                aria-label="Select profile picture"
                disabled={isLoading || (!isFirebaseConfigured && !isGuest && !currentUser)}
              >
                {genericAvatars.map((avatar) => (
                  <Label 
                    key={avatar.id}
                    htmlFor={avatar.id}
                    className={`relative flex flex-col items-center justify-center rounded-md border-2 p-1 cursor-pointer transition-all
                                ${currentAvatarSrc === avatar.src ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50'}
                                ${((!isFirebaseConfigured && !isGuest && !currentUser) || isLoading) ? 'opacity-50 cursor-not-allowed' : ''}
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
                Select an avatar. {isGuest ? "Your choice is saved for this session." : "This selection uses placeholders."}
              </p>
            </div>

            <div className="flex justify-center">
              <Button 
                type="submit" 
                size="sm"
                className="bg-primary hover:bg-primary/90" 
                disabled={isLoading || (!isFirebaseConfigured && !isGuest && !currentUser && !isGuest)}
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
                    Avatars are currently placeholders. Custom uploads can be added with Firebase Storage.
                </p>
             )}
        </CardFooter>
      </Card>
    </main>
  );
}

    