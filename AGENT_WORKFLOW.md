# AI Agent Workflow Log

## Agents Used

- **Claude (claude.ai / Claude Code)** — Primary agent for architecture scaffolding, domain modeling, use-case generation, and test writing
- **GitHub Copilot** — Inline completions for boilerplate (controller wiring, Prisma queries)
- **Cursor Agent** — Refactoring and file-level edits (renaming ports, correcting imports)

---

## Prompts & Outputs

### Example 1: Domain Modeling
**Prompt:**
> "Generate TypeScript interfaces for the core domain of a FuelEU Maritime compliance platform. Include Route, ComplianceBalance, BankEntry, Pool, and PoolMember. Use pure types with no framework imports."

**Output (excerpt):**
```typescript
export interface ComplianceBalance {
  shipId: string;
  year: number;
  cbGco2eq: number;
  surplus: boolean;
}
```
✅ Accepted as-is. Clean, framework-free, matches the regulation terminology.

---

### Example 2: CB Formula
**Prompt:**
> "Implement the FuelEU Compliance Balance formula from Regulation EU 2023/1805 Annex IV. Target = 89.3368 gCO2e/MJ, energy = fuelConsumption * 41000 MJ/t. CB = (Target - Actual) * Energy. Return positive for surplus."

**Output:**
```typescript
export function computeComplianceBalance(
  actualGhgIntensity: number,
  fuelConsumptionTonnes: number
): number {
  const energyMJ = fuelConsumptionTonnes * 41000;
  return (89.3368 - actualGhgIntensity) * energyMJ;
}
```
✅ Accepted. Cross-checked against seed data: R002 (88.0, 4800t) → +27,144,000. Confirmed correct.

---

### Example 3: Greedy Pool Allocation
**Prompt:**
> "Write a greedy algorithm that allocates surplus CB to deficit ships in a pool. Sort members descending by CB. Transfer minimum of surplus and |deficit|. Validate: pool sum >= 0, deficit ship cannot exit worse, surplus ship cannot go negative."

**Output:** Produced a working two-pointer greedy approach. However, it initially had an off-by-one in the loop exit condition when both surplus and deficit reach exactly 0 simultaneously.

**Correction applied:**
```typescript
// Original (buggy):
if (deficit.cbAfter === 0) deficitIdx--;
// Fixed:
if (deficit.cbAfter >= 0) deficitIdx--;
```

---

### Example 4: Unit Tests
**Prompt:**
> "Write Jest unit tests for BankSurplusUseCase, ApplyBankedUseCase, and CreatePoolUseCase using in-memory mock repositories. Test happy paths and edge cases: negative CB, over-apply, invalid pool sum."

**Output:** Generated comprehensive mocks and test suites. Required one correction — mock `findByShipAndYear` initially returned `null` instead of a typed `ComplianceBalance` object, causing TypeScript errors.

---

## Validation / Corrections

| Agent Output | Issue | Correction |
|---|---|---|
| Pool greedy loop | Off-by-one on simultaneous zero | Changed `=== 0` to `>= 0` |
| Mock compliance repo | Wrong return type | Added explicit `ComplianceBalance` return type |
| Prisma schema | Missing `@map` for snake_case | Added all `@map()` annotations |
| Express controller | `req.query` used without parsing `year` | Added `parseInt()` casts |

All AI-generated code was manually reviewed against the regulation spec before commit.

---

## Observations

### Where Agent Saved Time
- **Boilerplate (~70% of time saved):** Port interface definitions, controller wiring, Prisma CRUD operations — repetitive code that the agent generated in seconds
- **Test scaffolding:** Mock repository patterns and test structure were generated correctly on first try
- **Formula translation:** Converting the regulation text into code was fast with a well-structured prompt

### Where It Failed or Hallucinated
- **Regulation details:** Agent initially used wrong target value (91.16 instead of 89.3368). Had to correct with explicit prompt referencing Annex IV
- **Prisma syntax:** Generated deprecated `prisma.model.findOne()` (removed in v3+) — corrected to `findUnique()`
- **Pool validation logic:** First attempt missed the "surplus ship cannot go negative" constraint — required explicit prompt addition

### How Tools Were Combined
1. **Claude** for architecture decisions and complex business logic
2. **Copilot** for filling in repetitive Prisma queries and Express handler patterns
3. **Cursor** for refactoring after architecture decisions were finalized (e.g., extracting shared `formulas.ts`)

---

## Best Practices Followed

- Prompted with **domain context first** (regulation article + formula) before asking for code
- Used **negative examples**: "Do not import from Express in the core layer"
- Verified all **numeric outputs** against manual calculations with seed data
- Kept agent scope **narrow per prompt** (one use-case per prompt, not entire module)
- Used **XML-style delimiters** in complex prompts to separate context from instruction
