
"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { getFriendActivityFeed } from "@/services/scoreService";
import type { ScoreEntry } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCcw, UserCircle, Users, Rss, Info } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import WaveIcon from "./icons/WaveIcon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface FriendActivityFeedProps {
  onStartPractice: (text: string) => void;
}

const ActivityItem = ({ activity, onStartPractice }: { activity: ScoreEntry, onStartPractice: (text: string) => void }) => {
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
                        onClick={() => onStartPractice(activity.challengeText)}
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

export default function FriendActivityFeed({ onStartPractice }: FriendActivityFeedProps) {
    const { currentUser, isGuest } = useAuth();
    const [activity, setActivity] = useState<ScoreEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchActivity = useCallback(async () => {
        if (!currentUser) return;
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
    }, [currentUser]);

    useEffect(() => {
        if (currentUser) {
            fetchActivity();
        } else {
            setIsLoading(false);
        }
    }, [currentUser, fetchActivity]);

    if (!currentUser || isGuest) {
        return null; // Don't show the feed for guests or logged-out users
    }
    
    return (
        <div className="w-full max-w-3xl">
            <Card className="shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Rss className="h-7 w-7 text-accent" />
                        <div>
                            <CardTitle className="text-2xl">Friend Activity</CardTitle>
                            <CardDescription>See what your friends have been up to.</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center items-center h-48">
                            <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        </div>
                    ) : error ? (
                        <div className="text-center text-destructive">{error}</div>
                    ) : activity.length === 0 ? (
                        <div className="text-center text-muted-foreground py-8 px-4 space-y-3">
                            <WaveIcon className="h-16 w-16 mx-auto text-primary/30" />
                            <p className="font-semibold text-lg">It's a bit quiet here...</p>
                            <p className="text-sm">Once you add some friends and they complete a few tests, their activity will show up here!</p>
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                           {activity.map(item => (
                               <ActivityItem key={item.id} activity={item} onStartPractice={onStartPractice} />
                           ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
