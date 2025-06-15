
"use client";

import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, Trophy, AlertTriangle, Info, UserCircle } from "lucide-react"; // Added UserCircle
import { getLocalScores } from "@/services/scoreService"; // Changed from getTopScores
import type { ScoreEntry } from "@/types";
import { format } from "date-fns";
import ScoreDetailsDialog from "./ScoreDetailsDialog"; 

interface ScoreboardDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  triggerButton?: React.ReactNode; 
}

export default function ScoreboardDialog({ isOpen, onOpenChange, triggerButton }: ScoreboardDialogProps) {
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedScoreForDetails, setSelectedScoreForDetails] = useState<ScoreEntry | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

  const fetchLocalScores = async () => { // Renamed function
    setIsLoading(true);
    setError(null);
    try {
      const localScores = await getLocalScores(20); // Fetch top 20 local scores
      setScores(localScores);
    } catch (err) {
      setError("Failed to load local scores. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLocalScores();
    }
  }, [isOpen]);


  const handleOpenDetails = (score: ScoreEntry) => {
    setSelectedScoreForDetails(score);
    setIsDetailsDialogOpen(true);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        {triggerButton && <DialogTrigger asChild>{triggerButton}</DialogTrigger>}
        <DialogContent className="sm:max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center">
              <Trophy className="mr-2 h-6 w-6 text-yellow-500" />
              Local High Scores
            </DialogTitle>
            <DialogDescription>
              Your top scores on this device. Scores are ranked by WPM, then Accuracy.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-grow overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center items-center h-full">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
              </div>
            ) : error ? (
              <div className="flex flex-col justify-center items-center h-full text-destructive">
                <AlertTriangle className="h-12 w-12 mb-2" />
                <p>{error}</p>
                <Button onClick={fetchLocalScores} variant="outline" className="mt-4">Retry</Button>
              </div>
            ) : scores.length === 0 ? (
              <div className="flex flex-col justify-center items-center h-full text-muted-foreground">
                <UserCircle className="h-16 w-16 mb-3 text-primary/50" />
                <p className="text-lg">No scores recorded yet on this device.</p>
                <p className="text-sm">Complete a typing test to see your scores here!</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">Rank</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead className="text-right">WPM</TableHead>
                    <TableHead className="text-right">Accuracy</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                    <TableHead className="text-center w-[80px]">Details</TableHead> 
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {scores.map((score, index) => (
                    <TableRow key={score.id}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs" title={score.userEmail || 'Anonymous'}>
                        {score.userEmail || 'Anonymous'}
                      </TableCell>
                      <TableCell className="text-right">{score.wpm}</TableCell>
                      <TableCell className="text-right">{score.accuracy}%</TableCell>
                      <TableCell className="text-right text-xs">
                        {/* Timestamp is now always a Date object */}
                        {format(score.timestamp, "MMM d, yyyy")} 
                      </TableCell>
                      <TableCell className="text-center">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleOpenDetails(score)}
                          className="p-1 h-auto"
                          title="View Score Details"
                        >
                          <Info className="h-4 w-4 text-primary" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      {selectedScoreForDetails && (
        <ScoreDetailsDialog
          isOpen={isDetailsDialogOpen}
          onOpenChange={setIsDetailsDialogOpen}
          score={selectedScoreForDetails}
        />
      )}
    </>
  );
}
