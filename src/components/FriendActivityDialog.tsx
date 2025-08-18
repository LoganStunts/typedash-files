
"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { getFriendActivityFeed } from "@/services/scoreService";
import type { ScoreEntry, Challenge } from "@/types";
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

const ActivityItem = ({ activity, onStartPractice }: { activity: ScoreEntry, onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void }) => {
    const isUrl = activity.userPhotoUrl && activity.userPhotoUrl.startsWith('http');
    const displayName = activity.displayName || 'Anonymous';
    const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
    const scoreDate = activity.timestamp instanceof Date ? activity.timestamp : new Date(activity.timestamp as any);

    return (
        <div className="flex items-center gap-3 p-3 hover:bg-muted/50 rounded-lg transition-colors">
            <Avatar className="h-12 w-12">
                {isUrl ? (
                <>
                    <AvatarImage src={activity.userPhotoUrl || undefined} alt={displayName} />
                    <AvatarFallback>{fallback}</AvatarFallback>
                </>
                ) : (
                <AvatarFallback className="bg-transparent text-3xl">
                    {activity.userPhotoUrl || fallback}
                </AvatarFallback>
                )}
            </Avatar>
            <div className="flex-grow text-sm">
                <p>
                    <span className="font-semibold text-primary">{displayName}</span> completed a test on{' '}
                    <span className="font-medium">{activity.difficulty}</span> difficulty.
                </p>
                <p className="text-xs text-muted-foreground">
                    Scored {activity.score.toLocaleString()} points ({activity.wpm} WPM) &bull; {formatDistanceToNow(scoreDate, { addSuffix: true })}
                </p>
            </div>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onStartPractice(activity.challengeText, activity.difficulty)}
                        className="shrink-0"
                    >
                        <RefreshCcw className="h-5 w-5" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Practice this challenge</p>
                </TooltipContent>
            </Tooltip>
        </div>
    );
};

export default function FriendActivityDialog({ isOpen, onOpenChange, onStartPractice, isOnline }: FriendActivityDialogProps) {
    const { currentUser } = useAuth();
    const [activity, setActivity] = useState<ScoreEntry[]>([]);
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
            const feed = await getFriendActivityFeed(currentUser.uid, 20);
            setActivity(feed);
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
                            <DialogDescription>See what your friends have been up to.</DialogDescription>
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
                        ) : activity.length === 0 ? (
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
                               {activity.map(item => (
                                   <ActivityItem key={item.id} activity={item} onStartPractice={onStartPractice} />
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
