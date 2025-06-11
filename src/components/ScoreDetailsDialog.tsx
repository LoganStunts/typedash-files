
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
import type { ScoreEntry } from "@/types";
import { format } from "date-fns";
import { CalendarDays, Clock, Target, BarChart, AlertCircle, CheckCircle, TextQuote } from "lucide-react";

interface ScoreDetailsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  score: ScoreEntry | null;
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


export default function ScoreDetailsDialog({ isOpen, onOpenChange, score }: ScoreDetailsDialogProps) {
  if (!score) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl">Score Details</DialogTitle>
          <DialogDescription>
            Detailed performance for {score.userEmail || 'Anonymous'} on {score.timestamp instanceof Date ? format(score.timestamp, "MMM d, yyyy 'at' HH:mm") : 'N/A'}.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="flex-grow pr-6 -mr-6"> {/* Add padding for scrollbar */}
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <StatItem icon={BarChart} label="WPM" value={score.wpm} />
              <StatItem icon={Target} label="Accuracy" value={`${score.accuracy}%`} />
              <StatItem icon={Clock} label="Time Taken" value={score.timeTaken} />
              <StatItem icon={TextQuote} label="Challenge Words" value={score.challengeWordCount} />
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
        
        <DialogFooter className="mt-auto pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Minimal Card and CardContent for local use if not globally available or to avoid circular deps.
// These should ideally come from your UI library.
const Card: React.FC<{ className?: string, children: React.ReactNode }> = ({ className, children }) => (
  <div className={`rounded-lg border bg-card text-card-foreground shadow-sm ${className}`}>
    {children}
  </div>
);

const CardContent: React.FC<{ className?: string, children: React.ReactNode }> = ({ className, children }) => (
  <div className={`p-6 pt-0 ${className}`}>
    {children}
  </div>
);
