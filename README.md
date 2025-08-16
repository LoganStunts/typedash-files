
# Firebase Studio

This is a Next.js starter project for Firebase Studio.

To get started, take a look at `src/app/page.tsx`.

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

    