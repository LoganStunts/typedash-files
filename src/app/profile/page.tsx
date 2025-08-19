
"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { Loader2, UserCircle, Save, AlertTriangle, LogOut, TrendingUp, BarChart, Smile, Share2, Copy, Check, WifiOff } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import LoginDialog from "@/components/LoginDialog";
import SignupDialog from "@/components/SignupDialog";
import { Separator } from "@/components/ui/separator";
import { validateGuestName } from "@/ai/flows/validate-guest-name-flow";
import { Skeleton } from "@/components/ui/skeleton";
import LoadingScreen from "@/components/LoadingScreen";
import { getUserScores } from "@/services/scoreService";
import type { ScoreEntry } from "@/types";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from 'recharts';
import { format } from "date-fns";


const emojiAvatars = [
  // Faces & Expressions (15)
  { id: 'emoji_1', emoji: '😀', name: 'Grinning Face' },
  { id: 'emoji_2', emoji: '😎', name: 'Smiling Face with Sunglasses' },
  { id: 'emoji_3', emoji: '🤔', name: 'Thinking Face' },
  { id: 'emoji_4', emoji: '🤯', name: 'Exploding Head' },
  { id: 'emoji_5', emoji: '🥳', name: 'Partying Face' },
  { id: 'emoji_26', emoji: '😴', name: 'Sleeping Face' },
  { id: 'emoji_27', emoji: '😇', name: 'Smiling Face with Halo' },
  { id: 'emoji_28', emoji: '😈', name: 'Smiling Face with Horns' },
  { id: 'emoji_42', emoji: '🤡', name: 'Clown Face' },
  { id: 'emoji_43', emoji: '🤠', name: 'Cowboy Hat Face' },
  { id: 'emoji_40', emoji: '🤑', name: 'Money-Mouth Face' },
  { id: 'emoji_14', emoji: '🤖', name: 'Robot' },
  { id: 'emoji_51', emoji: '😂', name: 'Face with Tears of Joy' },
  { id: 'emoji_52', emoji: '😭', name: 'Loudly Crying Face' },
  { id: 'emoji_53', emoji: '😡', name: 'Enraged Face' },

  // Animals (15)
  { id: 'emoji_6', emoji: '🦊', name: 'Fox' },
  { id: 'emoji_7', emoji: '🦄', name: 'Unicorn' },
  { id: 'emoji_8', emoji: '🐙', name: 'Octopus' },
  { id: 'emoji_9', emoji: '🦖', name: 'T-Rex' },
  { id: 'emoji_10', emoji: '🐳', name: 'Whale' },
  { id: 'emoji_29', emoji: '🦉', name: 'Owl' },
  { id: 'emoji_30', emoji: '🦋', name: 'Butterfly' },
  { id: 'emoji_31', emoji: '🐢', name: 'Turtle' },
  { id: 'emoji_39', emoji: '🐧', name: 'Penguin' },
  { id: 'emoji_44', emoji: '🦁', name: 'Lion' },
  { id: 'emoji_46', emoji: '🐸', name: 'Frog' },
  { id: 'emoji_32', emoji: '🐶', name: 'Dog Face' },
  { id: 'emoji_36', emoji: '🐱', name: 'Cat Face' },
  { id: 'emoji_54', emoji: '🐻', name: 'Bear' },
  { id: 'emoji_45', emoji: '🐔', name: 'Chicken' },

  // Food & Fun (15)
  { id: 'emoji_20', emoji: '🍕', name: 'Pizza' },
  { id: 'emoji_25', emoji: '🥑', name: 'Avocado' },
  { id: 'emoji_47', emoji: '🍔', name: 'Hamburger' },
  { id: 'emoji_48', emoji: '🍒', name: 'Cherries' },
  { id: 'emoji_19', emoji: '🎉', name: 'Party Popper' },
  { id: 'emoji_21', emoji: '🎮', name: 'Video Game' },
  { id: 'emoji_37', emoji: '👻', name: 'Ghost' },
  { id: 'emoji_41', emoji: '❤️', name: 'Red Heart' },
  { id: 'emoji_18', emoji: '🎹', name: 'Musical Keyboard' },
  { id: 'emoji_33', emoji: '🎨', name: 'Artist Palette' },
  { id: 'emoji_17', emoji: '🎯', name: 'Target' },
  { id: 'emoji_55', emoji: '🍦', name: 'Soft Ice Cream' },
  { id: 'emoji_56', emoji: '🎂', name: 'Birthday Cake' },
  { id: 'emoji_57', emoji: '🎲', name: 'Game Die' },
  { id: 'emoji_58', emoji: '🎸', name: 'Guitar' },

  // Objects & Symbols (15)
  { id: 'emoji_11', emoji: '🚀', name: 'Rocket' },
  { id: 'emoji_12', emoji: '💻', name: 'Laptop' },
  { id: 'emoji_13', emoji: '💡', name: 'Light Bulb' },
  { id: 'emoji_15', emoji: '🧠', name: 'Brain' },
  { id: 'emoji_16', emoji: '⚡️', name: 'High Voltage' },
  { id: 'emoji_22', emoji: '🏆', name: 'Trophy' },
  { id: 'emoji_23', emoji: '💎', name: 'Gem Stone' },
  { id: 'emoji_24', emoji: '🔑', name: 'Key' },
  { id: 'emoji_34', emoji: '🌹', name: 'Rose' },
  { id: 'emoji_35', emoji: '🌸', name: 'Cherry Blossom' },
  { id: 'emoji_38', emoji: '👽', name: 'Alien' },
  { id: 'emoji_49', emoji: '👑', name: 'Crown' },
  { id: 'emoji_50', emoji: '🔮', name: 'Crystal Ball' },
  { id: 'emoji_59', emoji: '⭐', name: 'Star' },
  { id: 'emoji_60', emoji: '🌙', name: 'Crescent Moon' },
];


