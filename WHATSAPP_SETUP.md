# WhatsApp Business Cloud API

The main Firebase Hosting site forwards `/webhooks/whatsapp` to the `whatsappWebhook` Cloud Function. The function supports Meta's GET verification handshake and signed POST notifications. Guests can message `book` to request a table or `order` to browse available dishes, place a meal order, and receive a Paystack payment link. Send `pay` to reopen a pending payment link, `status` to check activity, or `cancel booking` / `cancel order` to request a cancellation. No Life Café account is required. A customer can send `link account` in WhatsApp and enter the six-digit code in the website's Account panel to attach WhatsApp orders and bookings to a website account. WhatsApp-originated orders and reservations receive payment and staff status updates while Meta's 24-hour customer-service window is open. Guest chat sessions are cleaned up after 14 days.

## Configure Meta, Paystack, and Firebase

The Firebase project needs an active Cloud Billing account (Blaze plan) to deploy Cloud Functions.

1. Create or select a Meta app with the WhatsApp product, add a WhatsApp Business phone number, and obtain a permanent system-user access token with `whatsapp_business_messaging` permission. Note the phone number ID and the app secret.
2. Put the WhatsApp and Paystack values in `functions/.env.life-cafe-life`. Keep that file local and untracked. Use the same strong random value for `WHATSAPP_VERIFY_TOKEN` in Meta's webhook settings. A `WHATSAPP_LINK_SECRET` is also required for account linking; a random secret has been generated in the local project env file.

   ```sh
   cp functions/.env.example functions/.env.life-cafe-life
   ```

   Add `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_LINK_SECRET`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_CALLBACK_URL`, and `WHATSAPP_API_VERSION`. The callback defaults to `https://life-cafe-life.web.app/payment-result`.
3. Paystack must be enabled for the Life Café business account with ZAR payments. The browser never receives the Paystack key. The Functions server fetches current menu prices, initializes checkout, and verifies the signed webhook or return reference before marking an order paid.
4. Update the Meta Graph API version in the env file when Meta deprecates the configured version.

5. Install dependencies and deploy Functions from the repository root.

   ```sh
   cd functions && npm install && cd ..
   firebase deploy --only functions
   ```

6. In Meta's WhatsApp webhook settings, use `https://life-cafe-life.web.app/webhooks/whatsapp` as the callback URL, enter the configured verify token, and subscribe to the `messages` field. If the main Hosting domain differs, use its production domain with the same path. Set Paystack's webhook URL to `https://life-cafe-life.web.app/webhooks/paystack`.

The function verifies `X-Hub-Signature-256` against the raw request body before accepting events. It acknowledges valid notifications before sending replies, so Graph API delivery failures are recorded in Cloud Functions logs and Meta is not asked to retry an already acknowledged event. Table reservations are saved for staff confirmation; Paystack checkout currently charges the server-calculated meal order total. Venue and catering requests remain quote and availability requests because their final prices depend on staff confirmation.
