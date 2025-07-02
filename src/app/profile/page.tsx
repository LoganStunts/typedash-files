
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Loader2, UserCircle, Save, AlertTriangle, Image as ImageIconLucide, LogOut, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import Image from 'next/image';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { deleteUserScores, clearLocalScores } from "@/services/scoreService";
import LoginDialog from "@/components/LoginDialog";
import SignupDialog from "@/components/SignupDialog";
import { Separator } from "@/components/ui/separator";

const genericAvatars = [
  { id: 'avatar_1', src: 'https://placehold.co/100x100.png', alt: 'Illustrated portrait of a person', hint: 'man portrait' },
  { id: 'emoji_avatar_2', src: 'https://placehold.co/100x100/FFFF00/000000.png', alt: 'Laughing Face Avatar', hint: 'emoji laughing' },
  { id: 'emoji_avatar_3', src: 'https://placehold.co/100x100/FFFF00/000000.png', alt: 'Winking Face Avatar', hint: 'emoji wink' },
  { id: 'emoji_avatar_4', src: 'https://placehold.co/100x100/FFFF00/000000.png', alt: 'Heart Eyes Face Avatar', hint: 'emoji love' },
  { id: 'emoji_avatar_5', src: 'https://placehold.co/100x100/FFFF00/000000.png', alt: 'Cool Face Avatar', hint: 'emoji cool' },
  { id: 'emoji_avatar_6', src: 'https://placehold.co/100x100/FFFF00/000000.png', alt: 'Thinking Face Avatar', hint: 'emoji thinking' },
  { id: 'emoji_avatar_7', src: 'https://placehold.co/100x100/ADD8E6/000000.png', alt: 'Sad Face Avatar', hint: 'emoji sad' }, // Light blue for sad
  { id: 'emoji_avatar_8', src: 'https://placehold.co/100x100/FF0000/FFFFFF.png', alt: 'Angry Face Avatar', hint: 'emoji angry' }, // Red for angry
  { id: 'emoji_avatar_9', src: 'https://placehold.co/100x100/FFA500/000000.png', alt: 'Surprised Face Avatar', hint: 'emoji surprised' }, // Orange for surprised
  { id: 'emoji_avatar_10', src: 'https://placehold.co/100x100/808080/FFFFFF.png', alt: 'Neutral Face Avatar', hint: 'emoji neutral' }, // Grey for neutral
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
    deleteCurrentUser,
    updateGuestName,
    updateGuestAvatarUrl,
    signOutGuest
  } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState(""); 
  
  const [editableGuestName, setEditableGuestName] = useState(currentGuestName || "Guest");
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isResetScoresDialogOpen, setIsResetScoresDialogOpen] = useState(false);
  const [isGuestAvatarDialogOpen, setIsGuestAvatarDialogOpen] = useState(false);
  const [hasSocialProfilePicture, setHasSocialProfilePicture] = useState(false);
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);


  useEffect(() => {
    if (isGuest) {
      setEditableGuestName(currentGuestName || "Guest");
    } else if (currentUser) {
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || DEFAULT_GUEST_AVATAR_URL);
      
      const providerId = currentUser.providerData[0]?.providerId;
      const hasSocialPic = (providerId === 'google.com' || providerId === 'facebook.com') && !!currentUser.photoURL;
      setHasSocialProfilePicture(hasSocialPic);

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
        toast({ title: "Guest Profile Updated", description: `Your guest name is now ${editableGuestName || "Guest"}.` });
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

  const handleResetLocalScores = async () => {
    setIsLoading(true);
    try {
        await clearLocalScores();
        toast({ title: "Local Scores Reset", description: "Your scores on this device have been cleared." });
    } catch (error: any) {
        toast({ title: "Reset Failed", description: "Could not reset local scores.", variant: "destructive" });
    } finally {
        setIsLoading(false);
        setIsResetScoresDialogOpen(false);
    }
  };
  
  const handleAccountDeletion = async () => {
    setIsDeleting(true);
    if (!currentUser) {
        toast({ title: "Error", description: "No user logged in.", variant: "destructive" });
        setIsDeleting(false);
        return;
    }
    try {
        await deleteUserScores(currentUser.uid);
        await deleteCurrentUser();
        toast({ title: "Account Deleted", description: "Your account and all associated data have been deleted." });
        router.push("/");
    } catch (error: any) {
        console.error("Account deletion error:", error);
        toast({ title: "Deletion Failed", description: error.message || "Could not delete account.", variant: "destructive" });
    } finally {
        setIsDeleting(false);
        setIsDeleteDialogOpen(false);
    }
  };

  const handleBackgroundClick = (e: React.MouseEvent<HTMLElement>) => {
    // Only navigate if the click is on the main background, not the card itself
    if (e.target === e.currentTarget) {
        router.push('/');
    }
  };

  if (authLoading && !isGuest) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </main>
    );
  }

  if (!isGuest && !currentUser && !authLoading && isFirebaseConfigured) {
     router.push("/");
     return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
          <p>Redirecting...</p>
          <Loader2 className="h-8 w-8 animate-spin text-primary mt-2" />
        </main>
     );
  }

  const effectiveDisplayName = isGuest ? (editableGuestName || "Guest") : (currentUser?.displayName || displayName || "User");
  const currentAvatarSrc = isGuest ? (guestAvatarUrl || DEFAULT_GUEST_AVATAR_URL) : (photoURL || DEFAULT_GUEST_AVATAR_URL);
  const effectiveEmail = currentUser?.email || (isGuest ? "N/A (Guest)" : "Not logged in");

  return (
    <>
    <main 
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
      onClick={isGuest ? handleBackgroundClick : undefined}
    >
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="text-center">
          {isGuest ? (
            <button
              type="button"
              onClick={() => setIsGuestAvatarDialogOpen(true)}
              className="mx-auto mb-4 rounded-full ring-2 ring-primary ring-offset-2 ring-offset-background focus:outline-none focus:ring-4 hover:opacity-80 transition-opacity"
              aria-label="Change guest avatar"
              disabled={isLoading}
            >
              <Avatar className="h-24 w-24 pointer-events-none">
                <AvatarImage src={currentAvatarSrc} alt={effectiveDisplayName} data-ai-hint={genericAvatars.find(a => a.src === currentAvatarSrc)?.hint || "guest avatar large"} />
                <AvatarFallback className="text-3xl">
                  {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
                </AvatarFallback>
              </Avatar>
            </button>
          ) : (
            <Avatar className="h-24 w-24 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
              <AvatarImage src={currentAvatarSrc} alt={effectiveDisplayName} data-ai-hint={genericAvatars.find(a => a.src === currentAvatarSrc)?.hint || "profile large"} />
              <AvatarFallback className="text-3xl">
                {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-12 w-12" />}
              </AvatarFallback>
            </Avatar>
          )}
          <CardTitle className="text-3xl font-headline text-primary">{isGuest ? "Guest Profile" : "Your Profile"}</CardTitle>
          <CardDescription>{isGuest ? "Manage your guest session. Click your avatar to change it." : "Manage your account details."}</CardDescription>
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
            
            {!isGuest && (
              <div className="space-y-2">
                <Label>Profile Picture</Label>
                <RadioGroup 
                  value={photoURL || DEFAULT_GUEST_AVATAR_URL} 
                  onValueChange={(value) => setPhotoURL(value)}
                  className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-3 pt-2"
                  aria-label="Select profile picture"
                  disabled={isLoading || (!isFirebaseConfigured && !currentUser) || hasSocialProfilePicture}
                >
                  {genericAvatars.map((avatar) => (
                    <Label 
                      key={avatar.id}
                      htmlFor={avatar.id}
                      className={cn(
                        "relative flex flex-col items-center justify-center rounded-full border-2 p-1 cursor-pointer transition-all",
                        photoURL === avatar.src ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50',
                        ((!isFirebaseConfigured && !currentUser) || isLoading || hasSocialProfilePicture) ? 'opacity-50 cursor-not-allowed' : ''
                      )}
                    >
                      <RadioGroupItem value={avatar.src} id={avatar.id} className="sr-only" />
                      <Image 
                        src={avatar.src} 
                        alt={avatar.alt} 
                        width={80} 
                        height={80} 
                        className="rounded-full aspect-square object-cover"
                        data-ai-hint={avatar.hint}
                      />
                    </Label>
                  ))}
                </RadioGroup>
                {hasSocialProfilePicture ? (
                   <p className="text-xs text-muted-foreground">
                    Your profile picture is automatically synced from your social media account and cannot be changed here.
                   </p>
                ) : (
                   <p className="text-xs text-muted-foreground">
                    Email/password accounts can choose a preset avatar.
                   </p>
                )}
              </div>
            )}
             {isGuest && (
                <p className="text-xs text-muted-foreground text-center">
                  Click your avatar above to change it. Your choice is saved for this session.
                </p>
            )}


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
            <div className="mt-8 text-center space-y-3">
               <Separator />
               <p className="text-sm text-muted-foreground pt-2">Ready to save your progress online?</p>
               <div className="flex justify-center gap-2">
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={() => setIsLoginDialogOpen(true)}
                >
                  Log In
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsSignupDialogOpen(true)}
                >
                  Sign Up
                </Button>
              </div>
              <div className="pt-4">
                 <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={handleEndGuestSession}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> End Guest Session
                  </Button>
              </div>
            </div>
          )}

            <Separator className="my-6" />
            <div className="space-y-4 rounded-lg border border-destructive/50 p-4">
              <h3 className="font-semibold text-destructive">Danger Zone</h3>
              <p className="text-xs text-muted-foreground">
                These actions are irreversible. Please be certain before proceeding.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive/10"
                  onClick={() => setIsResetScoresDialogOpen(true)}
                  disabled={isLoading}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Reset Local Scores
                </Button>
                {!isGuest && isFirebaseConfigured && currentUser && (
                  <Button
                    variant="destructive"
                    onClick={() => setIsDeleteDialogOpen(true)}
                    disabled={isDeleting || isLoading}
                  >
                    {isDeleting ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Delete Account
                  </Button>
                )}
              </div>
            </div>
            
        </CardContent>
        <CardFooter className="flex-col items-center pt-6">
            <Button asChild variant="outline" size="sm">
                <Link href="/">Back to TypeDash</Link>
            </Button>
             {!isGuest && isFirebaseConfigured && currentUser && (
                <p className="mt-4 text-xs text-muted-foreground">
                    Avatars are currently emoji-themed placeholders.
                </p>
             )}
        </CardFooter>
      </Card>
    </main>

    <LoginDialog
        isOpen={isLoginDialogOpen}
        onOpenChange={setIsLoginDialogOpen}
        onSwitchToSignup={() => { setIsLoginDialogOpen(false); setIsSignupDialogOpen(true); }}
        onGuestContinue={() => setIsLoginDialogOpen(false)}
    />
    <SignupDialog
        isOpen={isSignupDialogOpen}
        onOpenChange={setIsSignupDialogOpen}
        onSwitchToLogin={() => { setIsSignupDialogOpen(false); setIsLoginDialogOpen(true); }}
        onGuestContinue={() => setIsSignupDialogOpen(false)}
    />
    
    <AlertDialog open={isResetScoresDialogOpen} onOpenChange={setIsResetScoresDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete all of your locally stored scores from this device. Online scores will not be affected.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleResetLocalScores} className={buttonVariants({ variant: "destructive" })}>
            Yes, reset scores
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Account?</AlertDialogTitle>
          <AlertDialogDescription>
            This action is permanent and cannot be undone. This will delete your account and all of your online scores. Are you sure you want to continue?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleAccountDeletion} disabled={isDeleting} className={buttonVariants({ variant: "destructive" })}>
            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Yes, delete my account
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    {isGuest && (
        <Dialog open={isGuestAvatarDialogOpen} onOpenChange={setIsGuestAvatarDialogOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Choose Your Guest Avatar</DialogTitle>
              <DialogDescription>Select an emoji-themed avatar for your guest session.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 p-4 max-h-[60vh] overflow-y-auto">
              {genericAvatars.map((avatar) => (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => {
                    updateGuestAvatarUrl(avatar.src);
                    setIsGuestAvatarDialogOpen(false);
                  }}
                  className={`relative flex flex-col items-center justify-center rounded-full border-2 p-1 cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-primary
                              ${(guestAvatarUrl || DEFAULT_GUEST_AVATAR_URL) === avatar.src ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50'}
                            `}
                  aria-label={`Select avatar ${avatar.alt}`}
                >
                  <Image
                    src={avatar.src}
                    alt={avatar.alt}
                    width={80}
                    height={80}
                    className="rounded-full aspect-square object-cover pointer-events-none"
                    data-ai-hint={avatar.hint}
                  />
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
