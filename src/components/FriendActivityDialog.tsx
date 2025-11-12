
"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { getOnlineHighscoreForUser } from "@/services/scoreService";
import { getFriends, getFriendRequests, acceptFriendRequest, declineOrCancelFriendRequest, blockUser, removeFriend } from "@/services/friendService";
import { getChallenges, updateChallengeStatus } from "@/services/challengeService";
import type { ScoreEntry, Challenge, Friend, FriendRequest } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Loader2, RefreshCcw, UserCircle, Users, Share2, WifiOff, UserMinus, UserCheck, X, Trash2, Send, Inbox, Ban, ArrowUpRight, ArrowDownLeft, Check, Swords } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import WaveIcon from "./icons/WaveIcon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "./ui/scroll-area";
import { Card, CardFooter } from "./ui/card";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./ui/alert-dialog";
import { cn } from "@/lib/utils";
import { Separator } from "./ui/separator";


interface FriendActivityDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void;
  isOnline: boolean;
}

type FriendWithActivity = Friend & {
    latestScore: ScoreEntry | null;
};

const ActivityItem = ({ friend, onStartPractice, onRemove, onBlock }: { friend: FriendWithActivity, onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void, onRemove: (friendId: string, displayName: string) => void, onBlock: (friendId: string, displayName: string) => void }) => {
    const isUrl = friend.photoURL && friend.photoURL.startsWith('http');
    const displayName = friend.displayName || 'Anonymous';
    const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
    
    return (
        <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors group">
            <Avatar className="h-12 w-12">
                {isUrl ? (
                <>
                    <AvatarImage src={friend.photoURL || undefined} alt={displayName} />
                    <AvatarFallback>{fallback}</AvatarFallback>
                </>
                ) : (
                <AvatarFallback className="bg-transparent text-3xl">
                    {friend.photoURL || fallback}
                </AvatarFallback>
                )}
            </Avatar>
            <div className="flex-grow text-sm">
                <p className="font-semibold text-primary">{displayName}</p>
                {friend.latestScore ? (
                    <>
                        <p>
                            Highest score: <span className="font-medium">{friend.latestScore.score.toLocaleString()}</span> points on{' '}
                            <span className="font-medium">{friend.latestScore.difficulty}</span> difficulty.
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {friend.latestScore.wpm} WPM &bull; {formatDistanceToNow(new Date(friend.latestScore.timestamp as any), { addSuffix: true })}
                        </p>
                    </>
                ) : (
                    <p className="text-xs text-muted-foreground">No activity yet.</p>
                )}
            </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {friend.latestScore && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onStartPractice(friend.latestScore!.challengeText, friend.latestScore!.difficulty)}
                                className="shrink-0 h-8 w-8"
                            >
                                <RefreshCcw className="h-4 w-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Practice this challenge</p>
                        </TooltipContent>
                    </Tooltip>
                )}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0 text-destructive h-8 w-8" onClick={() => onRemove(friend.friendId, displayName)}>
                            <UserMinus className="h-4 w-4"/>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-destructive text-destructive-foreground">
                        <p>Remove {displayName}</p>
                    </TooltipContent>
                </Tooltip>
                 <Tooltip>
                    <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" className="shrink-0 text-destructive h-8 w-8" onClick={() => onBlock(friend.friendId, displayName)}>
                            <Ban className="h-4 w-4"/>
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="bg-destructive text-destructive-foreground">
                        <p>Block {displayName}</p>
                    </TooltipContent>
                </Tooltip>
            </div>
        </div>
    );
};

