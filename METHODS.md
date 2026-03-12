# METHODS.md

A living methodology document capturing analytical methods, design decisions, and implementation rationale across projects in this workspace.

---

## 1. BudgetTool — Client-Side PWA Architecture & Excel Parsing Strategy

### Objective

Replace a server+database budget tracking app with a fully client-side PWA that parses Julian's existing Excel budget workbook directly in the browser, displays all financial data across 5 views, and supports adding mobile transactions locally.

### Methodology & Data

**Architecture migration analysis.** The prior implementation used a monorepo workspace structure (`client/`, `server/`, `shared/`) with a Drizzle ORM + SQLite backend, a seed script to import Excel data, and a REST API (`/api/budget/dashboard`, `/api/accounts`, `/api/transactions`). This was replaced with a single flat Vite project because:

- The Excel workbook is already the source of truth — duplicating it into a database adds sync friction
- Julian manages the workbook on desktop and just needs to *view* it on mobile
- The SMR app in the same workspace already proved the single-file PWA + SheetJS pattern works well for mobile-first Excel tools
- No server means zero hosting cost and no authentication concerns

**Excel structure reverse-engineering.** The fixture workbook (`Julian_Watson_Budget_Feb6_Mar5_2026.xlsx`) was programmatically inspected using `openpyxl` to dump every cell value with row indices. This revealed:

| Sheet | Rows | Key structural findings |
|-------|------|------------------------|
| Transactions | 159 | Row 1 = headers, rows 2–156 = data, row 157 = empty, row 158 = TOTALS, row 159 = WF checking balance in col F |
| Category Breakdown | 180 | 3 summary sections (spending rows 5–15, debt payments rows 19–22, income rows 26–29) with section headers, then detailed per-category listings from row 33+ |
| Budget vs Actual | 16 | Simple header + data table, row 16 = ATM Cash (no budget set) |
| Debt Snapshot | 35 | 3 sections with different column layouts: Credit Cards (rows 4–11, 6 cols), Personal Loans (rows 15–22, 3 cols), BNPL (rows 26–28, 3 cols), totals rows 31–34 |
| Goals Tracker | 16 | Key-value pairs in cols A–B (wedding goal rows 1–7), avalanche priority list rows 11–15 |
| Debt Paydown Projection | 67 | Complex multi-section: assumptions (rows 4–9), starting card data (rows 13–19), month headers (row 23), card balances (rows 25–31), total (row 32), cash flow (rows 35–42), wedding savings (rows 45–48), kill timeline (rows 51–57), summary (rows 60–66) |

**Critical row-indexing discovery.** SheetJS `encode_cell()` uses 0-based row indices, matching the openpyxl dump (which also started from row index 0 despite being printed as "Row 1"). This was verified by cross-referencing known cell values:
- 0-indexed row 31 = "Total CC Debt: 35627.57" ✓
- 0-indexed row 34 = "GRAND TOTAL DEBT: 87621.3" ✓
- 0-indexed row 5 = "Cash" (first spending category) ✓

**"Total" column filtering.** The Debt Paydown Projection month header row (row 23) contains 10 month columns (Mar–Dec 2026) plus a "Total" summary column at position 11. The initial parser included "Total" as an 11th month, which would have broken the projection grid. Fixed by filtering: `monthRow.slice(1).filter(v => v != null && String(v) !== 'Total')`.

### Design Rationale

**Why SheetJS client-side vs server parsing:** SheetJS (`xlsx` npm package) runs entirely in the browser, keeping the architecture serverless. The workbook is ~34KB — trivial to parse client-side even on mobile. Data is cached in `localStorage` after parsing so the app shows data instantly on reopen without re-uploading.

**Why localStorage over IndexedDB:** The parsed workbook JSON is well under localStorage's ~5MB limit. IndexedDB would add API complexity for no benefit at this data size. Mobile transactions are also stored in localStorage as a simple JSON array.

**Why not re-sum transactions for checking balance:** The workbook has a computed checking balance in row 159 col F ($8,367.55) that accounts for starting balance + all debits/credits. Re-computing from transactions would require knowing the starting balance logic and handling edge cases. Reading the pre-computed value is more reliable.

**Tab architecture (5 tabs vs original 3):** The original client had 3 tabs (Dashboard, Transactions, Settings). Expanded to 5 (Dashboard, Transactions, Debt, Goals, Spending) because the workbook contains rich data across 6 sheets that deserves dedicated views rather than cramming everything into the dashboard. No Settings tab needed since there's no server config — just a "Reload" button on the dashboard.

