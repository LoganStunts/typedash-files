
"use client";

import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { Loader2, AlertTriangle, WifiOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { validateUserName } from "@/ai/flows/validate-user-name-flow";

const profileSchema = z.object({
  displayName: z.string()
    .min(3, { message: "Name must be at least 3 characters." })
    .max(16, { message: "Name must be 16 characters or less." })
    .regex(/^[a-zA-Z0-9 _-]+$/, { message: "Name can only contain letters, numbers, spaces, hyphens, and underscores." }),
});

type ProfileFormInputs = z.infer<typeof profileSchema>;

interface CompleteProfileDialogProps {
  isOpen: boolean;
  isOnline: boolean;
}

export default function CompleteProfileDialog({ isOpen, isOnline }: CompleteProfileDialogProps) {
  const { currentUser, completeInitialSetup, isFirebaseConfigured, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
    reset,
  } = useForm<ProfileFormInputs>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: "",
    }
  });

  useEffect(() => {
    // Pre-fill with a suggestion if available, e.g., from a social provider's name.
    if (isOpen && currentUser?.displayName) {
      // Suggest a sanitized version of the display name.
      const suggestedName = currentUser.displayName
        .split(' ')[0] // Take the first name
        .replace(/[^a-zA-Z0-9 _-]/g, '') // Sanitize to allowed chars
        .substring(0, 16); // Truncate
      reset({ displayName: suggestedName });
    }
  }, [isOpen, currentUser, reset]);

  const onSubmit: SubmitHandler<ProfileFormInputs> = async (data) => {
    if (!isFirebaseConfigured || !currentUser || !isOnline) return;
    setIsLoading(true);
    clearErrors();

    try {
      const validationResult = await validateUserName({ name: data.displayName, userIdToExclude: currentUser.uid });
      if (!validationResult.isValid) {
        setError("displayName", {
          type: "manual",
          message: validationResult.reason || "This name is not available.",
        });
        return;
      }
      
      // Call the new context function to finalize setup
      await completeInitialSetup(data.displayName);

      // The dialog will close automatically via the `isOpen` prop changing in the parent
    } catch (error: any) {
      setError("root.serverError", { type: "manual", message: "An unexpected error occurred. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    // No need to close dialog, as the app state will change and unmount this component.
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent 
        className="sm:max-w-md"
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center">
          <DialogTitle className="text-2xl font-headline text-primary">Complete Your Profile</DialogTitle>
          <DialogDescription>
            Choose a unique display name to continue. This name will be shown on leaderboards and cannot be changed later.
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
             {!isOnline && (
                <div className="flex items-center justify-center gap-x-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                    <WifiOff className="h-4 w-4 flex-shrink-0" />
                    <p>You are offline. Please reconnect to complete setup.</p>
                </div>
            )}
            {errors.root?.serverError && (
                <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                    <p>{errors.root.serverError.message}</p>
                </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="displayName-complete">Display Name</Label>
              <Input
                id="displayName-complete"
                type="text"
                {...register("displayName")}
                placeholder="Your public name"
                disabled={!isFirebaseConfigured || isLoading || !isOnline}
                onChange={() => clearErrors("displayName")}
                autoFocus
              />
              <p className="text-xs text-muted-foreground pt-1">
                Up to 16 characters. Use letters, numbers, spaces, hyphens (-), and underscores (_).
              </p>
              {errors.displayName && <p className="text-sm text-destructive mt-1">{errors.displayName.message}</p>}
            </div>
            
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading || !isFirebaseConfigured || !isOnline}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save and Continue"}
            </Button>
          </form>

          <div className="mt-4 text-center">
            <Button variant="link" size="sm" className="text-xs text-muted-foreground" onClick={handleLogout}>
              Cancel and Log Out
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