const RequestItem = ({ request, onAccept, onDecline, type }: { request: FriendRequest, onAccept?: (friendId: string) => void, onDecline: (friendId: string) => void, type: 'incoming' | 'outgoing' }) => {
    const isUrl = request.photoURL && request.photoURL.startsWith('http');
    const displayName = request.displayName || 'Anonymous';
    const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
    
    return (
        <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors">
             <Avatar className="h-12 w-12">
                {isUrl ? (
                <>
                    <AvatarImage src={request.photoURL || undefined} alt={displayName} />
                    <AvatarFallback>{fallback}</AvatarFallback>
                </>
                ) : (
                <AvatarFallback className="bg-transparent text-3xl">
                    {request.photoURL || fallback}
                </AvatarFallback>
                )}
            </Avatar>
            <div className="flex-grow text-sm">
                <p className="font-semibold text-primary">{displayName}</p>
                 <p className="text-xs text-muted-foreground flex items-center">
                    {type === 'incoming' ? <ArrowDownLeft className="h-3 w-3 mr-1 text-green-500"/> : <ArrowUpRight className="h-3 w-3 mr-1 text-blue-500" />}
                    Request {type === 'incoming' ? 'received' : 'sent'} {formatDistanceToNow(new Date(request.timestamp as any), { addSuffix: true })}
                </p>
            </div>
            <div className="flex items-center gap-2">
                {type === 'incoming' && onAccept && (
                    <Button size="sm" onClick={() => onAccept(request.friendId)}>
                        <UserCheck className="mr-2 h-4 w-4"/> Accept
                    </Button>
                )}
                <Button size="sm" variant={type === 'incoming' ? "outline" : "destructive"} onClick={() => onDecline(request.friendId)}>
                   <X className="mr-2 h-4 w-4"/> {type === 'incoming' ? 'Decline' : 'Cancel'}
                </Button>
            </div>
        </div>
    );
}

const ChallengeItem = ({ challenge, onAccept, onDecline }: { challenge: any, onAccept: (challenge: any) => void, onDecline: (challengeId: string) => void }) => {
    const isUrl = challenge.challengerPhotoUrl && challenge.challengerPhotoUrl.startsWith('http');
    const displayName = challenge.challengerName || 'Anonymous';
    const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
    
    return (
        <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors">
             <Avatar className="h-12 w-12">
                {isUrl ? (
                <>
                    <AvatarImage src={challenge.challengerPhotoUrl || undefined} alt={displayName} />
                    <AvatarFallback>{fallback}</AvatarFallback>
                </>
                ) : (
                <AvatarFallback className="bg-transparent text-3xl">
                    {challenge.challengerPhotoUrl || fallback}
                </AvatarFallback>
                )}
            </Avatar>
            <div className="flex-grow text-sm">
                <p className="font-semibold text-primary">{displayName} challenged you!</p>
                 <p className="text-xs text-muted-foreground flex items-center">
                    <Swords className="h-3 w-3 mr-1 text-yellow-500"/>
                    {challenge.difficulty} &bull; {formatDistanceToNow(new Date(challenge.timestamp.toDate()), { addSuffix: true })}
                </p>
            </div>
            <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => onAccept(challenge)}>
                    <UserCheck className="mr-2 h-4 w-4"/> Accept
                </Button>
                <Button size="sm" variant="outline" onClick={() => onDecline(challenge.id)}>
                   <X className="mr-2 h-4 w-4"/> Decline
                </Button>
            </div>
        </div>
    );
}

