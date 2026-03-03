# ⚓ FuelEU Maritime Compliance Dashboard

A full-stack compliance platform implementing **FuelEU Maritime Regulation (EU) 2023/1805**, covering GHG intensity monitoring, compliance balance calculation, banking (Article 20), and pooling (Article 21).

---

## 🏗️ Architecture — Hexagonal (Ports & Adapters)

```
core/
  domain/        ← Pure entities (Route, ComplianceBalance, Pool...)
  application/   ← Use cases (ComputeCB, BankSurplus, CreatePool...)
  ports/         ← Repository interfaces (IRouteRepository...)

adapters/
  inbound/http/  ← Express controllers (routes, compliance, banking, pools)
  outbound/postgres/ ← Prisma implementations of port interfaces

infrastructure/
  db/            ← Prisma client singleton
  server/        ← Express app + entry point
```

The **core never imports from adapters or frameworks**. All framework code lives in the adapters layer, injected via constructor.

---

## ⚙️ Setup & Run

### Prerequisites
- Node.js >= 18
- PostgreSQL running locally (or use Docker)

### Backend

```bash
cd backend

# 1. Install dependencies
npm install

# 2. Set environment variables
cp .env.example .env
# Edit .env: DATABASE_URL="postgresql://user:pass@localhost:5432/fueleu"

# 3. Run migrations and seed
npx prisma migrate dev --name init
npx prisma db seed

# 4. Start dev server
npm run dev
# → http://localhost:3001
```

### Frontend

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Start
npm run dev
# → http://localhost:3000
```

---

## 🧪 Running Tests

```bash
# Backend unit + integration tests
cd backend && npm test

# Frontend component tests
cd frontend && npm test
```

---

## 🔗 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/routes` | All routes (supports ?vesselType, ?fuelType, ?year filters) |
| POST | `/routes/:id/baseline` | Set a route as baseline |
| GET | `/routes/comparison` | Baseline vs all others with % diff and compliant flag |
| GET | `/compliance/cb?shipId&year` | Compute and store CB snapshot |
| GET | `/compliance/adjusted-cb?shipId&year` | CB after bank applications |
| GET | `/banking/records?shipId&year` | Bank entries for a ship |
| POST | `/banking/bank` | Bank positive CB |
| POST | `/banking/apply` | Apply banked surplus to deficit |
| POST | `/pools` | Create a compliance pool |
| GET | `/pools` | List all pools |

### Sample Requests

```bash
# Get all routes
curl http://localhost:3001/routes

# Set baseline
curl -X POST http://localhost:3001/routes/R001/baseline

# Get compliance balance
curl "http://localhost:3001/compliance/cb?shipId=R002&year=2024"

# Bank surplus
curl -X POST http://localhost:3001/banking/bank \
  -H "Content-Type: application/json" \
  -d '{"shipId":"R002","year":2024,"amount":10000000}'

# Create pool
curl -X POST http://localhost:3001/pools \
  -H "Content-Type: application/json" \
  -d '{"year":2024,"members":[{"shipId":"R002","cbBefore":27144000},{"shipId":"R001","cbBefore":-6970000}]}'
```

---

## 🧮 Core Formulas

| Formula | Value |
|---------|-------|
| Target GHG Intensity | 89.3368 gCO₂e/MJ |
| Energy in scope | fuelConsumption × 41,000 MJ/t |
| Compliance Balance | (Target − Actual) × Energy |
| % Difference | ((comparison / baseline) − 1) × 100 |
| Pool valid if | Σ CB ≥ 0 |

---

## 📊 Seed Data

| Route ID | Vessel | Fuel | Year | GHG Intensity | CB |
|----------|--------|------|------|---------------|-----|
| R001 ⭐ | Container | HFO | 2024 | 91.0 | -6,970,000 |
| R002 | BulkCarrier | LNG | 2024 | 88.0 | +27,144,000 |
| R003 | Tanker | MGO | 2024 | 93.5 | -86,955,000 |
| R004 | RoRo | HFO | 2025 | 89.2 | +6,929,800 |
| R005 | Container | LNG | 2025 | 90.5 | -47,029,500 |

⭐ = default baseline