**Budget period calculation (6th–5th):** Julian's budget cycle runs from the 6th of each month to the 5th of the next. The `getBudgetPeriod()` function determines which period contains the current date and calculates days remaining. This drives the dashboard header label.

**Mobile transactions as separate export:** New transactions entered on mobile are stored locally and exported as a standalone `.xlsx` with a "Mobile Transactions" sheet. Julian then manually pastes these into his main workbook on desktop. This avoids the complexity of programmatically modifying his formatted workbook (which has formulas, merged cells, and section layouts that SheetJS writing could break).

### Results

- Production build passes cleanly: `tsc -b && vite build` with zero errors
- 655KB JS bundle (mostly SheetJS library), 16KB CSS
- All 6 sheets parse correctly against the fixture workbook:
  - 155 transactions parsed (excluding starting balance row)
  - Checking balance: $8,367.55
  - Debt total: $87,621.30 (CC: $35,627.57, Loans: $44,500, BNPL: $7,493.73)
  - 8 credit cards, 8 personal loans, 3 BNPL platforms
  - Wedding goal: $2,007.66 of $17,000, 6 months remaining
  - 10-month projection with 7 kill timeline entries and 7 summary entries
  - 10 spending categories, 3 debt payment categories, 3 income categories
  - 13 budget vs actual rows (+ ATM Cash untracked row)

### Implementation Notes

- Reused existing Vite 7 + React 19 + Tailwind v4 toolchain from the prior client setup
- Kept the existing `index.css` (Inter font, slate background, touch-action manipulation)
- PWA service worker bumped to cache `budget-v2`, removed `/api` proxy logic
- The `tsconfig.node.json` had a `"types": ["node"]` reference that failed without `@types/node` installed — removed since vite.config.ts doesn't need Node types with `skipLibCheck: true`

---

## 2. BudgetTool — Dual-Ring Hero Card & Daily Budget Visual

### Objective

Replace the single progress ring on the dashboard hero card with a dual-ring system that separates variable spending from the total budget (variable + buffer), making daily controllable spending the visual focal point. Then add a "water level" daily budget visualization showing today's remaining allowance and a rolling 2-day projection.

### Methodology & Data

**Ring separation analysis.** The original `ProgressRing` showed a single percentage representing variable + buffer spend combined. This conflated two different mental models: "how much of my discretionary spending have I used?" vs "how close am I to actually running out of money?" The dual-ring design separates these:

| Ring | Purpose | Radius | Stroke | Opacity | Color |
|------|---------|--------|--------|---------|-------|
| Outer | Total (variable + buffer) | 60 | 8 | 0.35 | slate-400 |
| Inner | Variable only | 45 | 12 | 1.0 | dynamic (green/amber/red at 70%/90%) |

The inner ring is thicker and fully opaque so it visually "pops" out of the dimmer outer ring. The outer ring provides context without competing for attention. Both share one `<svg>` element centered on the same point.

**Data split.** Already-computed values were reorganized:
- `varBudget` = `plan.variableSpending.total` (inner ring denominator)
- `playBudget` = `varBudget + plan.netSurplus` (outer ring denominator)
- `varPct` = `playActual / varBudget` (inner — can exceed 100%)
- `playPct` = `playActual / playBudget` (outer — the true ceiling)

**Water-level visual design.** Inspired by the DailyBudget app's aesthetic: three vertical columns (Today + 2 projected days) with a colored "water fill" rising from the bottom proportional to remaining budget. Key design decisions:

- **Cyan-to-teal gradient** for the fill, matching the reference app's color language
- **SVG wave path** at the water line (`M0,8 C20,0 35,6 50,4 C65,2 80,7 100,3 L100,8 Z`) for a fluid feel
- **Today column** rendered at full opacity (0.85), future columns dimmer (0.45) to indicate projection
- **Pill labels** at top: Today gets cyan border/glow, future days are dim slate
- **Overflow state**: amber fill + "overflow" label when projected spending exceeds budget

**Rolling daily allowance model.** The user's mental model is "$70/day" (computed as `varRemaining / daysRemaining`). The water-level columns now represent:

1. **Today**: `dailyAllowance - todaySpend` = what's left of today's budget
2. **Tomorrow**: `dailyAllowance + todayLeftover - scheduledSpread` = fresh allowance + today's rollover
3. **Day after**: `dailyAllowance + tomorrowLeftover - scheduledSpread` = keeps accumulating

