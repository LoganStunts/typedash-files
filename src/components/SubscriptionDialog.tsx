
"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Zap, CheckCircle, ExternalLink } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";

interface SubscriptionDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function SubscriptionDialog({ isOpen, onOpenChange }: SubscriptionDialogProps) {
  const { currentUser, activateSubscription, isFirebaseConfigured, isOnline } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSubscribed = currentUser?.subscription?.status === 'active';
  const expiryDate = currentUser?.subscription?.expiryDate;

  const handleSubscribe = async () => {
    if (!isFirebaseConfigured || !isOnline) return;

    setIsLoading(true);
    setError(null);
    try {
      await activateSubscription();
      // No need to close dialog, it will re-render with success state
    } catch (e: any) {
      setError(e.message || "An error occurred during subscription.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageSubscription = () => {
    // This is where you would link to the Google Play Store subscription management page.
    // For now, it's just a placeholder link.
    window.open("https://play.google.com/store/account/subscriptions", "_blank");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl font-headline text-primary">
            <Zap className="h-6 w-6" />
            TypeDash Pro
          </DialogTitle>
          <DialogDescription>
            {isSubscribed
              ? "You have access to all Pro features."
              : "Unlock an ad-free experience and support the development of TypeDash."}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <Card className="shadow-lg bg-gradient-to-br from-primary/10 to-accent/10">
            <CardContent className="p-6">
              <div className="flex flex-col items-center text-center space-y-4">
                {isSubscribed ? (
                  <>
                    <CheckCircle className="h-16 w-16 text-green-500" />
                    <h3 className="text-xl font-bold">You are a Pro Member!</h3>
                    <p className="text-muted-foreground">
                      Your ad-free experience is active.
                      {expiryDate && ` Your subscription is valid until ${new Date(expiryDate).toLocaleDateString()}.`}
                    </p>
                    <Button onClick={handleManageSubscription} variant="outline">
                      Manage Subscription <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Badge variant="default" className="text-sm bg-accent text-accent-foreground">YEARLY PLAN</Badge>
                    <div className="flex items-baseline space-x-2">
                        <p className="text-4xl font-bold">$9.99</p>
                        <p className="text-muted-foreground">/ year</p>
                    </div>
                    <ul className="text-sm text-left space-y-2 list-disc list-inside">
                      <li>Completely Ad-Free Experience</li>
                      <li>Priority Support</li>
                      <li>Support Future Development</li>
                    </ul>
                    <Button onClick={handleSubscribe} disabled={isLoading || !isOnline} className="w-full">
                      {isLoading ? <Loader2 className="animate-spin" /> : "Go Ad-Free"}
                    </Button>
                  </>
                )}
                 {error && <p className="text-sm text-destructive mt-2">{error}</p>}
                 {!isOnline && !isSubscribed && (
                    <p className="text-xs text-muted-foreground mt-2">
                        You must be online to subscribe.
                    </p>
                 )}
              </div>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
