
"use client";

import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { Loader2, AlertTriangle, CheckCircle, Eye, EyeOff, WifiOff } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
  isOnline: boolean;
}

export default function LoginDialog({ isOpen, onOpenChange, onSwitchToSignup, onGuestContinue, isOnline }: LoginDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const { login, signInWithGoogle, signInWithFacebook, sendPasswordReset, isFirebaseConfigured } = useAuth();

  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetFailedDialogOpen, setIsResetFailedDialogOpen] = useState(false);
  const [isResetSuccessDialogOpen, setIsResetSuccessDialogOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    formState: { errors: errorsReset, isSubmitSuccessful: isResetSubmitSuccessful },
    reset: resetResetForm,
    setError: setResetError,
    clearErrors: clearResetErrors,
  } = useForm<ResetPasswordFormInputs>({
    resolver: zodResolver(resetPasswordSchema),
  });
  
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        reset();
        resetResetForm();
        setIsLoading(false);
        setIsGoogleLoading(false);
        setIsFacebookLoading(false);
        setIsForgotPassword(false); 
        setShowPassword(false);
        setIsResetFailedDialogOpen(false);
        setIsResetSuccessDialogOpen(false);
      }, 150);
    }
  }, [isOpen, reset, resetResetForm]);
  
  useEffect(() => {
    if (isSubmitSuccessful) {
        reset(); 
    }
  }, [isSubmitSuccessful, reset]);

  useEffect(() => {
    if (isResetSubmitSuccessful) {
        resetResetForm();
    }
  }, [isResetSubmitSuccessful, resetResetForm]);


  const onSubmit: SubmitHandler<LoginFormInputs> = async (data) => {
    if (!isFirebaseConfigured || !isOnline) return;

    setIsLoading(true);
    clearErrors("root.serverError"); 
    try {
      await login(data.email, data.password);
      onOpenChange(false);
    } catch (error: any) {
      let errorMessage = "Failed to log in. Please try again.";
      if (error.name === 'auth/email-not-verified') {
        errorMessage = "Please verify your email address before logging in. Check your inbox for the verification link.";
      } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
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
    if (!isFirebaseConfigured || !isOnline) return;
    setIsLoading(true);
    clearResetErrors();
    try {
      await sendPasswordReset(data.email);
      setIsResetSuccessDialogOpen(true);
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        setIsResetFailedDialogOpen(true);
      } else {
        setResetError("root.serverError", {
          type: "manual",
          message: "Failed to send reset email. Please try again later.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };


  const handleSocialLogin = async (provider: "google" | "facebook") => {
    if (!isFirebaseConfigured || !isOnline) return;
    if (provider === "google") setIsGoogleLoading(true);
    if (provider === "facebook") setIsFacebookLoading(true);
    clearErrors("root.serverError"); 

    try {
      await (provider === "google" ? signInWithGoogle() : signInWithFacebook());
      onOpenChange(false);
    } catch (error: any) {
       let errorMessage = `Failed to sign in with ${provider}. Please try again.`;
       if (error.code === 'auth/account-exists-with-different-credential' || error.name === 'AccountExistsWithPassword') {
        errorMessage = 'An account already exists with this email using a different sign-in method. Please sign in with the original method.';
      } else if (error.code === 'auth/popup-closed-by-user') {
        console.log('Sign-in popup closed by user.');
        errorMessage = ''; 
      } else if (error.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Sign-in process was cancelled. Only one popup can be open at a time.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = `${provider.charAt(0).toUpperCase() + provider.slice(1)} sign-in is not enabled in your Firebase project. Please enable it in the Firebase console (Authentication > Sign-in method).`;
      } else if (error.code === 'auth/invalid-credential' && (provider === 'facebook')) {
         errorMessage = 'Facebook login failed. This often means your Facebook App ID/Secret is not correctly configured in Firebase, or your Facebook App settings (like OAuth redirect URIs) are incorrect. Please check both your Firebase and Facebook Developer dashboards.';
      }
      
      if (errorMessage) {
          setError("root.serverError", { type: "manual", message: errorMessage });
      }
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
    if (errorsReset.root?.serverError) {
        clearResetErrors("root.serverError");
    }
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-md"
        showCloseButton={!isForgotPassword}
        onEscapeKeyDown={isForgotPassword ? (e) => e.preventDefault() : undefined}
        onPointerDownOutside={isForgotPassword ? (e) => e.preventDefault() : undefined}
      >
        <DialogHeader className="text-center">
          <DialogTitle className="text-3xl font-headline text-primary">
            {isForgotPassword ? "Reset Password" : "Login"}
          </DialogTitle>
          <DialogDescription>
            {isForgotPassword ? "Enter your email to receive a password reset link." : "Access your TypeDash account."}
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
          {!isOnline && (
             <div className="mb-4 flex items-center justify-center gap-x-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                <WifiOff className="h-4 w-4 flex-shrink-0" />
                <p>Authentication is unavailable offline.</p>
            </div>
          )}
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
            <form onSubmit={handleSubmitReset(onResetPasswordSubmit)}>
              {errorsReset.root?.serverError && (
                  <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive mb-4">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <p>{errorsReset.root.serverError.message}</p>
                  </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="email-reset">Email</Label>
                <Input id="email-reset" type="email" {...registerReset("email")} placeholder="you@example.com" disabled={!isFirebaseConfigured || isLoading || !isOnline} onChange={handleInputChange}/>
                {errorsReset.email && <p className="text-sm text-destructive">{errorsReset.email.message}</p>}
              </div>
              <Button type="submit" className="w-full bg-primary hover:bg-primary/90 mt-6" disabled={isLoading || !isFirebaseConfigured || !isOnline}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)}>
                <div className="space-y-4 sm:space-y-6">
                    {errors.root?.serverError && (
                        <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                            <p>{errors.root.serverError.message}</p>
                        </div>
                    )}
                    <div className="space-y-2">
                      <Label htmlFor="email-login">Email</Label>
                      <Input id="email-login" type="email" {...register("email")} placeholder="you@example.com" disabled={!isFirebaseConfigured || isLoading || !isOnline} onChange={handleInputChange} />
                      {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                    </div>
                    <div className="relative space-y-2">
                      <Label htmlFor="password-login">Password</Label>
                      <Input
                        id="password-login"
                        type={showPassword ? 'text' : 'password'}
                        {...register("password")}
                        placeholder="••••••••"
                        disabled={!isFirebaseConfigured || isLoading || !isOnline}
                        onChange={handleInputChange}
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-1 top-6 h-7 px-2 text-muted-foreground hover:bg-transparent"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </Button>
                      {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
                    </div>
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}>
                      {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Login"}
                    </Button>
                </div>
              </form>
          )}
        </div>
        <DialogFooter className="px-6 pb-4 sm:flex-col sm:items-center sm:space-y-2">
          {isForgotPassword ? (
            <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={() => { setIsForgotPassword(false); clearResetErrors(); }}>
              Back to Login
            </Button>
          ) : (
            <>
              <p className="text-center text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Button variant="link" className="p-0 h-auto text-primary" onClick={onSwitchToSignup} disabled={!isOnline}>
                  Sign up
                </Button>
              </p>
              <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={() => setIsForgotPassword(true)} disabled={!isOnline}>
                Forgot Password?
              </Button>
              <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={onGuestContinue}>
                Or continue as Guest
              </Button>
              <div className="my-2 relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-background px-2 text-muted-foreground">
                    OR
                  </span>
                </div>
              </div>
              <div className="space-y-3 w-full">
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => handleSocialLogin("google")}
                  disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}
                >
                  {isGoogleLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path></svg>}
                  Login with Google
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full" 
                  onClick={() => handleSocialLogin("facebook")}
                  disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}
                >
                  {isFacebookLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="facebook" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="currentColor" d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"></path></svg>}
                  Login with Facebook
                </Button>
              </div>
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
    <AlertDialog open={isResetFailedDialogOpen} onOpenChange={setIsResetFailedDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Account Not Found</AlertDialogTitle>
            <AlertDialogDescription>
              A password reset link was not sent because there is no account registered with this email address. Please try a different email or sign up for a new account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => {
              setIsResetFailedDialogOpen(false);
              setIsForgotPassword(false);
            }}>
              Login
            </AlertDialogAction>
            <AlertDialogAction onClick={() => {
              setIsResetFailedDialogOpen(false);
              onSwitchToSignup();
            }}>
              Sign Up
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={isResetSuccessDialogOpen} onOpenChange={setIsResetSuccessDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Check Your Email</AlertDialogTitle>
            <AlertDialogDescription>
              A password reset link has been sent to your email address if an account exists. Please follow the instructions in the email to reset your password.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setIsResetSuccessDialogOpen(false)}>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
