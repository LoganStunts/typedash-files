
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function TOSPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 bg-background text-foreground">
      <Card className="w-full max-w-2xl shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl sm:text-3xl font-headline text-primary">Terms of Service</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          
          <h2 className="text-xl font-semibold mt-4">1. Introduction</h2>
          <p>Welcome to TypeDash! These Terms of Service ("Terms") govern your use of our website and services (collectively, "Service"). By accessing or using our Service, you agree to be bound by these Terms.</p>

          <h2 className="text-xl font-semibold mt-4">2. Your Account</h2>
          <p>When you create an account with us, you must provide information that is accurate, complete, and current at all times. Failure to do so constitutes a breach of the Terms, which may result in immediate termination of your account on our Service.</p>
          <p>You are responsible for safeguarding the password that you use to access the Service and for any activities or actions under your password, whether your password is with our Service or a third-party service.</p>

          <h2 className="text-xl font-semibold mt-4">3. User Conduct</h2>
          <p>You agree not to use the Service for any unlawful purpose or any purpose prohibited under this clause. You agree not to use the Service in any way that could damage the Service, the business of TypeDash, or any third party.</p>

          <h2 className="text-xl font-semibold mt-4">4. Intellectual Property</h2>
          <p>The Service and its original content (excluding Content provided by users), features, and functionality are and will remain the exclusive property of TypeDash and its licensors. The Service is protected by copyright, trademark, and other laws of both the United States and foreign countries.</p>
          
          <h2 className="text-xl font-semibold mt-4">5. Termination</h2>
          <p>We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>

          <h2 className="text-xl font-semibold mt-4">6. Limitation of Liability</h2>
          <p>In no event shall TypeDash, nor its directors, employees, partners, agents, suppliers, or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.</p>

          <h2 className="text-xl font-semibold mt-4">7. Changes to Terms</h2>
          <p>We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material we will try to provide at least 30 days' notice prior to any new terms taking effect. What constitutes a material change will be determined at our sole discretion.</p>

          <h2 className="text-xl font-semibold mt-4">8. Contact Us</h2>
          <p>If you have any questions about these Terms, please contact us at support@typedash.example.com.</p>

          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/signup">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Sign Up
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