This means underspending today makes tomorrow's column taller (rollover stacking), while overspending drains from tomorrow. Each column shows a breakdown annotation (e.g., "$70 + $30 roll" or "$70 − $40 spent").

### Design Rationale

**Why water-level columns over a line chart:** The initial implementation was a standard SVG line chart (burndown line + projection). The user's reference screenshot showed a much more visceral "tank filling" metaphor that immediately communicates "how full is my budget?" without requiring axis interpretation. The column layout also naturally maps to the 3-day forecast.

**Why rolling allowance over remaining-balance columns:** The first water-level implementation showed total remaining variable budget per day (e.g., $1,810 → $1,740 → $1,671), which didn't match the user's mental model. They think in terms of "I have $70/day, how does today's spending affect tomorrow?" The rolling model directly answers: "I spent $40, so I have $30 left today, and tomorrow I'll have $100 ($70 fresh + $30 rollover)."

**Scale calculation.** `maxVal = Math.max(dailyAllowance * 3, ...columns.map(c => Math.abs(c.amount)))` ensures the water level is always relative and visually meaningful — a 3x floor prevents the columns from looking uniformly full when all amounts are similar.

### Results

- Build passes cleanly with all changes
- Inner ring correctly fills past 100% (capped visually) when spending exceeds variable budget
- Water columns react immediately to new quick-add transactions
- Rollover math verified: $70/day with $40 spent → Today $30, Wed $100, Thu $170

---

## 3. BudgetTool — Spread Transactions & Quick-Add from Hero Card

### Objective

Allow manual transaction entry directly from the hero card with a "spread days" feature: each transaction can be configured to impact the budget as a lump sum today or amortized over 1–N remaining days in the period.

### Methodology & Data

**`spreadDays` field on `MobileTransaction`.** Optional, defaults to 1 (lump sum). When >1, the transaction amount is distributed evenly across N consecutive days starting from the transaction date.

**`realizedAmount()` function.** Computes how much of a spread transaction counts as "spent" as of a given date:
```
elapsedDays = floor((today - txnStart) / oneDay) + 1
realizedDays = clamp(0, spread, elapsedDays)
realized = (amount / spread) * realizedDays
```
Example: $260 spread over 26 days → $10/day → on day 3, $30 is realized.

**`spreadAmountOnDay()` function.** Returns the exact portion of a spread transaction that lands on a specific calendar day. Used by the water-level chart to project future columns accurately — if a spread transaction extends into tomorrow, that day's column accounts for it.

**Quick-Add modal UX.** Bottom-sheet modal triggered by "+ Add" in the hero card footer:
- Description + amount (side by side for compact mobile layout)
- Category dropdown (variable spending categories only — these are the ones that affect the inner ring)
- Three-way spread picker: "Today" (lump sum), "Spread" (defaults to 7d), "Full period" (remaining days)
- Range slider appears when spread is selected (2 to maxSpread days)
- Shows per-day cost dynamically (e.g., "$10/day")
- Submit button reflects total + spread ("Add $260 over 26d")

### Design Rationale

**Why spread at entry time vs. post-hoc:** The user needs to decide *when they make the purchase* whether it's a one-time hit or an amortized cost. A $200 Costco trip might be "spread over the month" because it's household supplies, while a $200 dinner is a single-day hit. Making this a property of the transaction (not a global setting) preserves this flexibility.

**Why not modify `data.transactions` (workbook transactions):** Workbook transactions are imported as-is from the Excel file. Only mobile transactions support `spreadDays`. This keeps the workbook data clean and read-only.

---

## 4. BudgetTool — Global & Per-Amount Balance Visibility Toggle

### Objective

Add privacy controls for all dollar amounts: a global toggle to hide every balance in the app at once (for over-the-shoulder privacy), plus individual tap-to-toggle on any single amount (to selectively reveal specific figures).

### Methodology & Data

**React Context architecture (`BalanceVisibilityProvider`).** State shape:
- `globalHidden: boolean` — master switch
- `overrides: Record<string, boolean>` — per-key visibility overrides (true = force-visible, false = force-hidden)

Persisted to `localStorage` under `budget-hide-balances`. When the global toggle flips, all individual overrides are cleared (clean slate).

**`<Amt>` component.** Drop-in replacement for raw `fmtCurrency()` calls:
- Props: `v` (value), `d` (decimals), `id` (unique key), `prefix`, `suffix`, `className`, `raw` (skip $ formatting)
- When hidden: renders `•••` with tracking-wider spacing
- When visible: renders formatted currency (or raw number if `raw` prop)
- `onClick` with `stopPropagation()` toggles individual visibility
- `useHiddenFormat()` hook exported for computed strings (BurndownChart breakdown labels)

