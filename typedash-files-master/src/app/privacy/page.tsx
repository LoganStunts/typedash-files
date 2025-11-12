
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 bg-background text-foreground">
      <Card className="w-full max-w-3xl shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl sm:text-3xl font-headline text-primary">Privacy Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm md:text-base">
          <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          
          <h2 className="text-xl font-semibold mt-4">1. Introduction</h2>
          <p>Your privacy is important to us. This Privacy Policy explains how TypeDash ("we," "us," or "our") collects, uses, and discloses your information when you use our Service. By using the Service, you agree to the collection and use of information in accordance with this policy.</p>

          <h2 className="text-xl font-semibold mt-4">2. Information We Collect</h2>
          <p>We collect the following types of information:</p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li><strong>Account Information:</strong> When you register an account, we collect your email address and the display name you provide. If you sign in with a third-party service like Google or Facebook, we receive information from that service, such as your public profile name and email address.</li>
            <li><strong>User Content:</strong> We collect your display name and your typing test results (scores, WPM, accuracy) to display on our leaderboards and in your user profile.</li>
            <li><strong>Guest Data:</strong> If you use the Service as a guest, your chosen guest name, avatar, and scores are stored only in your browser's local/session storage. This data is not sent to our servers.</li>
            <li><strong>Usage Data:</strong> We may collect anonymous data about how you interact with our Service to help us improve it.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-4">3. How We Use Your Information</h2>
          <p>We use the information we collect to:</p>
          <ul className="list-disc list-inside space-y-2 pl-4">
            <li>Provide, operate, and maintain our Service.</li>
            <li>Create and manage your account and authenticate you.</li>
            <li>Display your scores on public leaderboards and track your personal progress.</li>
            <li>Moderate content and ensure fair play.</li>
            <li>Communicate with you, including for password resets.</li>
          </ul>

          <h2 className="text-xl font-semibold mt-4">4. Data Storage and Security</h2>
          <p>Your data is stored using Firebase, a Google platform, which employs industry-standard security measures to protect your information. We do not share your personal information with third parties for marketing purposes.</p>

          <h2 className="text-xl font-semibold mt-4">5. Your Rights</h2>
          <p>You have the right to access and control your data. You can update your display name and avatar through your profile page. You also have the right to permanently delete your account and all associated data directly from your profile page.</p>
          
          <h2 className="text-xl font-semibold mt-4">6. Cookies and Local Storage</h2>
          <p>We use browser local and session storage to manage your session (e.g., keeping you logged in), store your preferences (like theme), and save local scores if you are playing as a guest.</p>

          <h2 className="text-xl font-semibold mt-4">7. Changes to This Policy</h2>
          <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.</p>

          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