export default function FriendActivityDialog({ isOpen, onOpenChange, onStartPractice, isOnline }: FriendActivityDialogProps) {
    const { currentUser } = useAuth();
    const [friendsWithActivity, setFriendsWithActivity] = useState<FriendWithActivity[]>([]);
    const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
    const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
    const [challenges, setChallenges] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("friends");

    const [actionTarget, setActionTarget] = useState<{ id: string, name: string } | null>(null);
    const [isRemoveAlertOpen, setIsRemoveAlertOpen] = useState(false);
    const [isBlockAlertOpen, setIsBlockAlertOpen] = useState(false);
    
    const [profileUrl, setProfileUrl] = useState<string | null>(null);
    const [isLinkCopied, setIsLinkCopied] = useState(false);

    useEffect(() => {
        if (currentUser?.uid && isOpen) {
            const origin = typeof window !== 'undefined' ? window.location.origin : '';
            setProfileUrl(`${origin}/add-friend?uid=${currentUser.uid}`);
        }
    }, [currentUser?.uid, isOpen]);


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


    const fetchData = useCallback(async () => {
        if (!currentUser || !isOnline) {
             if(!isOnline) setError("Friend activity is unavailable offline.");
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            // Fetch all data in parallel
            const [friends, requests, challengesResult] = await Promise.all([
                getFriends(currentUser.uid),
                getFriendRequests(currentUser.uid),
                getChallenges(currentUser.uid)
            ]);

            const friendsWithScores = await Promise.all(
                friends.map(async (friend) => {
                    const latestScore = await getOnlineHighscoreForUser(friend.friendId);
                    return { ...friend, latestScore };
                })
            );

            friendsWithScores.sort((a, b) => {
                if (a.latestScore && !b.latestScore) return -1;
                if (!a.latestScore && b.latestScore) return 1;
                return (a.displayName || '').localeCompare(b.displayName || '');
            });

            setFriendsWithActivity(friendsWithScores);
            setIncomingRequests(requests.incoming);
            setOutgoingRequests(requests.outgoing);
            if (challengesResult.success) {
                setChallenges(challengesResult.challenges);
            }
        } catch (err) {
            console.error(err);
            setError("Could not load friend activity.");
        } finally {
            setIsLoading(false);
        }
    }, [currentUser, isOnline]);

    useEffect(() => {
        if (isOpen && currentUser) {
            fetchData();
        }
    }, [isOpen, currentUser, fetchData]);

    const handleAccept = async (friendId: string) => {
        if (!currentUser) return;
        await acceptFriendRequest(currentUser.uid, friendId);
        fetchData(); // Refresh data
    };

    const handleDecline = async (friendId: string) => {
        if (!currentUser) return;
        await declineOrCancelFriendRequest(currentUser.uid, friendId);
        fetchData(); // Refresh data
    };

    const handleAcceptChallenge = async (challenge: any) => {
        onStartPractice(challenge.challengeText, challenge.difficulty);
        await updateChallengeStatus(challenge.id, 'accepted');
        onOpenChange(false);
    };

    const handleDeclineChallenge = async (challengeId: string) => {
        await updateChallengeStatus(challengeId, 'declined');
        fetchData();
    };
    
    const handleRemove = async () => {
        if (!currentUser || !actionTarget) return;
        await removeFriend(currentUser.uid, actionTarget.id);
        fetchData();
        setIsRemoveAlertOpen(false);
        setActionTarget(null);
    };

    const handleBlock = async () => {
        if (!currentUser || !actionTarget) return;
        await blockUser(currentUser.uid, actionTarget.id);
        fetchData();
        setIsBlockAlertOpen(false);
        setActionTarget(null);
    };

    if (!currentUser) {
        return null;
    }
    
    const totalPending = incomingRequests.length + outgoingRequests.length + challenges.length;
    
    return (
        <>
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-4 sm:p-6">
                    <DialogHeader>
                        <div className="flex items-center gap-3">
                            <Users className="h-7 w-7 text-accent" />
                            <div>
                                <DialogTitle className="text-2xl">Friends</DialogTitle>
                                <DialogDescription>Manage friends and view their high scores.</DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="friends">Friends ({friendsWithActivity.length})</TabsTrigger>
                            <TabsTrigger value="pending">
                                Pending ({totalPending})
                                {(incomingRequests.length > 0 || challenges.length > 0) && <span className="ml-2 h-2 w-2 rounded-full bg-primary animate-pulse" />}
                            </TabsTrigger>
                        </TabsList>
                        
                        <div className="flex-1 mt-2 min-h-0">
                            <TabsContent value="friends" className="h-full data-[state=inactive]:hidden rounded-md border mt-0">
                                <ScrollArea className="h-full pr-2">
                                    <div className="p-1">
                                        {!isOnline ? (
                                            <div className="flex flex-col justify-center items-center h-64 text-muted-foreground text-center p-4">
                                                <WifiOff className="h-16 w-16 mb-3 text-primary/50" />
                                                <p className="font-semibold text-lg">You are offline</p>
                                                <p className="text-sm mt-1">Friend activity is unavailable while offline.</p>
                                            </div>
                                        ) : isLoading ? (
                                            <div className="flex justify-center items-center h-64">
                                                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                                            </div>
                                        ) : error ? (
                                            <div className="text-center text-destructive py-8">{error}</div>
                                        ) : friendsWithActivity.length === 0 ? (
                                            <div className="text-center text-muted-foreground py-8 px-4 space-y-4">
                                                <WaveIcon className="h-16 w-16 mx-auto text-primary/30" />
                                                <div className="space-y-1">
                                                    <p className="font-semibold text-lg text-foreground">It's a bit quiet here...</p>
                                                    <p className="text-sm">Share your profile link to add friends and see their latest high scores!</p>
                                                </div>
                                                <Button onClick={handleShare}>
                                                    {isLinkCopied ? <Check className="mr-2 h-4 w-4" /> : <Share2 className="mr-2 h-4 w-4" />}
                                                    {isLinkCopied ? "Copied!" : "Share Invite Link"}
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                            {friendsWithActivity.map(friend => (
                                                <ActivityItem key={friend.friendId} friend={friend} onStartPractice={onStartPractice}
                                                    onRemove={(id, name) => { setActionTarget({id, name}); setIsRemoveAlertOpen(true); }}
                                                    onBlock={(id, name) => { setActionTarget({id, name}); setIsBlockAlertOpen(true); }}
                                                />
                                            ))}
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                            </TabsContent>
                            <TabsContent value="pending" className="h-full data-[state=inactive]:hidden rounded-md border mt-0">
                                <ScrollArea className="h-full pr-2">
                                    <div className="p-1">
                                        {isLoading ? (
                                            <div className="flex justify-center items-center h-64"><Loader2 className="h-10 w-10 animate-spin text-primary" /></div>
                                        ) : totalPending === 0 ? (
                                            <div className="text-center text-muted-foreground py-8 px-4 space-y-4">
                                                <Inbox className="h-16 w-16 mx-auto text-primary/30" />
                                                <p className="font-semibold text-lg text-foreground">No Pending Items</p>
                                                <p className="text-sm">You have no new friend requests or challenges right now.</p>
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                {challenges.length > 0 && (
                                                    <div>
                                                        <h3 className="text-sm font-semibold text-muted-foreground px-3 py-2">Challenges ({challenges.length})</h3>
                                                        <div className="space-y-2">
                                                            {challenges.map(challenge => <ChallengeItem key={challenge.id} challenge={challenge} onAccept={handleAcceptChallenge} onDecline={handleDeclineChallenge} />)}
                                                        </div>
                                                    </div>
                                                )}
                                                {incomingRequests.length > 0 && (
                                                    <div>
                                                        <h3 className="text-sm font-semibold text-muted-foreground px-3 py-2">Incoming Requests ({incomingRequests.length})</h3>
                                                        <div className="space-y-2">
                                                            {incomingRequests.map(req => <RequestItem key={req.friendId} request={req} onAccept={handleAccept} onDecline={handleDecline} type="incoming" />)}
                                                        </div>
                                                    </div>
                                                )}
                                                {outgoingRequests.length > 0 && (
                                                    <div>
                                                        {incomingRequests.length > 0 && <Separator className="my-2" />}
                                                        <h3 className="text-sm font-semibold text-muted-foreground px-3 py-2">Sent Requests ({outgoingRequests.length})</h3>
                                                        <div className="space-y-2">
                                                            {outgoingRequests.map(req => <RequestItem key={req.friendId} request={req} onDecline={handleDecline} type="outgoing" />)}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                            </TabsContent>
                        </div>
                    </Tabs>
                </DialogContent>
            </Dialog>

            <AlertDialog open={isRemoveAlertOpen} onOpenChange={setIsRemoveAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove {actionTarget?.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to remove {actionTarget?.name} as a friend? This will remove them from your friend list, and you from theirs. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleRemove} className={cn(buttonVariants({ variant: "destructive" }))}>
                            <UserMinus className="mr-2 h-4 w-4"/> Remove Friend
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={isBlockAlertOpen} onOpenChange={setIsBlockAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Block {actionTarget?.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to block {actionTarget?.name}? They will be removed from your friends list and will not be able to send you friend requests in the future. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleBlock} className={cn(buttonVariants({ variant: "destructive" }))}>
                            <Ban className="mr-2 h-4 w-4"/> Yes, Block User
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
