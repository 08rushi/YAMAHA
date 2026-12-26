# Customer notices

The feature branch contains the inbox, follow-up scheduler and email worker. Hosted delivery is disabled by default. Service events and due sales messages appear when the customer opens or refreshes Notifications. In-app service reminders have their own switch. Email consent is independent for each category. Staff select a preset message and an IST time within 365 days. One future message per open, linked lead is allowed. Cancel it to change the time.

## Running the worker

After separate deployment approval, apply the reviewed migrations in order and deploy the matching app. Use the existing locked project dependencies on a private Node runner. Configure the runner with NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NOTICE_RELAY_URL and NOTICE_RELAY_TOKEN via the secret store. Keep privileged values off the browser and out of logs. Set NOTICE_EMAIL_ENABLED=true on the worker and app only when the relay and schedule are ready. To pause sending, disable the worker flag and stop its schedule. An in-flight request can still complete.

Run `node scripts/notice-mail.mjs` from the project root once per minute with a single active scheduler. Each invocation attempts up to 50 messages. Monitor nonzero exits and scheduler health separately from the owner dashboard. A stopped worker cannot discover new mail.

## Relay contract

The configured HTTPS endpoint must accept a JSON POST with to, subject and text, authenticate the bearer token, apply the verified sender and deduplicate Idempotency-Key values for at least 24 hours. It must return 2xx for accepted or already accepted requests. Timeouts, 408, 429 and 5xx can trigger retries after 5, 10 and 15 minutes. Other rejections are terminal. A crashed worker leaves a five-minute lease. The next claim rechecks current eligibility. After four attempts an unacknowledged job counts as failed. Check relay records before investigating a possible duplicate. Accepted measures relay acceptance only.

The worker uses the verified account address. It selects the latest booking event within 24 hours and due sales messages within 24 hours of their scheduled time. Superseded booking updates remain in the in-app history. Confirmed reminders run from 9 AM IST the previous day until the slot begins. A preference change after dispatch cannot recall an email. Owners can inspect aggregate attempts on Business analytics without access to recipients or message contents.

## Verification

Run `node --test tests/notice-mail.test.mjs` for the transport tests. The feature branch rehearsal runs tests/integration/notifications.sql and customer-service-notices.sql against disposable PostgreSQL. The signed-in browser suite uses a local Supabase stack and an injected simulated relay. Never run these fixtures against hosted customer data.
