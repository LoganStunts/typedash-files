
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";

const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
const appCheckKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_KEY;

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let appCheck: AppCheck | null = null;

// Only initialize Firebase if the API key is provided
if (apiKey && apiKey.trim() !== "") {
  const firebaseConfig = {
    apiKey: apiKey,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  auth = getAuth(app);
  db = getFirestore(app); // Initialize Firestore

  // Initialize App Check only on the client side
  if (typeof window !== 'undefined') {
    // Use debug provider if in development
    if (process.env.NODE_ENV === 'development') {
      console.log("Enabling App Check debug mode.");
      (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }

    if (appCheckKey && appCheckKey.trim() !== "") {
      console.log("Initializing App Check with reCAPTCHA v3 provider.");
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(appCheckKey),
        isTokenAutoRefreshEnabled: true,
      });
    } else {
      console.warn("App Check not initialized. No appCheckKey provided.");
    }
  }

} else {
  // Log a warning for the developer if Firebase is not configured.
  // This will be visible in the server console during build/dev and potentially in the browser console if this module is bundled for client.
  if (typeof window === 'undefined') { // Log on server during init
    console.warn(
      "Firebase API key is missing or empty. Firebase will not be initialized. " +
      "Ensure NEXT_PUBLIC_FIREBASE_API_KEY and other Firebase environment variables are set in your .env.local file."
    );
  }
}

export { app, auth, db, appCheck };
