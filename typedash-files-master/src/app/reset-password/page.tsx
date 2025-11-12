
"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { auth } from "@/lib/firebase";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, AlertTriangle, CheckCircle, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import LoginDialog from "@/components/LoginDialog";

const resetPasswordSchema = z.object({
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type ResetFormInputs = z.infer<typeof resetPasswordSchema>;

type PageStatus = "loading" | "invalid_link" | "ready" | "submitting" | "success" | "error";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oobCode = searchParams.get('oobCode');

  const [status, setStatus] = useState<PageStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ResetFormInputs>({
    resolver: zodResolver(resetPasswordSchema),
  });

  useEffect(() => {
    const verifyCode = async () => {
      if (!auth) {
        setErrorMessage("Authentication service is not available.");
        setStatus("error");
        return;
      }
      if (!oobCode) {
        setStatus("invalid_link");
        return;
      }
      try {
        await verifyPasswordResetCode(auth, oobCode);
        setStatus("ready");
      } catch (error) {
        setStatus("invalid_link");
        console.error("Invalid password reset code:", error);
      }
    };
    verifyCode();
  }, [oobCode]);

  const onSubmit: SubmitHandler<ResetFormInputs> = async (data) => {
    if (status !== 'ready' || !oobCode || !auth) return;

    setStatus("submitting");
    setErrorMessage(null);
    try {
      await confirmPasswordReset(auth, oobCode, data.password);
      setStatus("success");
      reset(); // Explicitly reset the form state on success
    } catch (error: any) {
      setStatus("error");
      let msg = "An unexpected error occurred. Please try again.";
      if (error.code === 'auth/expired-action-code') {
        msg = "This password reset link has expired. Please request a new one.";
      } else if (error.code === 'auth/invalid-action-code') {
        msg = "This password reset link is invalid or has already been used.";
      } else if (error.code === 'auth/user-disabled') {
        msg = "This account has been disabled.";
      }
      setErrorMessage(msg);
      console.error("Error confirming password reset:", error);
    }
  };

  const renderContent = () => {
    switch (status) {
      case "loading":
        return (
          <div className="flex flex-col items-center justify-center h-48">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-muted-foreground">Verifying link...</p>
          </div>
        );
      case "invalid_link":
        return (
          <div className="text-center space-y-4">
            <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
            <CardTitle>Invalid or Expired Link</CardTitle>
            <CardDescription>
              This password reset link is not valid. It may have expired or already been used. Please request a new password reset link.
            </CardDescription>
            <Button asChild>
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        );
      case "success":
        return (
          <div className="text-center space-y-4">
            <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
            <CardTitle>Password Reset Successfully!</CardTitle>
            <CardDescription>
              Your password has been changed. You can now log in with your new password.
            </CardDescription>
            <Button onClick={() => setIsLoginDialogOpen(true)}>
              Proceed to Login
            </Button>
          </div>
        );
      case "error":
        return (
          <div className="text-center space-y-4">
            <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
            <CardTitle>An Error Occurred</CardTitle>
            <CardDescription className="text-destructive">
              {errorMessage || "Something went wrong. Please try again."}
            </CardDescription>
            <Button asChild variant="outline">
              <Link href="/">Back to Home</Link>
            </Button>
          </div>
        );
      case "ready":
      case "submitting":
        return (
          <>
            <CardTitle>Reset Your Password</CardTitle>
            <CardDescription>Enter a new password for your account.</CardDescription>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-4">
                {errors.root?.message && (
                    <div className="flex items-center gap-x-2 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                        <p>{errors.root.message}</p>
                    </div>
                )}
              <div className="relative space-y-2">
                <Label htmlFor="password">New Password</Label>
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  {...register("password")}
                  placeholder="••••••••"
                  className="pr-10"
                  disabled={status === "submitting"}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-6 h-7 px-2 text-muted-foreground hover:bg-transparent"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={status === "submitting"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
              </div>
              <div className="relative space-y-2">
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...register("confirmPassword")}
                  placeholder="••••••••"
                  className="pr-10"
                  disabled={status === "submitting"}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-6 h-7 px-2 text-muted-foreground hover:bg-transparent"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  disabled={status === "submitting"}
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
                {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" className="w-full" disabled={status === "submitting"}>
                {status === "submitting" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Set New Password"}
              </Button>
            </form>
          </>
        );
    }
  };

  return (
    <>
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center" />
          <CardContent className="p-8">
            {renderContent()}
          </CardContent>
        </Card>
      </main>
      <LoginDialog
        isOpen={isLoginDialogOpen}
        onOpenChange={(open) => {
          setIsLoginDialogOpen(open);
          if (!open) {
            router.push('/'); // Redirect to home after closing the login dialog
          }
        }}
        onSwitchToSignup={() => { /* Not needed on this page */ }}
        onGuestContinue={() => { /* Not needed on this page */ }}
        isOnline={true}
      />
    </>
  );
}