**Sweep scope.** 77 `fmtCurrency()` usages across 6 component files were replaced:
- `Dashboard.tsx` — 15 amounts + BurndownChart breakdown strings
- `DebtView.tsx` — 16 amounts
- `PlanView.tsx` — 13 amounts
- `TransactionsList.tsx` — 1 per row
- `CategoryBreakdown.tsx` — 8 amounts
- `GoalsView.tsx` — 9 amounts

The `raw` prop was added specifically for the wedding savings percentage (`42%`) which needs the same hide/show behavior but without dollar formatting.

### Design Rationale

**Why context + component vs. CSS filter:** A CSS blur/opacity approach would hide all text uniformly and couldn't support per-amount toggling. The component approach gives precise control: each amount has its own key, tap target, and override state.

**Why `stopPropagation()` on click:** Many amounts are inside clickable containers (collapsible cards, buttons). Without stopping propagation, tapping an amount to toggle visibility would also trigger the parent's click handler (e.g., collapsing a card).

**Why clear overrides on global toggle:** If the user has 5 individual overrides and flips global hide, the intent is "hide everything." Preserving overrides would leave some amounts visible, which contradicts the gesture. Clean slate on toggle is the least surprising behavior.

---

## 5. BudgetTool — Collapsible Dashboard Cards

### Objective

Reduce vertical scroll on the dashboard home page by making the Monthly Plan, Debt Breakdown, and Wedding Savings cards collapsible, defaulting to collapsed.

### Methodology & Data

Three `useState<boolean>` toggles (`planOpen`, `debtOpen`, `weddingOpen`) all initialized to `false`. Each card's header row is converted to a `<button>` with:
- Full-width tap target (`w-full`, `active:bg-slate-50`)
- Rotating triangle indicator (▶, rotates 90° when open via `rotate-90` class)
- Summary data visible in collapsed state:
  - **Monthly Plan**: total outflows amount
  - **Debt Breakdown**: grand total debt
  - **Wedding Savings**: percentage + current amount + progress bar

The expanded content renders conditionally (`{planOpen && (...)}`), not via CSS height animation, to avoid layout shift complexity and keep the DOM lightweight when collapsed.

---

## 6. BudgetTool — Google Sheets Sync for Edit Notes

### Objective

Enable Cowork (Julian's financial collaborator) to automatically see budget edit notes by syncing them to a Google Sheet, replacing the localStorage-only storage. Notes should push on every save/delete/clear and be pullable from the Sheet.

### Methodology & Data

**Google Apps Script pattern.** Reuses the same approach proven in the er-triage-app Delphi survey: a Google Apps Script web app deployed with "Anyone" access, handling GET (pull all notes) and POST (add/delete/clear) requests. The Sheet has columns matching the `EditNote` interface: `id | route | cardLabel | tab | text | createdAt`.

**Sync module (`sheetsSync.ts`).** Four async functions:
- `pushNote(note)` — POST with `action: 'add'`
- `deleteNoteRemote(id)` — POST with `action: 'delete'`
- `clearNotesRemote(route?)` — POST with `action: 'clear'`
- `pullNotes()` — GET, returns `EditNote[]`

All gated behind `isSyncEnabled()` which checks `import.meta.env.VITE_NOTES_SHEET_URL`.

**Fire-and-forget writes.** `store.ts` calls sync functions with `.catch(() => {})` after every localStorage write. If the Sheet is unreachable, the app continues working locally. This prioritizes responsiveness — the user never waits for a network round-trip to save a note.

**Manual pull in EditsView.** A "Sync" button with a spinning refresh icon fetches remote notes and replaces local state via `replaceEditNotes()`. This is intentionally manual (not polling) because:
- Notes are written infrequently (a few per session)
- Cowork reads the Sheet directly — they don't need the app
- Polling would add unnecessary network traffic on mobile

### Design Rationale

**Why Google Sheets over a real database:** The consumer of this data (Cowork) already works in Google Sheets. Putting the data directly where they'll read it eliminates any intermediary. No account system, no API keys to manage (Apps Script handles auth via deployment settings), and the Sheet doubles as a human-readable dashboard.

**Why fire-and-forget vs. confirmed sync:** Budget note-taking is a quick, low-friction action (tap edit icon → type → save). Adding sync confirmation ("Saved to Sheet!") or error handling ("Sheet unreachable, retry?") would slow this down. The localStorage write is the source of truth; the Sheet is a best-effort mirror.
