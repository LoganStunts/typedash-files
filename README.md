# Firebase Studio

This is a Next.js starter project for Firebase Studio.

To get started, take a look at `src/app/page.tsx`.

---

## Local AI Development with Genkit

This project uses **Genkit** to power its AI features. You can run Genkit locally to test and debug your AI flows without needing to deploy to Firebase. This provides a much faster development cycle.

### Step 1: Set Your Gemini API Key

1.  Obtain a Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey).
2.  Create a file named `.env.local` in the root of the project if it doesn't already exist. You can do this from your terminal:
    ```bash
    touch .env.local
    ```
3.  Add your API key to the `.env.local` file. You can use the following command, making sure to replace `PASTE_YOUR_API_KEY_HERE` with your actual key:
    ```bash
    echo "GEMINI_API_KEY=PASTE_YOUR_API_KEY_HERE" > .env.local
    ```
    Genkit will automatically use this environment variable to authenticate with the Gemini API.

### Step 2: Run the Genkit Developer UI

In a new terminal window, start the Genkit development server. This will also launch the Developer UI, a web-based tool for inspecting and debugging your AI flows.

```bash
npm run genkit:watch
```

This command starts a server, typically on `http://localhost:4000`, where you can view your registered flows, see trace data for each execution, and manually run your flows for testing.

### Step 3: Run the Next.js Application

In a separate terminal window, start the Next.js development server as you normally would:

```bash
npm run dev
```

Your Next.js app (running on `http://localhost:3000` by default) will now communicate with your local Genkit server. When you use features in the app that trigger AI flows (like generating a new typing test), you will see the traces appear in the Genkit Developer UI in real-time.

---

## Enabling Push Notifications (Required for Full Functionality)

This project is set up to support web push notifications for reminders. **This feature will not work, and the "Enable Notifications" button will be disabled, until you generate and add VAPID keys to your project.**

### Step 1: Generate VAPID Keys

If you don't have `web-push` installed globally, you can run the command using `npx`:

```bash
npx web-push generate-vapid-keys
```

This command will output a **Public Key** and a **Private Key**.

### Step 2: Update Your Environment File

Copy the generated keys and paste them into your `.env` file. Create the file if it doesn't exist.

```env
# .env

# This key is shared with the client-side code and is safe to be public.
NEXT_PUBLIC_VAPID_PUBLIC_KEY=PASTE_YOUR_PUBLIC_KEY_HERE

# This key MUST be kept secret and should never be shared publicly.
VAPID_PRIVATE_KEY=PASTE_YOUR_PRIVATE_KEY_HERE
```

After adding the keys and restarting your development server, the "Enable Notifications" button in the app's settings menu will become active and allow users to subscribe.
