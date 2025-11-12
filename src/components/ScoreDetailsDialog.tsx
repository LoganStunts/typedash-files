
"use client";

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { ScoreEntry, Challenge } from "@/types";
import { format } from "date-fns";
import { Trophy, Clock, Target, BarChart, AlertCircle, CheckCircle, TextQuote, Signal, UserCircle, RefreshCcw, BrainCircuit, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import ChallengeFriendsDialog from './ChallengeFriendsDialog';

interface ScoreDetailsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  score: ScoreEntry | null;
  onStartPractice: (text: string, difficulty: Challenge['difficulty']) => void;
}

const StatItem: React.FC<{ icon: React.ElementType, label: string, value: string | number }> = ({ icon: Icon, label, value }) => (
  <div className="flex items-center space-x-3">
    <Icon className="h-5 w-5 text-primary" />
    <div className="flex-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="text-md font-semibold">{value}</p>
    </div>
  </div>
);


export default function ScoreDetailsDialog({ isOpen, onOpenChange, score, onStartPractice }: ScoreDetailsDialogProps) {
  const [isChallengeDialogOpen, setIsChallengeDialogOpen] = useState(false);

  if (!score) return null;

  const capitalize = (s: string | undefined) => {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  const handlePracticeClick = () => {
    if (score?.challengeText) {
      onStartPractice(score.challengeText, score.difficulty);
      onOpenChange(false); // Close this dialog
    }
  };

  const isUrl = score.userPhotoUrl && score.userPhotoUrl.startsWith('http');
  const fallback = score.displayName ? score.displayName.substring(0, 2).toUpperCase() : <UserCircle className="h-10 w-10" />;
  const displayName = score.displayName || "Anonymous";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <Avatar className="h-16 w-16 hidden sm:flex">
                 {isUrl ? (
                  <>
                    <AvatarImage src={score.userPhotoUrl || undefined} alt={displayName} />
                    <AvatarFallback>{fallback}</AvatarFallback>
                  </>
                ) : (
                  <AvatarFallback className="bg-transparent text-4xl">
                    {score.userPhotoUrl || fallback}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex-grow">
                <DialogTitle className="text-2xl">Score Details</DialogTitle>
                <DialogDescription>
                  Detailed performance for {displayName} on {score.timestamp instanceof Date ? format(score.timestamp, "MMM d, yyyy 'at' HH:mm") : format(new Date(score.timestamp), "MMM d, yyyy 'at' HH:mm")}.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          
          <ScrollArea className="flex-grow pr-6 -mr-6"> 
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <StatItem icon={Trophy} label="Score" value={score.score.toLocaleString()} />
                <StatItem icon={BarChart} label="WPM" value={score.wpm} />
                <StatItem icon={Target} label="Accuracy" value={`${score.accuracy}%`} />
                <StatItem icon={Clock} label="Time Taken" value={score.timeTaken} />
                <StatItem icon={Signal} label="Difficulty" value={capitalize(score.difficulty)} />
                {score.complexityMultiplier && score.complexityMultiplier > 1 && (
                  <StatItem icon={BrainCircuit} label="Complexity Bonus" value={`x${score.complexityMultiplier.toFixed(2)}`} />
                )}
                <StatItem icon={AlertCircle} label="Uncorrected Errors" value={score.uncorrectedErrors} />
                <StatItem icon={CheckCircle} label="Corrected Errors" value={score.correctedErrors} />
              </div>
              
              <Separator className="my-4" />
              
              <div>
                <h3 className="text-lg font-semibold mb-2 flex items-center">
                  <TextQuote className="mr-2 h-5 w-5 text-primary" />
                  Challenge Text
                </h3>
                <Card className="bg-muted/30 dark:bg-muted/50">
                  <CardContent className="p-3">
                    <ScrollArea className="h-40 sm:h-48 rounded-md border p-3 bg-background">
                      <p className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
                        {score.challengeText}
                      </p>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </div>
          </ScrollArea>
          
          <DialogFooter className="mt-auto pt-4 border-t flex justify-between">
            <Button onClick={() => setIsChallengeDialogOpen(true)}>
              <Users className="mr-2 h-4 w-4" />
              Challenge Friends
            </Button>
            <Button onClick={handlePracticeClick}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Practice this Challenge
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ChallengeFriendsDialog
        isOpen={isChallengeDialogOpen}
        onOpenChange={setIsChallengeDialogOpen}
        challenge={{ text: score.challengeText, difficulty: score.difficulty }}
      />
    </>
  );
}

    