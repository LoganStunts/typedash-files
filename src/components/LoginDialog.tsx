
"use client";

import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { Loader2, AlertTriangle, CheckCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string(),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

const resetPasswordSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
});

type ResetPasswordFormInputs = z.infer<typeof resetPasswordSchema>;

interface LoginDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToSignup: () => void;
  onGuestContinue: () => void;
}

export default function LoginDialog({ isOpen, onOpenChange, onSwitchToSignup, onGuestContinue }: LoginDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const { login, signInWithGoogle, signInWithFacebook, sendPasswordReset, isFirebaseConfigured } = useAuth();

  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful },
    reset,
    setError,
    clearErrors,
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerReset,
    handleSubmit: handleSubmitReset,
    formState: { errors: errorsReset },
    reset: resetResetForm,
  } = useForm<ResetPasswordFormInputs>({
    resolver: zodResolver(resetPasswordSchema),
  });
  
  useEffect(() => {
    if (!isOpen) {
      reset();
      resetResetForm();
      setIsLoading(false);
      setIsGoogleLoading(false);
      setIsFacebookLoading(false);
      setIsForgotPassword(false); 
      setResetEmailSent(false);
    }
  }, [isOpen, reset, resetResetForm]);
  
  useEffect(() => {
    if (isSubmitSuccessful) {
        reset(); 
    }
  }, [isSubmitSuccessful, reset]);

  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    if (!isFirebaseConfigured) return;

    if (!data.password) {
        setError("password", { type: "manual", message: "Password is required." });
        return;
    }

    setIsLoading(true);
    clearErrors("root.serverError"); 
    try {
      await login(data.email, data.password);
      onOpenChange(false);
    } catch (error: any) {
      let errorMessage = "Failed to log in. Please try again.";
      if (error.code === 'auth/invalid-credential') {
        errorMessage = "Invalid email or password.";
      } else if (error.code === 'auth/invalid-api-key') {
        errorMessage = "Firebase API Key is invalid. Please contact support.";
      }
      setError("root.serverError", { type: "manual", message: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const onResetPasswordSubmit: SubmitHandler<ResetPasswordFormInputs> = async (data) => {
    if (!isFirebaseConfigured) return;
    setIsLoading(true);
    try {
      await sendPasswordReset(data.email);
      setResetEmailSent(true);
      // After a brief delay to show the success message, reload the page.
      setTimeout(() => {
        window.location.reload();
      }, 2500);
    } catch (error: any) {
      console.error("Password reset error:", error);
      setIsLoading(false); // Only stop loading if there's an error
    }
  };


  const handleSocialLogin = async (provider: "google" | "facebook") => {
    if (!isFirebaseConfigured) return;
    if (provider === "google") setIsGoogleLoading(true);
    if (provider === "facebook") setIsFacebookLoading(true);

    try {
      await (provider === "google" ? signInWithGoogle() : signInWithFacebook());
      onOpenChange(false); // Close dialog on success
    } catch (error: any) {
       let errorMessage = `Failed to sign in with ${provider}. Please try again.`;
       if (error.code === 'auth/account-exists-with-different-credential') {
        errorMessage = 'An account already exists with the same email address but different sign-in credentials. Try signing in with a different method linked to this email.';
      } else if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = 'Sign-in popup closed before completion.';
      } else if (error.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Sign-in process was cancelled. Only one popup can be open at a time.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = `${provider.charAt(0).toUpperCase() + provider.slice(1)} sign-in is not enabled in your Firebase project. Please enable it in the Firebase console (Authentication > Sign-in method).`;
      } else if (error.code === 'auth/invalid-credential' && (provider === 'facebook')) {
         errorMessage = 'Facebook login failed. This often means your Facebook App ID/Secret is not correctly configured in Firebase, or your Facebook App settings (like OAuth redirect URIs) are incorrect. Please check both your Firebase and Facebook Developer dashboards.';
      }
      setError("root.serverError", { type: "manual", message: errorMessage });
    } finally {
      if (provider === "google") setIsGoogleLoading(false);
      if (provider === "facebook") setIsFacebookLoading(false);
    }
  };

  const handleInputChange = () => {
    if (errors.root?.serverError) {
      clearErrors("root.serverError");
    }
    if (errors.password) {
        clearErrors("password");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <DialogTitle className="text-3xl font-headline text-primary">
            {isForgotPassword ? "Reset Password" : "Login"}
          </DialogTitle>
          <DialogDescription>
            {isForgotPassword ? "Enter your email to receive a reset link." : "Access your TypeDash account."}
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          {!isFirebaseConfigured && (
            <div className="mb-4 p-3 sm:p-4 bg-destructive/10 border border-destructive text-destructive rounded-md flex items-start space-x-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm sm:text-base">Firebase Not Configured</p>
                <p className="text-xs sm:text-sm">Authentication is currently disabled. Contact support if this issue persists.</p>
              </div>
            </div>
          )}

          {isForgotPassword ? (
            resetEmailSent ? (
              <div className="flex flex-col items-center justify-center text-center space-y-3 h-32">
                  <CheckCircle className="h-10 w-10 text-green-500" />
                  <p className="font-medium">Success! Reset link sent.</p>
                  <p className="text-sm text-muted-foreground">The page will now refresh...</p>
                  <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : (
            <form onSubmit={handleSubmitReset(onResetPasswordSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="email-reset">Email</Label>
                <Input id="email-reset" type="email" {...registerReset("email")} placeholder="you@example.com" disabled={!isFirebaseConfigured || isLoading} />
                {errorsReset.email && <p className="text-sm text-destructive">{errorsReset.email.message}</p>}
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 mt-6" disabled={isLoading || !isFirebaseConfigured}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Send Reset Link"}
              </Button>
            </form>
            )
          ) : (
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="space-y-4 sm:space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="email-login">Email</Label>
                      <Input id="email-login" type="email" {...register("email")} placeholder="you@example.com" disabled={!isFirebaseConfigured || isLoading} onChange={handleInputChange} />
                      {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password-login">Password</Label>
                      <Input id="password-login" type="password" {...register("password")} placeholder="••••••••" disabled={!isFirebaseConfigured || isLoading} onChange={handleInputChange} />
                      {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
                    </div>
                    {errors.root?.serverError && (
                        <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                            <p>{errors.root.serverError.message}</p>
                        </div>
                    )}
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Login"}
                    </Button>
                </div>
              </form>
          )}
        </div>
        <DialogFooter className="px-6 pb-4 sm:flex-col sm:items-center sm:space-y-2">
          {isForgotPassword ? (
            !resetEmailSent && (
              <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={() => setIsForgotPassword(false)}>
                Back to Login
              </Button>
            )
          ) : (
            <>
              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Button variant="link" className="p-0 h-auto text-primary" onClick={onSwitchToSignup}>
                  Sign up
                </Button>
              </p>
              <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={() => setIsForgotPassword(true)}>
                Forgot Password?
              </Button>
              <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={onGuestContinue}>
                Or continue as Guest
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                By logging in, you agree to our{" "}
                <a href="/tos" className="font-medium text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                  Terms of Service
                </a>.
              </p>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

    