# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

## Enabling Push Notifications (Optional)

This project is set up to support web push notifications for reminders. To make this feature work, you need to generate VAPID keys.

1.  **Install `web-push` globally (if you haven't already):**
    ```bash
    npm install -g web-push
    ```

2.  **Generate VAPID keys:**
    Run the following command in your terminal:
    ```bash
    npx web-push generate-vapid-keys
    ```

3.  **Update your environment file:**
    The command will output a public and a private key. Copy these values into your `.env` file:

    ```env
    # .env
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=PASTE_YOUR_PUBLIC_KEY_HERE
    VAPID_PRIVATE_KEY=PASTE_YOUR_PRIVATE_KEY_HERE
    ```

After adding the keys, the "Enable Notifications" button in the app's settings menu will be able to subscribe users.
