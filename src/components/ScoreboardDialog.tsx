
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Trophy, AlertTriangle, Info, UserCircle, Globe, Smartphone, Trash2 } from "lucide-react";
import { getLocalScores, getOnlineScores, clearLocalScores } from "@/services/scoreService";
import type { ScoreEntry, Difficulty } from "@/types";
import { format } from "date-fns";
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

const ScoresList = ({ scores, onOpenDetails }: { scores: ScoreEntry[], onOpenDetails: (score: ScoreEntry) => void }) => {
  return (
    <div className="flex-grow flex flex-col min-h-0">
      {/* Non-scrolling Header */}
      <Table className="table-fixed">
        <TableHeader>
          <TableRow className="border-b-0 hover:bg-transparent">
            <TableHead className="w-[50px] text-xs sm:text-sm">Rank</TableHead>
            <TableHead className="text-xs sm:text-sm">User</TableHead>
            <TableHead className="w-[80px] text-right text-xs sm:text-sm">Score</TableHead>
            <TableHead className="w-[80px] text-right text-xs sm:text-sm">WPM</TableHead>
            <TableHead className="w-[90px] text-right text-xs sm:text-sm hidden sm:table-cell">Accuracy</TableHead>
            <TableHead className="w-[110px] text-center text-xs sm:text-sm hidden md:table-cell">Difficulty</TableHead>
            <TableHead className="w-[90px] text-right text-xs sm:text-sm hidden md:table-cell">Date</TableHead>
            <TableHead className="w-[80px] text-center text-xs sm:text-sm">Details</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
      
      {/* Scrolling Body */}
      <div className="flex-1 overflow-y-auto border-t">
        <Table className="table-fixed">
          <TableBody>
            {scores.map((score, index) => {
              const isUrl = score.userPhotoUrl && score.userPhotoUrl.startsWith('http');
              const fallback = score.userEmail ? score.userEmail.substring(0, 2).toUpperCase() : <UserCircle className="h-6 w-6" />;
              
              return (
                <TableRow
                  key={score.id}
                  className={cn(index % 2 === 0 ? "bg-muted/50" : undefined)}
                >
                  <TableCell className="w-[50px] text-xs sm:text-sm">{index + 1}</TableCell>
                  <TableCell className="font-medium text-xs sm:text-sm">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-9 w-9 sm:h-11 sm:w-11">
                        {isUrl ? (
                          <>
                            <AvatarImage src={score.userPhotoUrl || undefined} alt={score.userEmail || 'User'} />
                            <AvatarFallback>{fallback}</AvatarFallback>
                          </>
                        ) : (
                          <AvatarFallback className="bg-transparent text-xl sm:text-2xl">
                            {score.userPhotoUrl || fallback}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <span className="truncate max-w-[100px] sm:max-w-xs" title={score.userEmail || 'Anonymous'}>
                        {score.userEmail || 'Anonymous'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="w-[80px] text-right font-semibold text-primary text-xs sm:text-sm">{score.score}</TableCell>
                  <TableCell className="w-[80px] text-right text-xs sm:text-sm">{score.wpm}</TableCell>
                  <TableCell className="w-[90px] text-right text-xs sm:text-sm hidden sm:table-cell">{score.accuracy}%</TableCell>
                  <TableCell className="w-[110px] text-center text-xs sm:text-sm hidden md:table-cell">{capitalize(score.difficulty)}</TableCell>
                  <TableCell className="w-[90px] text-right text-xs hidden md:table-cell">
                    {format(score.timestamp instanceof Date ? score.timestamp : score.timestamp.toDate(), "MMM d, yy")} 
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
    </div>
  );
};

export default function ScoreboardDialog({ isOpen, onOpenChange, onStartPractice }: ScoreboardDialogProps) {
  const [localScores, setLocalScores] = useState<ScoreEntry[]>([]);
  const [onlineScores, setOnlineScores] = useState<ScoreEntry[]>([]);
  const [isLoadingLocal, setIsLoadingLocal] = useState(false);
  const [isLoadingOnline, setIsLoadingOnline] = useState(false);
  const [errorLocal, setErrorLocal] = useState<string | null>(null);
  const [errorOnline, setErrorOnline] = useState<string | null>(null);
  
  const [selectedScoreForDetails, setSelectedScoreForDetails] = useState<ScoreEntry | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("local");
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty | 'all'>('all');

  const [isResetting, setIsResetting] = useState(false);
  const [isResetScoresDialogOpen, setIsResetScoresDialogOpen] = useState(false);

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

  useEffect(() => {
    if (isOpen) {
      if (activeTab === "local") {
        fetchLocalScores();
      } else if (activeTab === "online" && isFirebaseConfigured) {
        fetchOnlineScores();
      }
    }
  }, [isOpen, activeTab, fetchLocalScores, fetchOnlineScores, isFirebaseConfigured]);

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
        setIsResetScoresDialogOpen(false);
    }
  };

  const displayedLocalScores = localScores.filter(
    (score) => difficultyFilter === 'all' || score.difficulty === difficultyFilter
  );

  const displayedOnlineScores = onlineScores.filter(
    (score) => difficultyFilter === 'all' || score.difficulty === difficultyFilter
  );

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-4xl max-h-[85vh] flex flex-col p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-2">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl flex items-center">
                <Trophy className="mr-2 h-5 w-5 sm:h-6 sm:w-6 text-yellow-500" />
                Leaderboards
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm">
                Check out local high scores and online rankings.
              </DialogDescription>
            </DialogHeader>
            <div className="flex-shrink-0 w-full sm:w-auto">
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
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-grow flex flex-col min-h-0">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="local" className="text-xs sm:text-sm">
                <Smartphone className="mr-1.5 h-4 w-4" /> Local Scores
              </TabsTrigger>
              <TabsTrigger value="online" disabled={!isFirebaseConfigured} className="text-xs sm:text-sm">
                <Globe className="mr-1.5 h-4 w-4" /> Online Rankings
              </TabsTrigger>
            </TabsList>
            <TabsContent value="local" className="flex-grow data-[state=inactive]:hidden flex flex-col min-h-0 mt-4 p-0 sm:p-2 rounded-md">
               {isLoadingLocal ? (
                <div className="flex justify-center items-center h-60">
                  <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
              ) : errorLocal ? (
                <div className="flex flex-col justify-center items-center h-60 text-destructive">
                  <AlertTriangle className="h-12 w-12 mb-2" />
                  <p>{errorLocal}</p>
                  <Button onClick={fetchLocalScores} variant="outline" className="mt-4">Retry</Button>
                </div>
              ) : displayedLocalScores.length === 0 ? (
                <div className="flex flex-col justify-center items-center h-60 text-muted-foreground text-center p-4">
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
                <ScoresList scores={displayedLocalScores} onOpenDetails={handleOpenDetails} />
              )}
            </TabsContent>
            <TabsContent value="online" className="flex-grow data-[state=inactive]:hidden flex flex-col min-h-0 mt-4 p-0 sm:p-2 rounded-md">
              {!isFirebaseConfigured ? (
                <div className="flex flex-col justify-center items-center h-60 text-muted-foreground text-center p-4">
                  <AlertTriangle className="h-12 w-12 mb-2 text-destructive" />
                  <p className="font-semibold">Online Rankings Unavailable</p>
                  <p className="text-sm mt-1">Firebase is not configured. Please set up Firebase to enable online leaderboards.</p>
                </div>
              ) : isLoadingOnline ? (
                <div className="flex justify-center items-center h-60">
                  <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
              ) : errorOnline ? (
                <div className="flex flex-col justify-center items-center h-60 text-destructive">
                  <AlertTriangle className="h-12 w-12 mb-2" />
                  <p>{errorOnline}</p>
                  <Button onClick={fetchOnlineScores} variant="outline" className="mt-4">Retry</Button>
                </div>
              ) : displayedOnlineScores.length === 0 ? (
                <div className="flex flex-col justify-center items-center h-60 text-muted-foreground text-center p-4">
                  <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                   <p className="text-lg">No scores to display.</p>
                  <p className="text-sm">
                    {difficultyFilter === 'all'
                      ? "Sign in and complete 'Expert' tests to appear here!"
                      : `No online scores recorded for the '${difficultyFilter}' level yet.`
                    }
                  </p>
                </div>
              ) : (
                 <ScoresList scores={displayedOnlineScores} onOpenDetails={handleOpenDetails} />
              )}
            </TabsContent>
          </Tabs>

          <div className="mt-auto pt-4 border-t">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
              <div className="w-full sm:w-auto">
                {activeTab === 'local' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto border-destructive text-destructive hover:bg-destructive/10"
                    onClick={() => setIsResetScoresDialogOpen(true)}
                    disabled={isResetting || localScores.length === 0}
                  >
                    {isResetting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                    Reset All Local Scores
                  </Button>
                )}
              </div>
              <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">Close</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {selectedScoreForDetails && (
        <ScoreDetailsDialog
          isOpen={isDetailsDialogOpen}
          onOpenChange={setIsDetailsDialogOpen}
          score={selectedScoreForDetails}
          onStartPractice={onStartPractice}
        />
      )}

      <AlertDialog open={isResetScoresDialogOpen} onOpenChange={setIsResetScoresDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete all of your locally stored scores from this device. Online scores will not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetLocalScores} disabled={isResetting} className={buttonVariants({ variant: "destructive" })}>
              {isResetting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Yes, reset scores
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

    