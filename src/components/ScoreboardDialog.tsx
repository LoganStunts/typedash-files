
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Trophy, AlertTriangle, Info, UserCircle, Globe, Smartphone, Trash2, Users, Share2, WifiOff } from "lucide-react";
import { getLocalScores, getOnlineScores, clearLocalScores, getOnlineHighscoreForUser } from "@/services/scoreService";
import { getFriends } from '@/services/friendService';
import type { ScoreEntry, Difficulty, Friend, Challenge } from "@/types";
import { format, formatDistanceToNow } from "date-fns";
import ScoreDetailsDialog from "./ScoreDetailsDialog"; 
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from '@/lib/utils';
import Link from 'next/link';


interface ScoreboardDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void;
  isOnline: boolean;
}

const capitalize = (s: string | undefined) => {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const ScoreboardHeader = () => (
  <div className="flex-shrink-0 border-b">
    <div className="flex h-12 items-center px-4 font-medium text-muted-foreground">
      <div className="w-[50px] text-left text-xs sm:text-sm">Rank</div>
      <div className="flex-1 text-left text-xs sm:text-sm">User</div>
      <div className="w-[80px] text-right text-xs sm:text-sm">Score</div>
      <div className="w-[80px] text-right text-xs sm:text-sm">WPM</div>
      <div className="w-[90px] text-right text-xs sm:text-sm hidden sm:block">Accuracy</div>
      <div className="w-[110px] text-center text-xs sm:text-sm hidden md:block">Difficulty</div>
      <div className="w-[90px] text-right text-xs sm:text-sm hidden md:block">Date</div>
      <div className="w-[80px] text-center text-xs sm:text-sm">Details</div>
    </div>
  </div>
);

const ScoreboardBody = ({ scores, onOpenDetails }: { scores: ScoreEntry[], onOpenDetails: (score: ScoreEntry) => void }) => {
  return (
    <div className="flex-grow overflow-y-auto">
      <Table>
        <TableBody>
          {scores.map((score, index) => {
            const isUrl = score.userPhotoUrl && score.userPhotoUrl.startsWith('http');
            const displayName = score.displayName || 'Anonymous';
            const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
            
            const scoreDate = score.timestamp instanceof Date ? score.timestamp : new Date(score.timestamp as any);

            return (
              <TableRow
                key={score.id}
                className={cn(index % 2 === 0 ? "bg-muted/50" : undefined)}
              >
                <TableCell className="w-[50px] text-xs sm:text-sm">{index + 1}</TableCell>
                <TableCell className="font-medium text-xs sm:text-sm flex-1">
                  <div className="flex items-center gap-2">
                     <Avatar className="h-9 w-9 sm:h-11 sm:w-11">
                      {isUrl ? (
                        <>
                          <AvatarImage src={score.userPhotoUrl || undefined} alt={displayName} />
                          <AvatarFallback>{fallback}</AvatarFallback>
                        </>
                      ) : (
                        <AvatarFallback className="bg-transparent text-xl sm:text-2xl">
                          {score.userPhotoUrl || fallback}
                        </AvatarFallback>
                      )}
                    </Avatar>
                    <span className="truncate max-w-[100px] sm:max-w-xs" title={displayName}>
                      {displayName}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="w-[80px] text-right font-semibold text-primary text-xs sm:text-sm">{score.score.toLocaleString()}</TableCell>
                <TableCell className="w-[80px] text-right text-xs sm:text-sm">{score.wpm}</TableCell>
                <TableCell className="w-[90px] text-right text-xs sm:text-sm hidden sm:table-cell">{score.accuracy}%</TableCell>
                <TableCell className="w-[110px] text-center text-xs sm:text-sm hidden md:table-cell">{capitalize(score.difficulty)}</TableCell>
                <TableCell className="w-[90px] text-right text-xs hidden md:table-cell" title={format(scoreDate, "PPP p")}>
                  {formatDistanceToNow(scoreDate, { addSuffix: true })}
                </TableCell>
                <TableCell className="w-[80px] text-center">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => onOpenDetails(score)}
                    className="p-1 h-auto"
                    title="View Score Details"
                  >
                    <Info className="h-4 w-4 text-primary" />
                  </Button>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default function ScoreboardDialog({ isOpen, onOpenChange, onStartPractice, isOnline }: ScoreboardDialogProps) {
  const [localScores, setLocalScores] = useState<ScoreEntry[]>([]);
  const [onlineScores, setOnlineScores] = useState<ScoreEntry[]>([]);
  const [friendScores, setFriendScores] = useState<ScoreEntry[]>([]);

  const [isLoadingLocal, setIsLoadingLocal] = useState(false);
  const [isLoadingOnline, setIsLoadingOnline] = useState(false);
  const [isLoadingFriends, setIsLoadingFriends] = useState(false);

  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [errorOnline, setErrorOnline] = useState<string | null>(null);
  const [errorFriends, setErrorFriends] = useState<string | null>(null);
  
  const [selectedScoreForDetails, setSelectedScoreForDetails] = useState<ScoreEntry | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  
  const { isFirebaseConfigured, currentUser } = useAuth();
  
  const [activeTab, setActiveTab] = useState(currentUser && isOnline ? "friends" : "local");

  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');

  const [isResetting, setIsResetting] = useState(false);


  const fetchLocalScores = useCallback(async () => {
    setIsLoadingLocal(true);
    setErrorLocal(null);
    try {
      const scores = await getLocalScores(50);
      setLocalScores(scores);
    } catch (err) {
      setErrorLocal("Failed to load local scores.");
      console.error(err);
    } finally {
      setIsLoadingLocal(false);
    }
  }, []);

  const fetchOnlineScores = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setErrorOnline("Online rankings require Firebase configuration.");
      setOnlineScores([]);
      return;
    }
     if (!isOnline) {
      setErrorOnline("Online rankings are unavailable offline.");
      setOnlineScores([]);
      return;
    }
    setIsLoadingOnline(true);
    setErrorOnline(null);
    try {
      let scores = await getOnlineScores(50);
      // Filter out the current user's score from the general online leaderboard
      if (currentUser) {
        scores = scores.filter(score => score.userId !== currentUser.uid);
      }
      setOnlineScores(scores);
    } catch (err) {
      setErrorOnline("Failed to load online rankings.");
      console.error(err);
    } finally {
      setIsLoadingOnline(false);
    }
  }, [isFirebaseConfigured, currentUser, isOnline]);

  const fetchFriendsScores = useCallback(async () => {
    if (!currentUser) {
        setErrorFriends("You must be logged in to see your friends' scores.");
        setFriendScores([]);
        return;
    }
    if (!isOnline) {
      setErrorFriends("Friend rankings are unavailable offline.");
      setFriendScores([]);
      return;
    }
    setIsLoadingFriends(true);
    setErrorFriends(null);
    try {
        const friends = await getFriends(currentUser.uid);
        // Include the current user in the list for comparison
        const allUserIds = [...friends.map(f => f.friendId), currentUser.uid];

        const scorePromises = allUserIds.map(id => getOnlineHighscoreForUser(id));
        const highscores = await Promise.all(scorePromises);
        
        const validScores = highscores.filter((score): score is ScoreEntry => score !== null);
        
        validScores.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            if (b.wpm !== a.wpm) return b.wpm - a.wpm;
            const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : new Date(a.timestamp as any).getTime();
            const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : new Date(b.timestamp as any).getTime();
            return timeB - timeA;
        });

        setFriendScores(validScores);
    } catch (err) {
        setErrorFriends("Failed to load friends' scores.");
        console.error(err);
    } finally {
        setIsLoadingFriends(false);
    }
  }, [currentUser, isOnline]);


  useEffect(() => {
    if (isOpen && !activeTab) {
      const initialTab = currentUser && isOnline ? "friends" : "local";
      setActiveTab(initialTab);
    }
  }, [isOpen, currentUser, activeTab, isOnline]);


  useEffect(() => {
    if (isOpen) {
      if (activeTab === "friends" && currentUser) {
        fetchFriendsScores();
      } else if (activeTab === "local") {
        fetchLocalScores();
      } else if (activeTab === "online" && isFirebaseConfigured) {
        fetchOnlineScores();
      }
    }
  }, [isOpen, activeTab, fetchLocalScores, fetchOnlineScores, fetchFriendsScores, isFirebaseConfigured, currentUser]);

  const handleOpenDetails = (score: ScoreEntry) => {
    setSelectedScoreForDetails(score);
    setIsDetailsDialogOpen(true);
  };
  
  const handleResetLocalScores = async () => {
    setIsResetting(true);
    try {
        await clearLocalScores();
        fetchLocalScores();
    } catch (error: any) {
        console.error("Failed to reset local scores:", error);
    } finally {
        setIsResetting(false);
    }
  };

  const displayedLocalScores = localScores.filter(
    (score) => difficultyFilter === 'all' || score.difficulty === difficultyFilter
  );

  const displayedOnlineScores = onlineScores.filter(
    (score) => difficultyFilter === 'all' || score.difficulty === difficultyFilter
  );

  const displayedFriendScores = friendScores.filter(
    (score) => difficultyFilter === 'all' || score.difficulty === difficultyFilter
  );

  return (
    <>
      <AlertDialog>
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
          <DialogContent className="sm:max-w-4xl max-h-[85vh] flex flex-col p-4 sm:p-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1 min-h-0">
              
              {/* Header Area */}
              <div className="flex-shrink-0">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                  <DialogHeader className="flex-grow">
                      <DialogTitle className="text-2xl flex items-center">
                      <Trophy className="mr-2 h-6 w-6 text-yellow-500" />
                      Leaderboards
                      </DialogTitle>
                      <DialogDescription>
                      Check out your scores and online rankings.
                      </DialogDescription>
                  </DialogHeader>

                  <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 shrink-0">
                      <TabsList className="grid w-full grid-cols-3 max-w-sm sm:w-auto">
                          <TabsTrigger value="friends" disabled={!currentUser || !isOnline}>
                            <Users className="mr-1.5 h-4 w-4" /> Friends
                          </TabsTrigger>
                          <TabsTrigger value="local">
                            <Smartphone className="mr-1.5 h-4 w-4" /> Local
                          </TabsTrigger>
                          <TabsTrigger value="online" disabled={!isFirebaseConfigured || !isOnline}>
                            <Globe className="mr-1.5 h-4 w-4" /> Online
                          </TabsTrigger>
                      </TabsList>
                      
                      <Select value={difficultyFilter} onValueChange={(value) => setDifficultyFilter(value as Difficulty | 'all')}>
                          <SelectTrigger className="w-full sm:w-[180px]">
                              <SelectValue placeholder="Filter by difficulty" />
                          </SelectTrigger>
                          <SelectContent>
                              <SelectItem value="all">All Levels</SelectItem>
                              <SelectItem value="beginner">Beginner</SelectItem>
                              <SelectItem value="intermediate">Intermediate</SelectItem>
                              <SelectItem value="expert">Expert</SelectItem>
                          </SelectContent>
                      </Select>
                  </div>
                </div>
              </div>
              
              {/* Scrollable Content Area */}
              <div className="flex-1 mt-4 min-h-0">
                <TabsContent value="friends" className="h-full flex flex-col data-[state=inactive]:hidden rounded-md border mt-0">
                  {!currentUser ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                      <p className="font-semibold">Please Log In</p>
                      <p className="text-sm mt-1">You must be logged in to view your friends' scores.</p>
                    </div>
                  ) : !isOnline ? (
                      <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                        <WifiOff className="h-16 w-16 mb-3 text-primary/50" />
                        <p className="font-semibold">You are Offline</p>
                        <p className="text-sm mt-1">Friend rankings are unavailable while offline.</p>
                    </div>
                  ) : isLoadingFriends ? (
                     <div className="flex justify-center items-center h-full">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                  ) : errorFriends ? (
                     <div className="flex flex-col justify-center items-center h-full text-destructive">
                      <AlertTriangle className="h-12 w-12 mb-2" />
                      <p>{errorFriends}</p>
                      <Button onClick={fetchFriendsScores} variant="outline" className="mt-4">Retry</Button>
                    </div>
                  ) : displayedFriendScores.length === 0 ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4 space-y-3">
                      <Users className="h-16 w-16 text-primary/50" />
                      <div className="space-y-1">
                        <p className="text-lg font-semibold text-foreground">Ready for some friendly competition?</p>
                        <p className="text-sm max-w-xs">Share your link to add friends and climb the ranks together!</p>
                      </div>
                       <Button asChild onClick={() => onOpenChange(false)}>
                        <Link href="/profile">
                          <Share2 className="mr-2 h-4 w-4" />
                          Share Profile Link
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <>
                      <ScoreboardHeader />
                      <ScoreboardBody scores={displayedFriendScores} onOpenDetails={handleOpenDetails} />
                    </>
                  )}
                </TabsContent>
                <TabsContent value="local" className="h-full flex flex-col data-[state=inactive]:hidden rounded-md border mt-0">
                  {isLoadingLocal ? (
                    <div className="flex justify-center items-center h-full">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                  ) : errorLocal ? (
                    <div className="flex flex-col justify-center items-center h-full text-destructive">
                      <AlertTriangle className="h-12 w-12 mb-2" />
                      <p>{errorLocal}</p>
                      <Button onClick={fetchLocalScores} variant="outline" className="mt-4">Retry</Button>
                    </div>
                  ) : displayedLocalScores.length === 0 ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                      <p className="text-lg">No scores to display.</p>
                      <p className="text-sm">
                        {difficultyFilter === 'all'
                          ? "Complete a typing test to see your scores here!"
                          : `No scores recorded for the '${difficultyFilter}' level yet.`
                        }
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col h-full">
                      <ScoreboardHeader />
                      <ScoreboardBody scores={displayedLocalScores} onOpenDetails={handleOpenDetails} />
                      <div className="flex-shrink-0 mt-auto p-2 text-right">
                         <AlertDialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-destructive text-destructive hover:bg-destructive/10"
                              disabled={isResetting || localScores.length === 0}
                            >
                              {isResetting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                              Reset All Local Scores
                            </Button>
                          </AlertDialogTrigger>
                      </div>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="online" className="h-full flex flex-col data-[state=inactive]:hidden rounded-md border mt-0">
                  {!isFirebaseConfigured ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <AlertTriangle className="h-12 w-12 mb-2 text-destructive" />
                      <p className="font-semibold">Online Rankings Unavailable</p>
                      <p className="text-sm mt-1">Firebase is not configured. Please set up Firebase to enable online leaderboards.</p>
                    </div>
                  ) : !isOnline ? (
                      <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                        <WifiOff className="h-16 w-16 mb-3 text-primary/50" />
                        <p className="font-semibold">You are Offline</p>
                        <p className="text-sm mt-1">Online leaderboards are unavailable while offline.</p>
                    </div>
                  ) : isLoadingOnline ? (
                    <div className="flex justify-center items-center h-full">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                  ) : errorOnline ? (
                    <div className="flex flex-col justify-center items-center h-full text-destructive">
                      <AlertTriangle className="h-12 w-12 mb-2" />
                      <p>{errorOnline}</p>
                      <Button onClick={fetchOnlineScores} variant="outline" className="mt-4">Retry</Button>
                    </div>
                  ) : displayedOnlineScores.length === 0 ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                      <p className="text-lg">No scores to display.</p>
                      <p className="text-sm">
                        {difficultyFilter === 'all'
                          ? "Sign in and complete tests to appear here!"
                          : `No online scores recorded for the '${difficultyFilter}' level yet.`
                        }
                      </p>
                    </div>
                  ) : (
                    <>
                      <ScoreboardHeader />
                      <ScoreboardBody scores={displayedOnlineScores} onOpenDetails={handleOpenDetails} />
                    </>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </DialogContent>
        </Dialog>
        
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete all of your locally stored scores from this device. Online scores will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleResetLocalScores} 
              disabled={isResetting} 
              className={buttonVariants({ variant: "destructive" })}
            >
              {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Yes, reset scores
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>

      </AlertDialog>

      {selectedScoreForDetails && (
        <ScoreDetailsDialog
          isOpen={isDetailsDialogOpen}
          onOpenChange={setIsDetailsDialogOpen}
          score={selectedScoreForDetails}
          onStartPractice={onStartPractice}
        />
      )}
    </>
  );
}
