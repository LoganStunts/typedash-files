
"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { getOnlineHighscoreForUser } from "@/services/scoreService";
import { getFriends } from "@/services/friendService";
import type { ScoreEntry, Challenge, Friend } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCcw, UserCircle, Users, Share2, WifiOff } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import WaveIcon from "./icons/WaveIcon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "./ui/scroll-area";
import { Card } from "./ui/card";
import Link from "next/link";

interface FriendActivityDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void;
  isOnline: boolean;
}

type FriendWithActivity = Friend & {
    latestScore: ScoreEntry | null;
};

const ActivityItem = ({ friend, onStartPractice }: { friend: FriendWithActivity, onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void }) => {
    const isUrl = friend.photoURL && friend.photoURL.startsWith('http');
    const displayName = friend.displayName || 'Anonymous';
    const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
    
    return (
        <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors">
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
            {friend.latestScore && (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onStartPractice(friend.latestScore!.challengeText, friend.latestScore!.difficulty)}
                            className="shrink-0"
                        >
                            <RefreshCcw className="h-5 w-5" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Practice this challenge</p>
                    </TooltipContent>
                </Tooltip>
            )}
        </div>
    );
};


export default function FriendActivityDialog({ isOpen, onOpenChange, onStartPractice, isOnline }: FriendActivityDialogProps) {
    const { currentUser } = useAuth();
    const [friendsWithActivity, setFriendsWithActivity] = useState<FriendWithActivity[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchActivity = useCallback(async () => {
        if (!currentUser || !isOnline) {
             if(!isOnline) setError("Friend activity is unavailable offline.");
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const friends = await getFriends(currentUser.uid);
            
            const friendsWithScores = await Promise.all(
                friends.map(async (friend) => {
                    const latestScore = await getOnlineHighscoreForUser(friend.friendId);
                    return { ...friend, latestScore };
                })
            );

            // Sort by friends with scores first, then alphabetically
            friendsWithScores.sort((a, b) => {
                if (a.latestScore && !b.latestScore) return -1;
                if (!a.latestScore && b.latestScore) return 1;
                return (a.displayName || '').localeCompare(b.displayName || '');
            });

            setFriendsWithActivity(friendsWithScores);
        } catch (err) {
            console.error(err);
            setError("Could not load friend activity.");
        } finally {
            setIsLoading(false);
        }
    }, [currentUser, isOnline]);

    useEffect(() => {
        if (isOpen && currentUser) {
            fetchActivity();
        }
    }, [isOpen, currentUser, fetchActivity]);

    if (!currentUser) {
        return null;
    }
    
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-4 sm:p-6">
                <DialogHeader>
                    <div className="flex items-center gap-3">
                        <Users className="h-7 w-7 text-accent" />
                        <div>
                            <DialogTitle className="text-2xl">Friend Activity</DialogTitle>
                            <DialogDescription>See your friends' high scores.</DialogDescription>
                        </div>
                    </div>
                </DialogHeader>
                <Card className="flex-1 min-h-0 border-0 shadow-none">
                    <ScrollArea className="h-full pr-4 -mr-4">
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
                                <Button asChild onClick={() => onOpenChange(false)}>
                                    <Link href="/profile">
                                        <Share2 className="mr-2 h-4 w-4" />
                                        Share Profile Link
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-2">
                               {friendsWithActivity.map(friend => (
                                   <ActivityItem key={friend.friendId} friend={friend} onStartPractice={onStartPractice} />
                               ))}
                            </div>
                        )}
                        </div>
                    </ScrollArea>
                </Card>
            </DialogContent>
        </Dialog>
    );
}
