
"use client";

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
import { Code, Smartphone, ExternalLink } from "lucide-react";

interface DevNotesDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export default function DevNotesDialog({ isOpen, onOpenChange }: DevNotesDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Code /> Developer Notes
          </DialogTitle>
          <DialogDescription>
            How to wrap this PWA into a native Android app using a WebView.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-grow pr-6 -mr-6 text-sm">
          <div className="space-y-6 py-4">
            <div>
              <h3 className="font-semibold text-lg mb-2">Concept: The Hybrid App</h3>
              <p className="text-muted-foreground">
                The goal is to create a native Android "shell" whose only purpose is to display this web application in a full-screen browser view (a WebView). This gives you an installable <kbd>.apk</kbd> that can be distributed, while all the app's logic and UI remain in this Next.js project. This is a common and powerful strategy.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-2">Method 1: Manual Android Studio Setup (Full Control)</h3>
              <ol className="list-decimal list-inside space-y-3 text-muted-foreground">
                <li>
                  <strong className="text-foreground">Install Android Studio:</strong> Download and set up the official Android IDE.
                </li>
                <li>
                  <strong className="text-foreground">Create a New Project:</strong> Start a new, empty project in Android Studio, selecting Kotlin as the language.
                </li>
                <li>
                  <strong className="text-foreground">Add WebView to Layout:</strong> In your main layout file (e.g., <kbd>activity_main.xml</kbd>), add a <kbd>WebView</kbd> component that fills the entire screen.
                </li>
                <li>
                  <strong className="text-foreground">Configure the WebView in your Activity:</strong> In <kbd>MainActivity.kt</kbd>, find your WebView and configure it:
                  <pre className="mt-2 p-2 bg-muted rounded-md text-xs overflow-x-auto">
                    <code>
{`val webView: WebView = findViewById(R.id.my_webview)
// Enable JavaScript
webView.settings.javaScriptEnabled = true
// Load your deployed PWA URL
webView.loadUrl("https://YOUR_DEPLOYED_URL_HERE")`}
                    </code>
                  </pre>
                </li>
                 <li>
                  <strong className="text-foreground">Handle Permissions:</strong> Add the internet permission to your <kbd>AndroidManifest.xml</kbd> file so the WebView can access your URL:
                  <pre className="mt-2 p-2 bg-muted rounded-md text-xs overflow-x-auto">
                    <code>
{`<uses-permission android:name="android.permission.INTERNET" />`}
                    </code>
                  </pre>
                </li>
                 <li>
                  <strong className="text-foreground">Build and Run:</strong> Build your <kbd>.apk</kbd> file. You now have a native app that is a shell for your web experience!
                </li>
              </ol>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-2">Method 2: Using a Tool like Capacitor (Faster)</h3>
              <p className="text-muted-foreground mb-2">
                Tools like <a href="https://capacitorjs.com/" target="_blank" rel="noopener noreferrer" className="text-primary underline">Capacitor</a> automate the process of creating the native shell. It's a great alternative if you don't want to manage the Android project manually.
              </p>
              <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
                  <li>Install Capacitor into this project: <kbd>npm install @capacitor/core @capacitor/cli @capacitor/android</kbd></li>
                  <li>Initialize Capacitor: <kbd>npx cap init [appName] [appId]</kbd></li>
                  <li>Build the web assets: <kbd>npm run build</kbd></li>
                  <li>Add the Android platform: <kbd>npx cap add android</kbd></li>
                  <li>Open the native project: <kbd>npx cap open android</kbd></li>
                  <li>Capacitor generates an Android Studio project for you with the WebView already configured. You can then build your <kbd>.apk</kbd> from there.</li>
              </ol>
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
