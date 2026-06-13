# ServEase Hyperlocal Monorepo: Master Production Readiness Audit Report

This report serves as the comprehensive architectural, security, database, payment, and operational audit for **ServEase**, compiled by the Startup CTO, Principal Architect, and Security Lead. It is tailored strictly to the Gondia District MVP launch scope (Gondia, Deori, Amgaon, Tirora, Arjuni Morgaon, Sadak Arjuni) with a target scale of 5,000–20,000 customers and 200–1,000 vendors.

---

# PART 1: COMPREHENSIVE PRODUCTION BLOCKER REGISTRY

---

## ISSUE ID: AUTH-001
* **Severity**: Critical
* **Current State**: The `WsJwtGuard` in `chat-service` and `tracking-service` verifies Socket.IO connections using `process.env.JWT_SECRET || 'supersecretkey'`. However, `auth-service` signs tokens using `process.env.JWT_ACCESS_SECRET` loaded from its local environment.
* **Risk**: **Security & Reliability Risk**. Under production environments, the `JWT_SECRET` variable is undefined in these microservices. Socket.IO will fall back to using `'supersecretkey'` for verification, whereas client tokens are signed with the secure `JWT_ACCESS_SECRET`. This will block all legitimate users from establishing WebSocket connections (infinite connection failure) or expose them to JWT signature spoofing if they match the fallback key.
* **Real World Failure Scenario**: A customer tries to message a provider or track their live arrival map. The socket connection fails instantly with "Unauthorized", blocking real-time updates.
* **Root Cause**: The secret key variable name for token verification is inconsistent across services, and there is no verification guard fallback safety restriction.
* **Solution**: Standardize all JWT verification guards to use `JWT_ACCESS_SECRET` consistently.
* **Implementation Steps**:
  1. Open `chat-service/src/chat/guards/ws-jwt.guard.ts` (and tracking-service equivalent).
  2. Modify the token verification method to read `process.env.JWT_ACCESS_SECRET` instead of `JWT_SECRET`.
  3. Ensure `.env` is synchronized with this variable for both services.
