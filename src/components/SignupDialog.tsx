
"use client";

import { useState, useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/context/AuthContext";
import { Loader2, AlertTriangle, Eye, EyeOff, WifiOff, CheckCircle, ArrowLeft } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

const signupSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
  agreeToTOS: z.boolean().refine((val) => val === true, {
    message: "You must accept the Terms of Service to sign up.",
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"], 
});

type SignupFormInputs = z.infer<typeof signupSchema>;

interface SignupDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToLogin: () => void;
  onGuestContinue: () => void;
  isOnline: boolean;
}

export default function SignupDialog({ isOpen, onOpenChange, onSwitchToLogin, onGuestContinue, isOnline }: SignupDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isFacebookLoading, setIsFacebookLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const { signup, signInWithGoogle, signInWithFacebook, isFirebaseConfigured } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitSuccessful },
    setValue,
    setError,
    clearErrors,
    reset,
  } = useForm<SignupFormInputs>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      email: "",
      agreeToTOS: false,
    }
  });

  useEffect(() => {
    // Ensure the form is completely reset whenever the dialog is closed.
    if (!isOpen) {
      setTimeout(() => {
        reset();
        setIsLoading(false);
        setIsGoogleLoading(false);
        setIsFacebookLoading(false);
        setShowPassword(false);
        setShowConfirmPassword(false);
        setSignupSuccess(false);
      }, 150); // Delay slightly to allow closing animation
    }
  }, [isOpen, reset]);

  useEffect(() => {
    if (isSubmitSuccessful && signupSuccess) {
        reset();
    }
  }, [isSubmitSuccessful, signupSuccess, reset]);

  const onSubmit: SubmitHandler<SignupFormInputs> = async (data) => {
    if (!isFirebaseConfigured || !isOnline) return;
    setIsLoading(true);
    clearErrors();

    try {
      await signup(data.email, data.password);
      setSignupSuccess(true);
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        setError("email", {
            type: "manual",
            message: "This email is already registered. Try logging in.",
        });
      } else if (error.code === 'auth/account-exists-with-different-credential') {
        setError("email", {
            type: "manual",
            message: 'This email is registered with a different sign-in method. Try logging in with Google or Facebook.',
        });
      } else {
        const errorMessage = error.code === "auth/invalid-api-key"
          ? "Firebase API Key is invalid. Please contact support."
          : "Failed to sign up. Please try again.";
        setError("root.serverError", { type: "manual", message: errorMessage });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialSignup = async (provider: "google" | "facebook") => {
    if (!isFirebaseConfigured || !isOnline) return;
    if (provider === "google") setIsGoogleLoading(true);
    if (provider === "facebook") setIsFacebookLoading(true);
    clearErrors("root.serverError");
    try {
      await (provider === "google" ? signInWithGoogle() : signInWithFacebook());
      onOpenChange(false); // Close dialog on success
    } catch (error: any) {
      let errorMessage = `Failed to sign up with ${provider}. Please try again.`;
      if (error.code === 'auth/account-exists-with-different-credential' || error.name === 'AccountExistsWithPassword') {
        errorMessage = 'An account already exists with this email using a different sign-in method. Please sign in with the original method.';
      } else if (error.code === 'auth/popup-closed-by-user') {
        console.log('Sign-up popup closed by user.');
        errorMessage = ''; // Clear any previous error message
      } else if (error.code === 'auth/cancelled-popup-request') {
        errorMessage = 'Sign-up process was cancelled. Only one popup can be open at a time.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = `${provider.charAt(0).toUpperCase() + provider.slice(1)} sign-up is not enabled in your Firebase project. Please enable it in the Firebase console (Authentication > Sign-in method).`;
      } else if (error.code === 'auth/invalid-credential' && (provider === 'facebook')) {
         errorMessage = 'Facebook signup failed. This often means your Facebook App ID/Secret is not correctly configured in Firebase, or your Facebook App settings (like OAuth redirect URIs) are incorrect. Please check both your Firebase and Facebook Developer dashboards.';
      }
      if (errorMessage) {
          setError("root.serverError", { type: "manual", message: errorMessage });
      }
    } finally {
      if (provider === "google") setIsGoogleLoading(false);
      if (provider === "facebook") setIsFacebookLoading(false);
    }
  };
  
  const handleCloseAndSwitchToLogin = () => {
    onOpenChange(false);
    // Use a timeout to ensure the signup dialog is closed before the login dialog opens
    setTimeout(() => {
        onSwitchToLogin();
    }, 150);
  };


  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="sm:max-w-md"
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="text-center">
          <DialogTitle className="text-3xl font-headline text-primary">
            {signupSuccess ? "Check Your Email" : "Create Account"}
          </DialogTitle>
          <DialogDescription>
            {signupSuccess ? "We've sent a verification link to your email address." : "Join TypeDash and start improving your speed."}
          </DialogDescription>
        </DialogHeader>
        <div className="px-6 py-4">
           {!isOnline && !signupSuccess && (
             <div className="mb-4 flex items-center justify-center gap-x-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                <WifiOff className="h-4 w-4 flex-shrink-0" />
                <p>Sign up is unavailable offline.</p>
            </div>
          )}
          {!isFirebaseConfigured && !signupSuccess && (
             <div className="mb-4 p-3 sm:p-4 bg-destructive/10 border border-destructive text-destructive rounded-md flex items-start space-x-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm sm:text-base">Firebase Not Configured</p>
                <p className="text-xs sm:text-sm">Authentication is currently disabled. Contact support if this issue persists.</p>
              </div>
            </div>
          )}
          
          {signupSuccess ? (
            <div className="text-center space-y-4">
                <CheckCircle className="mx-auto h-16 w-16 text-green-500" />
                <p className="text-muted-foreground">
                    Please click the link in the email to verify your account. You can close this window.
                </p>
                <Button onClick={handleCloseAndSwitchToLogin} className="w-full">
                    Return to Login
                </Button>
            </div>
          ) : (
            <>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6">
                {errors.root?.serverError && (
                    <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                        <p>{errors.root.serverError.message}</p>
                    </div>
                )}
                <div className="space-y-2">
                <Label htmlFor="email-signup">Email</Label>
                <Input id="email-signup" type="email" {...register("email")} placeholder="you@example.com" disabled={!isFirebaseConfigured || isLoading || !isOnline} onChange={() => clearErrors("email")} />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                </div>
                <div className="relative space-y-2">
                <Label htmlFor="password-signup">Password</Label>
                <Input
                    id="password-signup"
                    type={showPassword ? 'text' : 'password'}
                    {...register("password")}
                    placeholder="••••••••"
                    disabled={!isFirebaseConfigured || isLoading || !isOnline}
                    className="pr-10"
                    onChange={() => clearErrors("password")}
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
                <div className="relative space-y-2">
                <Label htmlFor="confirmPassword-signup">Confirm Password</Label>
                <Input
                    id="confirmPassword-signup"
                    type={showConfirmPassword ? 'text' : 'password'}
                    {...register("confirmPassword")}
                    placeholder="••••••••"
                    disabled={!isFirebaseConfigured || isLoading || !isOnline}
                    className="pr-10"
                    onChange={() => clearErrors("confirmPassword")}
                />
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-6 h-7 px-2 text-muted-foreground hover:bg-transparent"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
                </div>

                <div className="items-top flex space-x-2">
                <Checkbox 
                    id="agreeToTOS-signup"
                    {...register("agreeToTOS")}
                    onCheckedChange={(checked) => {
                    setValue("agreeToTOS", checked as boolean, { shouldValidate: true });
                    }}
                    aria-label="Agree to Terms of Service"
                    disabled={!isFirebaseConfigured || !isOnline}
                />
                <div className="grid gap-1.5 leading-none">
                    <label
                    htmlFor="agreeToTOS-signup"
                    className={`text-sm font-medium leading-none ${!isFirebaseConfigured || !isOnline ? 'text-muted-foreground opacity-50' : 'peer-disabled:cursor-not-allowed peer-disabled:opacity-70'}`}
                    >
                    I agree to the{" "}
                    <a href="/tos" className="font-medium text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                        Terms of Service
                    </a>
                    </label>
                    {errors.agreeToTOS && <p className="text-sm text-destructive">{errors.agreeToTOS.message}</p>}
                </div>
                </div>

                <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign Up"}
                </Button>
            </form>
            
            <div className="my-4 sm:my-6 relative">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs">
                <span className="bg-background px-2 text-muted-foreground">
                    OR SIGN UP WITH
                </span>
                </div>
            </div>

            <div className="space-y-3">
                <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => handleSocialSignup("google")}
                disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}
                >
                {isGoogleLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path></svg>}
                Sign up with Google
                </Button>
                <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => handleSocialSignup("facebook")}
                disabled={isLoading || isGoogleLoading || isFacebookLoading || !isFirebaseConfigured || !isOnline}
                >
                {isFacebookLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="facebook" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="currentColor" d="M504 256C504 119 393 8 256 8S8 119 8 256c0 123.78 90.69 226.38 209.25 245V327.69h-63V256h63v-54.64c0-62.15 37-96.48 93.67-96.48 27.14 0 55.52 4.84 55.52 4.84v61h-31.28c-30.8 0-40.41 19.12-40.41 38.73V256h68.78l-11 71.69h-57.78V501C413.31 482.38 504 379.78 504 256z"></path></svg>}
                Sign up with Facebook
                </Button>
            </div>
            </>
          )}
        </div>
        {!signupSuccess && (
             <DialogFooter className="px-6 pb-4 sm:flex-col sm:items-center sm:space-y-2">
                <Button variant="outline" onClick={onSwitchToLogin} disabled={!isOnline}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Login
                </Button>
                <Button variant="link" className="p-0 h-auto text-sm text-primary" onClick={onGuestContinue}>
                    Or continue as Guest
                </Button>
            </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
