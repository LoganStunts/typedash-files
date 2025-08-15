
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
import { Loader2, Trophy, AlertTriangle, Info, UserCircle, Globe, Smartphone, Trash2, History } from "lucide-react";
import { getLocalScores, getOnlineScores, clearLocalScores, getUserScores } from "@/services/scoreService";
import type { ScoreEntry, Difficulty } from "@/types";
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


interface ScoreboardDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStartPractice: (text: string) => void;
}

const capitalize = (s: string | undefined) => {
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const ScoreboardHeader = ({ isPersonal = false }: { isPersonal?: boolean }) => (
  <div className="flex-shrink-0 border-b">
    <div className="flex h-12 items-center px-4 font-medium text-muted-foreground">
      {!isPersonal && <div className="w-[50px] text-left text-xs sm:text-sm">Rank</div>}
      <div className="flex-1 text-left text-xs sm:text-sm">{isPersonal ? 'Details' : 'User'}</div>
      <div className="w-[80px] text-right text-xs sm:text-sm">Score</div>
      <div className="w-[80px] text-right text-xs sm:text-sm">WPM</div>
      <div className="w-[90px] text-right text-xs sm:text-sm hidden sm:block">Accuracy</div>
      <div className="w-[110px] text-center text-xs sm:text-sm hidden md:block">Difficulty</div>
      <div className="w-[90px] text-right text-xs sm:text-sm hidden md:block">Date</div>
      <div className="w-[80px] text-center text-xs sm:text-sm">Details</div>
    </div>
  </div>
);

const ScoreboardBody = ({ scores, onOpenDetails, isPersonal = false }: { scores: ScoreEntry[], onOpenDetails: (score: ScoreEntry) => void, isPersonal?: boolean }) => {
  return (
    <div className="flex-grow overflow-y-auto">
      <Table>
        <TableBody>
          {scores.map((score, index) => {
            const isUrl = score.userPhotoUrl && score.userPhotoUrl.startsWith('http');
            const displayName = score.displayName || 'Anonymous';
            const fallback = displayName ? displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
            
            const scoreDate = score.timestamp instanceof Date ? score.timestamp : score.timestamp.toDate();

            return (
              <TableRow
                key={score.id}
                className={cn(index % 2 === 0 ? "bg-muted/50" : undefined)}
              >
                {!isPersonal && <TableCell className="w-[50px] text-xs sm:text-sm">{index + 1}</TableCell>}
                <TableCell className="font-medium text-xs sm:text-sm flex-1">
                  <div className="flex items-center gap-2">
                    {!isPersonal && (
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
                    )}
                    <span className="truncate max-w-[100px] sm:max-w-xs" title={displayName}>
                      {isPersonal ? capitalize(score.difficulty) : displayName}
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

export default function ScoreboardDialog({ isOpen, onOpenChange, onStartPractice }: ScoreboardDialogProps) {
  const [localScores, setLocalScores] = useState<ScoreEntry[]>([]);
  const [onlineScores, setOnlineScores] = useState<ScoreEntry[]>([]);
  const [personalScores, setPersonalScores] = useState<ScoreEntry[]>([]);

  const [isLoadingLocal, setIsLoadingLocal] = useState(false);
  const [isLoadingOnline, setIsLoadingOnline] = useState(false);
  const [isLoadingPersonal, setIsLoadingPersonal] = useState(false);

  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [errorOnline, setErrorOnline] = useState<string | null>(null);
  const [errorPersonal, setErrorPersonal] = useState<string | null>(null);
  
  const [selectedScoreForDetails, setSelectedScoreForDetails] = useState<ScoreEntry | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("local");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');

  const [isResetting, setIsResetting] = useState(false);

  const { isFirebaseConfigured, currentUser } = useAuth();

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
    setIsLoadingOnline(true);
    setErrorOnline(null);
    try {
      const scores = await getOnlineScores(50);
      setOnlineScores(scores);
    } catch (err) {
      setErrorOnline("Failed to load online rankings.");
      console.error(err);
    } finally {
      setIsLoadingOnline(false);
    }
  }, [isFirebaseConfigured]);

  const fetchPersonalScores = useCallback(async () => {
    if (!currentUser) {
        setErrorPersonal("You must be logged in to view your score history.");
        setPersonalScores([]);
        return;
    }
    setIsLoadingPersonal(true);
    setErrorPersonal(null);
    try {
        const scores = await getUserScores(currentUser.uid, 50);
        setPersonalScores(scores);
    } catch (err) {
        setErrorPersonal("Failed to load your personal scores.");
        console.error(err);
    } finally {
        setIsLoadingPersonal(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (isOpen) {
      if (activeTab === "local") {
        fetchLocalScores();
      } else if (activeTab === "online" && isFirebaseConfigured) {
        fetchOnlineScores();
      } else if (activeTab === "personal" && currentUser) {
        fetchPersonalScores();
      }
    }
  }, [isOpen, activeTab, fetchLocalScores, fetchOnlineScores, fetchPersonalScores, isFirebaseConfigured, currentUser]);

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

  const displayedPersonalScores = personalScores.filter(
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
                          <TabsTrigger value="local">
                          <Smartphone className="mr-1.5 h-4 w-4" /> Local
                          </TabsTrigger>
                          <TabsTrigger value="online" disabled={!isFirebaseConfigured}>
                          <Globe className="mr-1.5 h-4 w-4" /> Online
                          </TabsTrigger>
                           <TabsTrigger value="personal" disabled={!currentUser}>
                          <History className="mr-1.5 h-4 w-4" /> My Scores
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
                    <>
                      <ScoreboardHeader />
                      <ScoreboardBody scores={displayedLocalScores} onOpenDetails={handleOpenDetails} />
                    </>
                  )}
                </TabsContent>
                <TabsContent value="online" className="h-full flex flex-col data-[state=inactive]:hidden rounded-md border mt-0">
                  {!isFirebaseConfigured ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <AlertTriangle className="h-12 w-12 mb-2 text-destructive" />
                      <p className="font-semibold">Online Rankings Unavailable</p>
                      <p className="text-sm mt-1">Firebase is not configured. Please set up Firebase to enable online leaderboards.</p>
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
                <TabsContent value="personal" className="h-full flex flex-col data-[state=inactive]:hidden rounded-md border mt-0">
                  {!currentUser ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                      <p className="font-semibold">Please Log In</p>
                      <p className="text-sm mt-1">You must be logged in to view your personal score history.</p>
                    </div>
                  ) : isLoadingPersonal ? (
                    <div className="flex justify-center items-center h-full">
                      <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                  ) : errorPersonal ? (
                    <div className="flex flex-col justify-center items-center h-full text-destructive">
                      <AlertTriangle className="h-12 w-12 mb-2" />
                      <p>{errorPersonal}</p>
                      <Button onClick={fetchPersonalScores} variant="outline" className="mt-4">Retry</Button>
                    </div>
                  ) : displayedPersonalScores.length === 0 ? (
                    <div className="flex flex-col justify-center items-center h-full text-muted-foreground text-center p-4">
                      <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                      <p className="text-lg">No personal scores yet.</p>
                      <p className="text-sm">
                        {difficultyFilter === 'all'
                          ? "Complete a test to start tracking your progress!"
                          : `No scores recorded for the '${difficultyFilter}' level yet.`
                        }
                      </p>
                    </div>
                  ) : (
                    <>
                      <ScoreboardHeader isPersonal={true} />
                      <ScoreboardBody scores={displayedPersonalScores} onOpenDetails={handleOpenDetails} isPersonal={true} />
                    </>
                  )}
                </TabsContent>
              </div>
            </Tabs>

            {/* Footer Area */}
            <div className="flex-shrink-0 mt-4 pt-4 border-t">
              <div className="flex justify-between items-center">
                <div>
                  {activeTab === 'local' && (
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
                  )}
                </div>
                <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
              </div>
            </div>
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