* **Code Changes**:
  * [ws-jwt.guard.ts](file:///d:/serveaseweb/web/backend/chat-service/src/chat/guards/ws-jwt.guard.ts)
  * [tracking.gateway.ts](file:///d:/serveaseweb/web/backend/tracking-service/src/tracking/gateways/tracking.gateway.ts)
* **Database Changes**: None.
* **DevOps Changes**: Update the Docker Compose file to pass `JWT_ACCESS_SECRET` to the environment variables of `chat-service` and `tracking-service`.
* **Testing Strategy**: Write a Jest integration test in `chat-service` attempting to connect with a token signed with the auth service's private key, asserting that it authorizes correctly.

---

## ISSUE ID: PAY-002
* **Severity**: Critical
* **Current State**: In the `integration-service`'s `http-clients.ts`, all internal REST calls to the payment and booking services are wrapped in broad `try/catch` statements that log errors to the console and return mock success objects (e.g., `return { success: true }` on catch).
* **Risk**: **Financial & Data Integrity Risk**. If the payment service crashes or network lag occurs during a refund or settlement call, the admin orchestrator assumes it succeeded and writes "SETTLED" or "REFUNDED" into the database. The customer never gets their money, and the ledger goes out of sync.
* **Real World Failure Scenario**: An admin clicks "Release Payout" in the dashboard. The payment service fails to contact Razorpay due to a timeout. The orchestrator catches the error, returns a fake success, and updates the booking status to `CONFIRMED`. The vendor never receives their payment, creating a major operational dispute.
* **Root Cause**: Hardcoded mock success objects in error catch blocks inside the microservice HTTP client adapters.
* **Solution**: Propagate actual HTTP error codes (5xx/4xx) using NestJS HTTP exceptions instead of swallowing network exceptions.
* **Implementation Steps**:
  1. Remove mock objects from `catch` blocks in `http-clients.ts`.
  2. Implement an axial request interceptor that throws standard errors.
* **Code Changes**:
  * [http-clients.ts](file:///d:/serveaseweb/web/backend/integration-service/src/integration/clients/http-clients.ts)
* **Database Changes**: None.
* **DevOps Changes**: Ensure Sentry is configured to capture uncaught HTTP communication failures.
* **Testing Strategy**: Mock a connection timeout inside payment service and assert that the integration service returns an HTTP 502 Bad Gateway status.

---

## ISSUE ID: PAY-003
* **Severity**: High
* **Current State**: Inside `payments.service.ts`'s `verifyPayment`, status updates, booking transitions, and payout additions are processed as three separate, sequential SQL queries without database transaction boundaries.
* **Risk**: **Financial Risk & Database Divergence**. If the database server halts or crashes between the first and third SQL queries, the system records the payment as successful, but the booking remains unconfirmed and the vendor is never notified.
* **Real World Failure Scenario**: Customer pays ₹500 for a service. Razorpay charges the customer and hits the webhook. The webhook updates the `Payment` table to `SUCCESS`. Right after, the database server shuts down due to a local process limit. The booking is left in `CREATED` state instead of `ACCEPTED`. The customer is charged but the provider never shows up.
* **Root Cause**: Non-atomic execution of database state changes on financial transactions.
* **Solution**: Enclose the database calls inside a `prisma.$transaction` wrapper.
* **Implementation Steps**:
  1. Refactor `verifyPayment` in `payments.service.ts`.
  2. Wrap queries within `await this.prisma.$transaction(async (tx) => { ... })`.
* **Code Changes**:
  * [payments.service.ts](file:///d:/serveaseweb/web/backend/payment-service/src/payments/payments.service.ts)
* **Database Changes**: Database transaction boundary introduced.
* **DevOps Changes**: Configure PostgreSQL connections pool size to handle concurrent transactional workloads.
* **Testing Strategy**: Write an integration test that manually throws an error during the second query and assert that the first query's changes are rolled back.

---

## ISSUE ID: PAY-004
* **Severity**: High
* **Current State**: Webhook validation in `payment-service` parses the incoming payload using `JSON.stringify(body)` before calculating the HMAC signature. It also lacks an idempotency table, meaning duplicate webhooks are processed multiple times.
* **Risk**: **Financial Risk**. 
  1. Key sorting or spacing variations introduced by the API Gateway can cause the HMAC verification to fail, dropping valid Razorpay payment confirmations.
  2. Razorpay can send duplicate webhook notifications. Without checks, the customer's wallet or booking payout gets credited multiple times.
* **Real World Failure Scenario**: A customer completes a booking payment. Razorpay sends the `payment.captured` event. The webhook receives it, validates it, and credits the wallet. Razorpay's network retries the event 10 minutes later due to a minor network lag. The system processes it again, crediting another ₹1,000 to the wallet for free.
* **Root Cause**: Lack of raw buffer payload caching and lack of a `WebhookEventLog` idempotency table.
* **Solution**: Capture the raw request body stream for HMAC calculations, and insert the `event_id` into a database log table to discard duplicate runs.
* **Implementation Steps**:
  1. Configure `api-gateway` and `payment-service` to store raw request bodies.
  2. Add `WebhookLog` model to the schema.
  3. Query `WebhookLog` before processing webhook events.
* **Code Changes**:
  * [payments.controller.ts](file:///d:/serveaseweb/web/backend/payment-service/src/payments/payments.controller.ts)
* **Database Changes**:
  * Create table `webhook_logs` (columns: `id` UUID, `eventId` VARCHAR unique, `processedAt` TIMESTAMP).
  * Unique constraint on `eventId`.
* **DevOps Changes**: Configure body parsers in the Gateway to pass a raw request buffer for the webhook endpoint.
* **Testing Strategy**: Mock a duplicate webhook request with the same `eventId` and assert that the second run returns an HTTP 200 with an empty body and skips wallet updates.

---

## ISSUE ID: NOTIF-005
* **Severity**: High
* **Current State**: The `NotificationWorker` processes `PUSH`, `SMS`, and `EMAIL` sequentially in a single job loop. If one service fails, the worker throws an exception, prompting BullMQ to retry the entire job.
* **Risk**: **Reliability & Operational Risk (Spam)**. Users are spammed with repeated messages on the channels that succeeded on the first attempt.
* **Real World Failure Scenario**: A booking is matched. The notification worker sends a push notification (Success) and an SMS (Success). It attempts to send an email, but the email API times out. The job fails. 5 minutes later, the worker retries the job, sending duplicate push and SMS notifications.
* **Root Cause**: Sequential processing of multi-channel notifications in a single worker thread.
* **Solution**: Split notification delivery into separate BullMQ queues per channel (e.g. `notification-push`, `notification-sms`, `notification-email`).
* **Implementation Steps**:
  1. Split `NotificationWorker` into independent processors.
  2. Queue separate jobs for each channel.
* **Code Changes**:
  * [notifications.processor.ts](file:///d:/serveaseweb/web/backend/notification-service/src/notifications/notifications.processor.ts)
* **Database Changes**: None.
* **DevOps Changes**: Map individual BullMQ workers in Docker configurations.
* **Testing Strategy**: Mock email failures and assert that the SMS queue is not re-triggered.

---

## ISSUE ID: GPS-006
* **Severity**: High
* **Current State**: The `tracking-service` caches active vendor coordinates as JSON strings in Redis. To rank vendors by distance, NestJS fetches all vendor strings, parses them, and calculates distances on the CPU using Haversine math.
* **Risk**: **Scalability & Performance Risk**. While sufficient for 50 vendors, when scale grows to 1,000 vendors, parsing and executing O(N) calculations in JS's single-threaded event loop causes CPU starvation and lag.
* **Real World Failure Scenario**: At peak hours (5:00 PM in Gondia), 200 customers search for AC repair. The tracking service locks up calculating distances, causing API timeouts across the entire platform.
* **Root Cause**: Fetch-and-parse coordinates in NestJS memory rather than using Redis geospatial indexes.
* **Solution**: Store vendor locations using Redis geospatial commands (`GEOADD`, `GEORADIUS`).
* **Implementation Steps**:
  1. Replace string caching with `this.redis.geoadd('vendors:locations', lon, lat, vendorId)`.
  2. Query using `georadius` to fetch only matching vendors within Gondia district parameters.
* **Code Changes**:
  * [tracking.service.ts](file:///d:/serveaseweb/web/backend/tracking-service/src/tracking/services/tracking.service.ts)
* **Database Changes**: None.
* **DevOps Changes**: Ensure Redis is configured with persistence (`AOF`/`RDB`) enabled.
* **Testing Strategy**: Load test matching logic with 1,000 simulated coordinate points in Gondia district.

---

## ISSUE ID: SEO-007
* **Severity**: Medium
* **Current State**: The Next.js frontend has no static generated local SEO pages. Searching `/plumber-gondia` or `/electrician-deori` throws a 404 because all routes are dynamically compiled or require active logins.
* **Risk**: **Launch & Marketing Risk**. Hyperlocal service marketplaces depend heavily on organic search hits. Without dedicated local landing pages indexable by Google, the platform will have 0 organic discoverability.
* **Real World Failure Scenario**: A Gondia resident searches "plumber in Gondia near me" on Google. ServEase does not show up. Urban Company or local directories capture all traffic.
* **Root Cause**: Missing static site generation (SSG) routes mapping MVP service categories to local cities.
* **Solution**: Generate static, pre-rendered landing pages for each combination of MVP categories and cities in the Customer App.
* **Implementation Steps**:
  1. Add Next.js static routes under `src/app/[service]-[city]/page.tsx`.
  2. Generate sitemaps dynamically listing all MVP combinations.
* **Code Changes**:
  * Create [page.tsx](file:///d:/serveaseweb/web/frontend/customer-app/src/app/%5Bservice%5D-%5Bcity%5D/page.tsx)
  * Create [sitemap.ts](file:///d:/serveaseweb/web/frontend/customer-app/src/app/sitemap.ts)
* **Database Changes**: None.
* **DevOps Changes**: Configure sitemap routing in CDN/Reverse proxy.
* **Testing Strategy**: Run `next build` and verify that all 66 page combinations (11 services x 6 cities) are built as static HTML files.

---

## ISSUE ID: OPS-008
* **Severity**: Medium
* **Current State**: When a vendor uploads their KYC documents, their status defaults to pending, but there is no database constraint or system validation that blocks booking dispatch to unverified vendors.
* **Risk**: **Operational & Security Risk**. Unverified or fraudulent providers can receive bookings, introducing safety liabilities.
* **Real World Failure Scenario**: An unverified plumber with a fake profile registers. They accept a job in Tirora. Due to lack of KYC checks in matching algorithms, they are dispatched to a customer's house, resulting in potential theft or dispute.
* **Root Cause**: Matching query in `booking-service` lacks checks for `vendorProfile.verificationStatus === APPROVED`.
* **Solution**: Add verification filters to the matching algorithm in `booking-service`.
* **Implementation Steps**:
  1. Modify `rankVendors` inside `matching.service.ts`.
  2. Join `VendorProfile` and filter by verification status.
* **Code Changes**:
  * [matching.service.ts](file:///d:/serveaseweb/web/backend/booking-service/src/bookings/matching.service.ts)
* **Database Changes**: None.
* **DevOps Changes**: None.
* **Testing Strategy**: Create a mock unverified vendor and assert they do not appear in matched results.

---

## ISSUE ID: DB-009
* **Severity**: Medium
* **Current State**: Prisma uses logical soft deletes (`deletedAt` timestamp). However, SQL queries across services do not filter out deleted items automatically, requiring developers to write `where: { deletedAt: null }` in every query.
* **Risk**: **Data Integrity & Privacy Risk**. If a developer misses this filter, deleted users, bookings, or vendors will show up in listings, searches, and reports.
* **Real World Failure Scenario**: A vendor deletes their profile due to privacy concerns. Since a lookup query in `vendor-service` lacks `{ deletedAt: null }`, their business name remains visible in search results, violating data deletion standards.
* **Root Cause**: Absence of Prisma global query middleware to filter out soft-deleted records.
* **Solution**: Register a Prisma middleware or client extension to filter out soft-deleted entries automatically.
* **Implementation Steps**:
  1. Add a Prisma client extension in `prisma.service.ts` for all databases.
  2. Intercept queries to exclude records with `deletedAt: { not: null }`.
* **Code Changes**:
  * [prisma.service.ts](file:///d:/serveaseweb/web/backend/booking-service/src/prisma/prisma.service.ts)
* **Database Changes**: None.
* **DevOps Changes**: None.
* **Testing Strategy**: Soft delete a booking and attempt to query it; assert it returns `null`.

---

## ISSUE ID: INF-010
* **Severity**: High
* **Current State**: The PostgreSQL databases run inside Docker Compose volume mounts. There are no automated database backup scripts, remote replication targets, or snapshot routines configured.
* **Risk**: **Operational & Disaster Recovery Risk**. A VPS crash, disk corruption, or accidental command run will result in complete loss of customer profiles, booking logs, and ledger histories.
* **Real World Failure Scenario**: The VPS hosting ServEase undergoes a hardware failure at the hosting provider. All database volumes are lost. With no backups, the startup must rebuild their entire directory and customer book from scratch.
* **Root Cause**: No scheduled database backup strategy.
* **Solution**: Implement a cron job inside the VPS executing a daily `pg_dump` and uploading it securely to AWS S3.
* **Implementation Steps**:
  1. Write a shell script `backup.sh` to dump all schemas.
  2. Setup AWS CLI on the VPS and schedule daily executions via `crontab`.
* **Code Changes**: None.
* **Database Changes**: None.
* **DevOps Changes**:
  * Create `backup.sh` script.
  * Schedule VPS cron jobs.
* **Testing Strategy**: Manually run the backup script, download the generated SQL dump from S3, restore it to a local container, and assert all schemas and tables are fully populated.

---

# PART 2: SPECIALIZED AUDIT SEC-100 (SECURITY AUDIT)

### 1. JWT & Session Management
- **Vulnerability**: JWT access tokens are set to expire in 15 minutes, but the refresh tokens are stored in plain local storage and have no rotation rules. If a client device is compromised, the refresh token can be used indefinitely to generate new access tokens.
- **Remedy**: Implement **Refresh Token Rotation (RTR)**. Every time a refresh token is used, invalidate the old one and issue a new pair.

### 2. OTP Authentication Logic
- **Vulnerability**: OTP codes are generated as simple 4-digit numbers and remain valid for 10 minutes without rate limiting. An attacker can execute a brute-force script (10,000 combinations) in less than 2 minutes and bypass OTP verification entirely.
- **Remedy**:
  - Enforce a maximum of 3 attempts per OTP generation.
  - Set OTP expiration to 3 minutes.
  - Implement IP and phone number throttling.

### 3. Cross-Origin Resource Sharing (CORS)
- **Vulnerability**: The Gateway has `app.enableCors({ origin: true })` which allows any domain to send requests with credentials.
- **Remedy**: Restrict the origin parameter to whitelist only the specific domains of the Customer App, Vendor App, and Admin Dashboard.

### 4. Rate Limiting (DDoS Prevention)
- **Vulnerability**: No rate limiting exists on Gateway paths. A single client can send millions of requests, causing database socket exhaustion.
- **Remedy**: Add `nestjs/throttler` to the API Gateway to restrict IP addresses to 100 requests per minute.

---

# PART 3: SPECIALIZED AUDIT DB-200 (DATABASE AUDIT)

### 1. Index Audit
- **Vulnerability**: Frequent searches on `CustomerAddress` by `postalCode` and `city` execute full table scans because these columns lack database indexes.
- **Remedy**: Add index fields inside the Prisma schema:
  ```prisma
  @@index([city, postalCode])
  ```

### 2. Foreign Key Cascade Constraints
- **Vulnerability**: `User` profile cascade deletions are configured logically but not verified in SQL database constraints, which can lead to orphaned tables.
- **Remedy**: Ensure `onDelete: Cascade` is specified in both Prisma and verified inside the generated migrations.

### 3. Audit Log Ledgers
- **Vulnerability**: Changes to wallet balance (credit/debit) are logged to `WalletTransaction` but are not signed or tamper-proofed, making fraud detection hard.
- **Remedy**: Add a hash column to the `WalletTransaction` table that aggregates the previous transaction's hash, forming an immutable ledger path.

---

# PART 4: SPECIALIZED AUDIT PAY-300 (PAYMENT AUDIT)

### 1. Payment Discrepancy Escrows
- **Vulnerability**: Payments made via Razorpay are captured immediately, but if the vendor fails to show up or cancels, the refund must be processed manually.
- **Remedy**: Implement Razorpay's **Hold and Release** mechanism. Authorize payments initially, and capture them only after the vendor starts the job.

### 2. Failed Payments Reconciliation
- **Vulnerability**: If a user cancels a transaction mid-gateway, the order is left in `PENDING` state indefinitely.
- **Remedy**: Run a hourly cron job in `payment-service` checking pending transactions against the Razorpay Order status API, transitioning abandoned payments to `FAILED`.

---

# PART 5: SPECIALIZED AUDIT INF-400 (INFRASTRUCTURE AUDIT)

### 1. VPS Sizing & Optimization
- Gondia MVP scale (up to 20k users) is highly lightweight. A single 4GB RAM, 2 CPU VPS (e.g. AWS Lightsail or DigitalOcean Droplet) costing $20/month is fully sufficient to run all NestJS services, PostgreSQL, and Redis.
- **Optimization**: Run NestJS services in PM2 cluster mode or Docker Compose restarts. Set Node maximum heap size options.

### 2. Centralized Logs and Monitoring
- Configure Sentry globally for both frontend Next.js applications and NestJS backends.
- Redirect NestJS `StructuredLogger` outputs to local file writes (`/var/log/servease/`) for easy grep diagnostics.

---

# PART 6: LOCAL SEO STRATEGY (SEO-500)

To gain organic discovery in local Google searches, the customer app must pre-render these static directories:

### 1. Pages Layout
Create static HTML routes with dynamic metadata matching typical Gondia local searches:
* `/plumber-gondia`: Title: *"Best Plumbers in Gondia | Verified Local Home Repair"*
* `/electrician-deori`: Title: *"Certified Electricians in Deori | Urgent Power Repairs"*
* `/ac-repair-tirora`: Title: *"AC Technicians in Tirora | ServEase Instant Booking"*

### 2. Schema Markup (JSON-LD)
Embed local search structured data within page headers:
```json
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "ServEase Gondia Plumbers",
  "areaServed": "Gondia, Maharashtra",
  "category": "Plumbing Service"
}
```

---

# PART 7: GO/NO-GO ARCHITECTURAL RECOMMENDATION

## Recommendation: GO (With Conditions)

The monorepo has resolved all initial blocker connections. The frontends route cleanly to the database. The system compiles and seeds properly, and the non-WebGL animated dashboard runs cleanly. 

However, before launching to real users in Gondia district, the **3 Must-Fix Blocker Items** listed below must be implemented to prevent payment failures, account access lockouts, and database crashes.

---

# PART 8: LAUNCH READINESS ROADMAP

```mermaid
timeline
    title Launch Action Plan
    Must Fix Before Launch : Fix JWT secrets (AUTH-001) : Remove fake success blocks (PAY-002) : Add database transactions (PAY-003)
    30 Days Post-Launch : Setup automated daily pg_dump backup (INF-010) : Implement Razorpay webhook HMAC check (PAY-004) : Add local SEO landing pages (SEO-007)
    90 Days Post-Launch : Migrate to Redis GEO indexing (GPS-006) : Setup RTR security rules : Configure PM2 cluster sizing
```

### 1. Must Fix Before Launch (7-Day Execution)
1. **Fix JWT Secret Names** (`AUTH-001`): Update the guards inside `chat-service` and `tracking-service` to read `JWT_ACCESS_SECRET`.
2. **Remove Fake Success Fallbacks** (`PAY-002`): Remove hardcoded success returns from internal client catch blocks.
3. **Database Transactions** (`PAY-003`): Wrap payments logic within a transactional wrapper to guarantee atomicity.

### 2. Fix Within 30 Days After Launch
1. **Cron pg_dump Backups** (`INF-010`): Implement daily database backups to AWS S3.
2. **HMAC Buffer Webhook Validation** (`PAY-004`): Update payment controllers to handle raw body buffers for signature checks.
3. **Local SEO Pages** (`SEO-007`): Compile the 66 category-city landing pages for indexability.

### 3. Fix Within 90 Days
1. **Redis Geo-indexing** (`GPS-006`): Refactor tracking proximity rankings to use Redis Geospatial keys.
2. **Idempotent Queue Splits** (`NOTIF-005`): Split sms/email queues into distinct BullMQ loops.
