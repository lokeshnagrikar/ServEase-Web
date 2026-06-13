# ServEase Hyperlocal Service Marketplace Monorepo

ServEase is a production-grade hyperlocal service marketplace matching customers with local trade professionals (Plumbers, Electricians, Cleaners) dynamically. It utilizes a distributed NestJS microservice architecture, Next.js client portals, PostgreSQL schemas, and Redis cache/event layers.

---

## 💻 Tech Stack & Modules

* **Frontend:** Next.js 16 (Turbopack, App Router, React 19), Tailwind CSS, Framer Motion, GSAP, Zustand, React Query.
* **Backend:** NestJS, Passport JWT, Socket.IO, BullMQ, Axios, class-validator.
* **Data & Cache:** PostgreSQL, Prisma ORM, Redis.
* **Orchestration:** pnpm Workspaces, Turborepo.

---

## 📂 Monorepo Structure

```
servease-monorepo/
├── frontend/                     # Next.js Portals
│   ├── customer-app/             # Customer app (AI search, booking, track)
│   ├── vendor-app/               # Vendor app (incoming job alerts, bid radar)
│   ├── admin-dashboard/          # Admin Dashboard (Disputes, Analytics, KPI)
│   └── shared-ui/                # Shared Tailwind design primitives & styles
├── backend/                      # NestJS Microservices
│   ├── api-gateway/              # HTTP proxy router gateway
│   ├── auth-service/             # JWT auth session service & RBAC
│   ├── booking-service/          # Booking state machine & AI Matching engine
│   ├── chat-service/             # WebSocket chat room broker
│   ├── payment-service/          # Razorpay payment & escrow ledger
│   ├── notification-service/     # BullMQ SMS, Email, and Push notifications
│   ├── tracking-service/         # Real-time WebSocket GPS locator & Geofence
│   ├── integration-service/      # Centralized state orchestrator & Admin APIs
│   └── shared-types/             # Common Zod contracts & shared interfaces
├── prisma/                       # Root database migrations and seeds
└── docker-compose.yml            # PostgreSQL & Redis infrastructure compose
```

---

## ⚙️ Port Map Directory

| Service / App | Framework | Port | Database Schema |
| :--- | :--- | :--- | :--- |
| **API Gateway** | NestJS | `3000` | N/A |
| **Auth Service** | NestJS | `3001` | `servease_auth` |
| **User Service** | NestJS | `3002` | `servease_user` |
| **Vendor Service** | NestJS | `3003` | `servease_vendor` |
| **Booking Service** | NestJS | `3004` | `servease_booking` |
| **Payment Service** | NestJS | `3005` | `servease_payment` |
| **Chat Service** | NestJS | `3006` | `servease_chat` |
| **Notification Service** | NestJS | `3007` | `servease_notification` |
| **GPS Tracking Service** | NestJS | `3008` | `servease_locations` |
| **Integration & Admin Service**| NestJS | `3009` | Connects cross-service |
| **Customer App** | Next.js | `4000` | LocalStorage (Fallback) |
| **Vendor App** | Next.js | `4001` | LocalStorage (Fallback) |
| **Admin Dashboard** | Next.js | `4002` | Syncs with Port `3009` / LocalStorage |

---

## 🚀 Getting Started

Follow these steps from the root `web` directory to boot up the environment:

### 1. Install dependencies
```powershell
pnpm install
```

### 2. Start PostgreSQL & Redis Containers
Ensure Docker Desktop is running, then start the infrastructure:
```powershell
pnpm docker:up
```

### 3. Deploy Database Schema Migrations
Applies tables and indexes configuration to the database:
```powershell
pnpm prisma:migrate
```

### 4. Seed Relational Mock Data
Loads categories, mock vendors, customer profiles, past bookings, and dispute records:
```powershell
pnpm prisma:seed
```

### 5. Launch all microservices & Frontends concurrently
```powershell
pnpm dev
```

---

## 🛠️ Testing

Verify microservice compliance and logical flows using local Jest specifications:

* **Verify all packages:** `pnpm test`
* **Test specific microservice:** `pnpm --filter @servease/<package-name> test`

---

## ⚠️ Important Troubleshooting: Heap Crashes on Windows

During concurrent NestJS microservice startup on Windows, you might encounter Node.js process aborts (`exit code 134`) or memory heap corruption failures (`exit code 3221226505` / `0xC0000374`). 

**Cause:** This is a native conflict caused by loading multiple instances of the Prisma Rust Query Engine addon (`query-engine.node`) inside Node's shared process space simultaneously.

**Resolution:**
We have set `PRISMA_CLIENT_ENGINE_TYPE="binary"` in the shared [.env](.env) file and configured automatic `prebuild`/`pretest` client compilation hooks. This instructs all Prisma clients to spawn standalone, isolated Rust executables (`query-engine.exe` on Windows) rather than loading native addons, protecting Node.js memory boundaries.
