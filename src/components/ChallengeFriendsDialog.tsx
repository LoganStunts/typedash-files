
"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { getFriends } from "@/services/friendService";
import { sendChallenge } from "@/services/challengeService";
import type { Friend, Challenge } from "@/types";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, UserCircle, Send } from "lucide-react";

interface ChallengeFriendsDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  challenge: Challenge;
}

export default function ChallengeFriendsDialog({ isOpen, onOpenChange, challenge }: ChallengeFriendsDialogProps) {
  const { currentUser } = useAuth();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (isOpen && currentUser) {
      const fetchFriends = async () => {
        setIsLoading(true);
        const userFriends = await getFriends(currentUser.uid);
        setFriends(userFriends);
        setIsLoading(false);
      };
      fetchFriends();
    }
  }, [isOpen, currentUser]);

  const handleSendChallenge = async () => {
    if (!currentUser || !selectedFriend || !challenge) return;

    setIsSending(true);
    const result = await sendChallenge(currentUser, selectedFriend.friendId, challenge);
    setIsSending(false);

    if (result.success) {
      onOpenChange(false);
      // Optionally, show a success toast or message
    } else {
      // Optionally, show an error message
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Challenge a Friend</DialogTitle>
          <DialogDescription>
            Select a friend to challenge with this typing test.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-64">
          {isLoading ? (
            <div className="flex justify-center items-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : friends.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              You have no friends to challenge.
            </div>
          ) : (
            <div className="space-y-2">
              {friends.map((friend) => (
                <div
                  key={friend.friendId}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer ${
                    selectedFriend?.friendId === friend.friendId
                      ? "bg-primary/20"
                      : "hover:bg-muted/50"
                  }`}
                  onClick={() => setSelectedFriend(friend)}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={friend.photoURL || undefined} alt={friend.displayName} />
                    <AvatarFallback>
                      {friend.displayName ? friend.displayName.substring(0, 2).toUpperCase() : <UserCircle />}
                    </AvatarFallback>
                  </Avatar>
                  <p className="font-semibold">{friend.displayName}</p>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSendChallenge}
            disabled={!selectedFriend || isSending}
          >
            {isSending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Send className="mr-2 h-4 w-4" />
            )}
            Send Challenge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
