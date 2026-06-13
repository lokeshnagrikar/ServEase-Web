# ServEase Developer & Running Guide

Welcome to the **ServEase Hyperlocal Service Marketplace** developer execution guide. This document details the monorepo architecture, application dependencies, port mappings, startup procedures, and testing routines.

---

## 1. System Architecture

The ServEase application is structured as a TypeScript monorepo powered by **pnpm workspaces** and managed with **Turborepo** for orchestration, caching, and concurrent building.

```mermaid
graph TD
    %% Frontend Clients
    subgraph Frontend Applications
        C[Customer Next.js App - Port 4000]
        V[Vendor Next.js App - Port 4001]
        A[Admin Next.js Dashboard - Port 4002]
    end

    %% API Gateway
    GW[NestJS API Gateway - Port 3000]

    %% Backend Services
    subgraph Microservices Layer
        Auth[Auth Service - Port 3001]
        User[User Service - Port 3002]
        Vend[Vendor Service - Port 3003]
        Book[Booking Service - Port 3004]
        Chat[Chat Service - Port 3006]
        Pay[Razorpay Payment Service - Port 3005]
        Notif[Async Notification Service - Port 3007]
        GPS[GPS Tracking Service - Port 3008]
        Int[Admin Integration Service - Port 3009]
    end

    %% Infrastructure
    subgraph Infrastructure
        DB[(PostgreSQL Database - Port 5433)]
        Redis[(Redis Event/Queue Bus - Port 6379)]
    end

    %% Mappings
    C --> GW
    V --> GW
    A --> Int
    GW --> Auth
    GW --> User
    GW --> Vend
    GW --> Book
    GW --> Chat
    GW --> Pay
    GW --> Notif
    GW --> GPS
    
    Auth & User & Vend & Book & Chat & Pay & Notif & GPS & Int --> DB
    Notif & GPS & Int & Book & Chat --> Redis
```

---

## 2. Port Maps

| Namespace / Application | Framework | Protocol | Port | Database Schema |
| :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | NestJS | HTTP | `3000` | N/A |
| **Auth Service** | NestJS | HTTP | `3001` | `servease_auth` |
| **User Service** | NestJS | HTTP | `3002` | `servease_user` |
| **Vendor Service** | NestJS | HTTP | `3003` | `servease_vendor` |
| **Booking Service** | NestJS | HTTP | `3004` | `servease_booking` |
| **Payment Service** | NestJS | HTTP | `3005` | `servease_payment` |
| **Chat Service** | NestJS | HTTP / WS | `3006` | `servease_chat` |
| **Notification Service** | NestJS | HTTP / BullMQ | `3007` | `servease_notification` |
| **GPS Tracking Service** | NestJS | HTTP / WS | `3008` | `servease_locations` |
| **Integration & Admin Service**| NestJS | HTTP | `3009` | Connects cross-service |
| **Customer App** | Next.js | HTTP | `4000` | LocalStorage Mock (Fallback) |
| **Vendor App** | Next.js | HTTP | `4001` | LocalStorage Mock (Fallback) |
| **Admin Dashboard** | Next.js | HTTP | `4002` | Syncs with Port `3009` / LocalStorage |

---

## 3. Prerequisites

Make sure the following runtimes are installed on your system:
- **Node.js**: `v20.x` or `v22.x`
- **pnpm**: `v9.x`
- **Docker & Docker Desktop** (for PostgreSQL & Redis containerization)

---

## 4. Setup & Running Instructions

Follow these steps in sequence from the root workspace directory (`d:\serveaseweb\web`):

### Step 1: Install Workspace Dependencies
Installs all package dependency packages across the entire workspace tree using symlink optimization:
```powershell
pnpm install
```

### Step 2: Spin Up Infrastructure Containers
Start the PostgreSQL and Redis containers using Docker Compose:
```powershell
pnpm docker:up
```
> [!NOTE]
> PostgreSQL runs on port `5433` to prevent conflicts with standard default local PG installations.

### Step 3: Run Database Migrations
Deploy the Prisma database schema migrations to structure the PostgreSQL schemas:
```powershell
pnpm prisma:migrate
```

### Step 4: Seed Initial Data
Seed the tables with initial categories, mock providers, schedules, and active disputes:
```powershell
pnpm prisma:seed
```

### Step 5: Start Development Environment
Launches all microservices and Next.js portals concurrently in hot-reload mode:
```powershell
pnpm dev
```

---

## 5. Testing Guide

You can test specific microservices or verify the entire workspace using the built-in Jest test suites.

* **Run All Tests in Monorepo:**
  ```powershell
  pnpm test
  ```

* **Test Auth Service:**
  ```powershell
  pnpm --filter @servease/auth-service test
  ```

* **Test Payment Service:**
  ```powershell
  pnpm --filter @servease/payment-service test
  ```

* **Test Booking Service:**
  ```powershell
  pnpm --filter @servease/booking-service test
  ```

* **Test Notification Service:**
  ```powershell
  pnpm --filter @servease/notification-service test
  ```

* **Test GPS Tracking Service:**
  ```powershell
  pnpm --filter @servease/tracking-service test
  ```

* **Test Integration Service:**
  ```powershell
  pnpm --filter @servease/integration-service test
  ```

---

## 6. Workspace Troubleshooting & Fail-safes

We resolved several runtime configuration issues to ensure stable local performance:

### Concurrency Allocations
Because there are 13 concurrent hot-reloaded development processes in this monorepo, Turborepo requires a concurrency configuration of at least `14` (we configured it to `16`). The command `pnpm dev` automatically passes `--concurrency=16` to allocate sufficient CPU worker threads.

### Prisma Client Engine Crashes
Simultaneously starting multiple microservices loading Prisma's native C++ query engine addon (`query-engine.node`) can trigger Windows process memory heap violations (`exit code 3221226505` / `exit code 134`). 
* We fixed this by setting `PRISMA_CLIENT_ENGINE_TYPE="binary"` in the [.env](file:///d:/serveaseweb/web/.env) file. 
* This spawns independent query engine processes (`query-engine.exe`), ensuring Node.js memory safety.

### Next.js Prerender CSR Bailout
Next.js client-side search parameter hooks (`useSearchParams`) must be wrapped inside React `<Suspense>` components to compile static pages. Both the Customer App's Checkout and Vendors page structures have been configured with Suspense boundaries.