const DEFAULT_AVATAR = emojiAvatars[0].emoji;

const chartConfig = {
  wpm: {
    label: "WPM",
    color: "hsl(var(--primary))",
  },
  accuracy: {
    label: "Accuracy",
    color: "hsl(var(--accent))",
  },
} satisfies Parameters<typeof ChartContainer>[0]["config"];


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
    signOutGuest,
  } = useAuth();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState(""); 
  const [nameError, setNameError] = useState<string | null>(null);
  
  const [editableGuestName, setEditableGuestName] = useState(currentGuestName || "Guest");
  const [isLoading, setIsLoading] = useState(false);
  const [isGuestAvatarDialogOpen, setIsGuestAvatarDialogOpen] = useState(false);
  const [hasSocialProfilePicture, setHasSocialProfilePicture] = useState(false);
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);
  const [isSignupDialogOpen, setIsSignupDialogOpen] = useState(false);

  const [scoreHistory, setScoreHistory] = useState<ScoreEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const [profileUrl, setProfileUrl] = useState<string | null>(null);
  const [isLinkCopied, setIsLinkCopied] = useState(false);
  const [isOnline, setIsOnline] = useState(true);


  useEffect(() => {
    // Handle online/offline status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    if(typeof navigator !== 'undefined') {
      setIsOnline(navigator.onLine);
    }

    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    // This effect handles redirecting unauthenticated users.
    if (!authLoading && !currentUser && !isGuest) {
      router.replace('/');
    }
  }, [authLoading, currentUser, isGuest, router]);

  useEffect(() => {
    // This effect handles setting the initial state from the auth context.
    if (authLoading) return;

    if (isGuest) {
      setEditableGuestName(currentGuestName || "Guest");
      setPhotoURL(guestAvatarUrl || DEFAULT_AVATAR);
      setIsLoadingHistory(false); // No history for guests
    } else if (currentUser) {
      setDisplayName(currentUser.displayName || "");
      setPhotoURL(currentUser.photoURL || DEFAULT_AVATAR);
      
      const providerId = currentUser.providerData[0]?.providerId;
      const hasSocialPic = (providerId === 'google.com' || providerId === 'facebook.com') && !!currentUser.photoURL;
      setHasSocialProfilePicture(hasSocialPic);
      
      const fetchHistory = async () => {
        setIsLoadingHistory(true);
        // Pass online status to the service function
        const scores = await getUserScores(currentUser.uid, 15, isOnline);
        setScoreHistory(scores.reverse()); // reverse to show oldest first
        setIsLoadingHistory(false);
      }
      fetchHistory();

    } else if (!isFirebaseConfigured) {
      setDisplayName("User (Firebase N/A)");
      setPhotoURL(DEFAULT_AVATAR);
      setIsLoadingHistory(false);
    }
  }, [authLoading, currentUser, isGuest, currentGuestName, guestAvatarUrl, isFirebaseConfigured, isOnline]);

  // This separate effect now correctly handles generating the URL when the token becomes available.
  useEffect(() => {
    if (currentUser?.profileToken) {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      setProfileUrl(`${origin}/add-friend?token=${currentUser.profileToken}`);
    }
  }, [currentUser?.profileToken]);


  const handleShare = async () => {
    if (!profileUrl || !currentUser?.displayName) return;

    const shareData = {
      title: 'TypeDash Friend Request',
      text: `Add me as a friend on TypeDash!`,
      url: profileUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        // Fallback for browsers that do not support the Web Share API
        await navigator.clipboard.writeText(profileUrl);
        setIsLinkCopied(true);
        setTimeout(() => setIsLinkCopied(false), 2000);
      }
    } catch (err: any) {
      // Don't show an error if the user cancels the share dialog
      if (err.name === 'AbortError') {
        return;
      }
      console.error('Error sharing profile:', err);
      // Fallback if sharing fails for other reasons
      try {
        await navigator.clipboard.writeText(profileUrl);
        setIsLinkCopied(true);
        setTimeout(() => setIsLinkCopied(false), 2000);
      } catch (copyErr) {
        console.error('Error copying to clipboard after share failed:', copyErr);
      }
    }
  };


  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setNameError(null);

    // --- Guest Logic ---
    if (isGuest) {
       if (!isOnline) {
            setNameError("You must be online to change your guest name.");
            setIsLoading(false);
            return;
        }
      try {
        const validationResult = await validateGuestName({ name: editableGuestName });
        if (!validationResult.isValid) {
            setNameError(validationResult.reason || "Invalid guest name.");
            setIsLoading(false);
            return;
        }
        updateGuestName(editableGuestName);
        console.log("Guest name updated.");
        setIsLoading(false);
        router.push('/');
      } catch (error) {
        setNameError("An error occurred while validating the name.");
        setIsLoading(false);
      }
      return;
    }

    // --- Authenticated User Logic ---
    if (!currentUser) {
        setIsLoading(false);
        return;
    }

    try {
        // For authenticated users, we are now only updating the photoURL (avatar)
        if (isFirebaseConfigured && updateUserProfile) {
            await updateUserProfile({ photoURL });
            console.log("Profile avatar updated successfully.");
            router.push('/');
        } else {
            console.error("Profile cannot be updated. User not logged in or Firebase not configured.");
        }
    } catch (error: any) {
        console.error("Profile update error:", error);
        setNameError("An error occurred while updating the profile.");
    } finally {
        setIsLoading(false);
    }
  };

  const handleEndGuestSession = () => {
    signOutGuest();
    router.push("/"); 
  };

  const handleBackgroundClick = (e: React.MouseEvent<HTMLElement>) => {
    // Only navigate if the click is on the main background, not the card itself
    if (e.target === e.currentTarget) {
        router.push('/');
    }
  };
  
  if (authLoading) {
    return <LoadingScreen />;
  }

  const renderLoadingSkeleton = () => (
    <>
      <Skeleton className="h-36 w-36 mx-auto mb-4 rounded-full" />
      <Skeleton className="h-8 w-48 mx-auto" />
      <Skeleton className="h-4 w-64 mx-auto mt-2" />
      <div className="space-y-6 mt-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="flex justify-center">
            <Skeleton className="h-9 w-36" />
        </div>
      </div>
    </>
  );

  const chartData = scoreHistory.map(score => ({
    date: format(new Date(score.timestamp as Date), "MMM d"),
    wpm: score.wpm,
    accuracy: score.accuracy,
  }));

  const effectiveDisplayName = isGuest ? (currentGuestName || "Guest") : (currentUser?.displayName || displayName || "User");
  const currentAvatar = isGuest ? (guestAvatarUrl || DEFAULT_AVATAR) : (photoURL || DEFAULT_AVATAR);
  const isCurrentAvatarUrl = typeof currentAvatar === 'string' && currentAvatar.startsWith('http');
  const effectiveEmail = currentUser?.email || (isGuest ? "N/A (Guest)" : "Not logged in");

  return (
    <>
    <main 
      className="flex min-h-screen flex-col items-center justify-center p-4 bg-background"
      onClick={isGuest ? handleBackgroundClick : undefined}
    >
      <div className="w-full max-w-lg space-y-4">
      <Card className="shadow-xl">
        <CardHeader className="text-center">
        { (isGuest || currentUser) ? (
            isGuest ? (
            <button
              type="button"
              onClick={() => setIsGuestAvatarDialogOpen(true)}
              className="mx-auto mb-4 rounded-full ring-2 ring-primary ring-offset-2 ring-offset-background focus:outline-none focus:ring-4 hover:opacity-80 transition-opacity"
              aria-label="Change guest avatar"
              disabled={isLoading}
            >
              <Avatar className="h-36 w-36 pointer-events-none">
                 <AvatarFallback className="bg-transparent text-7xl">
                    {currentAvatar}
                  </AvatarFallback>
              </Avatar>
            </button>
          ) : (
            <Avatar className="h-36 w-36 mx-auto mb-4 ring-2 ring-primary ring-offset-2 ring-offset-background">
              {isCurrentAvatarUrl ? (
                <>
                  <AvatarImage src={currentAvatar} alt={effectiveDisplayName} />
                  <AvatarFallback className="text-4xl">
                    {effectiveDisplayName ? effectiveDisplayName.substring(0, 2).toUpperCase() : <UserCircle className="h-16 w-16" />}
                  </AvatarFallback>
                </>
              ) : (
                 <AvatarFallback className="bg-transparent text-7xl">
                    {currentAvatar}
                  </AvatarFallback>
              )}
            </Avatar>
          )
          ) : <Skeleton className="h-36 w-36 mx-auto mb-4 rounded-full" />
        }
          <CardTitle className="text-3xl font-headline text-primary">
            { isGuest ? "Guest Profile" : (currentUser ? "Your Profile" : <Skeleton className="h-8 w-48 mx-auto" />) }
          </CardTitle>
          <CardDescription>
            { isGuest ? "Manage your guest session. Click your avatar to change it." : (currentUser ? "Manage your account details and track your progress." : <Skeleton className="h-4 w-64 mx-auto mt-1" />) }
             {!isOnline && (
              <span className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground mt-1">
                <WifiOff className="h-3 w-3" /> Offline Mode
              </span>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          { (!currentUser && !isGuest) ? renderLoadingSkeleton() : (
          <>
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
              <>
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
                        disabled // Display name is now always disabled for authenticated users
                        className="bg-muted/50"
                    />
                    <p className="text-xs text-muted-foreground">Display names are permanent to maintain leaderboard integrity.</p>
                </div>
              </>
            )}

            {isGuest && (
                 <div className="space-y-2">
                    <Label htmlFor="displayName">Guest Name</Label>
                    <Input
                        id="displayName"
                        type="text"
                        value={editableGuestName}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        setNameError(null);
                        setEditableGuestName(e.target.value)
                        }}
                        placeholder="Guest"
                        disabled={isLoading || !isOnline}
                    />
                    {nameError && <p className="text-sm text-destructive mt-1">{nameError}</p>}
                </div>
            )}
            
            {!isGuest && !hasSocialProfilePicture && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                   <Label>Profile Picture</Label>
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm" disabled={isLoading || !isOnline}>
                               <Smile className="mr-2 h-4 w-4" /> Choose Avatar
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-xl">
                            <DialogHeader>
                                <DialogTitle>Choose Your Avatar</DialogTitle>
                                <DialogDescription>Select an avatar for your profile.</DialogDescription>
                            </DialogHeader>
                            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 gap-2 p-4 max-h-[60vh] overflow-y-auto">
                                {emojiAvatars.map((avatar) => (
                                <DialogTrigger asChild key={avatar.id}>
                                    <button
                                        type="button"
                                        onClick={() => setPhotoURL(avatar.emoji)}
                                        className={cn(
                                        `relative flex flex-col items-center justify-center rounded-full border-2 p-1 cursor-pointer transition-all h-14 w-14`,
                                        photoURL === avatar.emoji ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50'
                                        )}
                                        aria-label={`Select avatar ${avatar.name}`}
                                    >
                                        <span className="text-3xl pointer-events-none" aria-hidden="true">
                                        {avatar.emoji}
                                        </span>
                                    </button>
                                </DialogTrigger>
                                ))}
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
                 <p className="text-xs text-muted-foreground">
                    You can change your avatar. Click the button to select one.
                 </p>
              </div>
            )}
             {isGuest && (
                <p className="text-xs text-muted-foreground text-center">
                  Click your avatar above to change it. Your choice is saved for this session.
                </p>
            )}

            {(isGuest || (currentUser && !hasSocialProfilePicture)) && (
              <div className="flex justify-center">
                <Button 
                  type="submit" 
                  size="sm"
                  className="bg-primary hover:bg-primary/90" 
                  disabled={isLoading || !isOnline || (!isFirebaseConfigured && !isGuest && !currentUser)}
                >
                  {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  {isGuest ? "Update Guest Name" : "Save Changes"}
                </Button>
              </div>
            )}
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
                  disabled={!isOnline}
                >
                  Log In
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setIsSignupDialogOpen(true)}
                  disabled={!isOnline}
                >
                  Sign Up
                </Button>
              </div>
              <div className="pt-4">
                 <Button 
                    variant="default" 
                    size="sm"
                    onClick={handleEndGuestSession}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> End Guest Session
                  </Button>
              </div>
            </div>
          )}
          </>
          )}
        </CardContent>
        <CardFooter className="flex-col items-center pt-6">
            <Button asChild variant="outline" size="sm" disabled={authLoading}>
                <Link href="/">Back to TypeDash</Link>
            </Button>
        </CardFooter>
      </Card>
      
      {currentUser && (
        <Card className="w-full max-w-lg shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl font-semibold text-primary">
              <TrendingUp />
              Performance Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingHistory ? (
              <div className="flex items-center justify-center h-48">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : scoreHistory.length > 1 ? (
              <div className="h-48 w-full">
                <ChartContainer config={chartConfig} className="h-full w-full">
                  <ResponsiveContainer>
                    <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 0 }}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} fontSize={12} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Line dataKey="wpm" type="monotone" stroke="var(--color-wpm)" strokeWidth={2} dot={false} />
                      <Line dataKey="accuracy" type="monotone" stroke="var(--color-accuracy)" strokeWidth={2} dot={false} yAxisId="right" />
                      <YAxis yAxisId="right" orientation="right" domain={[0, 100]} hide={true} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
                 <p className="text-xs text-muted-foreground text-center mt-2">Showing last {scoreHistory.length} tests.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-48 text-muted-foreground p-4 bg-muted/50 rounded-lg">
                <BarChart className="h-8 w-8 mb-2" />
                <p className="font-semibold">Not enough data to display a chart.</p>
                <p className="text-sm">Complete a few more tests to see your progress here!</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {currentUser && (
        <Card className="w-full max-w-lg shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl font-semibold text-primary">
              <Share2 className="h-5 w-5" />
              Invite Friends
            </CardTitle>
            <CardDescription>
              Share your personal link to let friends add you on TypeDash.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            {profileUrl && isOnline ? (
                <Button type="button" size="lg" onClick={handleShare} className="shrink-0 bg-accent hover:bg-accent/90 text-accent-foreground">
                  {isLinkCopied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
                  <span className="ml-2">{isLinkCopied ? 'Copied!' : 'Share Invite Link'}</span>
                </Button>
              ) : (
                <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{isOnline ? "Generating your share link..." : "Invite link unavailable offline"}</span>
                </div>
              )
            }
          </CardContent>
        </Card>
      )}

      </div>
    </main>

    <LoginDialog
        isOpen={isLoginDialogOpen}
        onOpenChange={setIsLoginDialogOpen}
        onSwitchToSignup={() => { setIsLoginDialogOpen(false); setIsSignupDialogOpen(true); }}
        onGuestContinue={() => setIsLoginDialogOpen(false)}
        isOnline={isOnline}
    />
    <SignupDialog
        isOpen={isSignupDialogOpen}
        onOpenChange={setIsSignupDialogOpen}
        onSwitchToLogin={() => { setIsSignupDialogOpen(false); setIsLoginDialogOpen(true); }}
        onGuestContinue={() => setIsSignupDialogOpen(false)}
        isOnline={isOnline}
    />
    
    {isGuest && (
        <Dialog open={isGuestAvatarDialogOpen} onOpenChange={setIsGuestAvatarDialogOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Choose Your Guest Avatar</DialogTitle>
              <DialogDescription>Select an avatar for your guest session.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 gap-2 p-4 max-h-[60vh] overflow-y-auto">
              {emojiAvatars.map((avatar) => (
                <button
                  key={avatar.id}
                  type="button"
                  onClick={() => {
                    updateGuestAvatarUrl(avatar.emoji);
                    setIsGuestAvatarDialogOpen(false);
                  }}
                  className={cn(
                    `relative flex flex-col items-center justify-center rounded-full border-2 p-1 cursor-pointer transition-all h-14 w-14`,
                    (guestAvatarUrl || DEFAULT_AVATAR) === avatar.emoji ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-primary/50'
                   )}
                  aria-label={`Select avatar ${avatar.name}`}
                >
                  <span className="text-3xl pointer-events-none" aria-hidden="true">
                    {avatar.emoji}
                  </span>
                </button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

    