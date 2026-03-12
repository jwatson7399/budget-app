// All money values are in dollars (number) as read from Excel

export interface Transaction {
  date: string; // ISO date
  account: string;
  description: string;
  category: string;
  debit: number;
  credit: number;
  notes: string;
}

export interface CategoryBreakdownRow {
  category: string;
  totalSpent: number;
  totalCredits: number;
  numTransactions: number;
  avgTransaction: number | null;
  pctOfSpending: number | null;
}

export interface CategoryBreakdownData {
  spending: CategoryBreakdownRow[];
  debtPayments: CategoryBreakdownRow[];
  income: { category: string; totalReceived: number; numTransactions: number; avgTransaction: number | null }[];
}

export interface BudgetVsActualRow {
  category: string;
  budget: number | null;
  actual: number;
  variance: number | null;
}

export interface DebtSnapshotCard {
  name: string;
  balance: number;
  apr: number | null;
  minPayment: number | null;
  dueDate: string;
  status: string;
}

export interface DebtSnapshotLoan {
  lender: string;
  balance: number;
  monthlyPayment: number;
}

export interface DebtSnapshotBNPL {
  platform: string;
  totalOwed: number;
  monthlyPayment: number;
}

export interface DebtSnapshotData {
  creditCards: DebtSnapshotCard[];
  personalLoans: DebtSnapshotLoan[];
  bnpl: DebtSnapshotBNPL[];
  totalCC: number;
  totalLoans: number;
  totalBNPL: number;
  grandTotal: number;
}

export interface GoalsData {
  weddingTarget: number;
  weddingCurrent: number;
  weddingTargetDate: string;
  monthsRemaining: number;
  monthlyNeeded: number;
  currentMonthlyRate: number;
  onTrack: string;
  avalanchePriority: { rank: number; name: string; detail: string }[];
}

export interface ProjectionCardRow {
  card: string;
  values: (number | 'KILLED')[];
}

export interface ProjectionCashFlowRow {
  label: string;
  values: number[];
}

export interface ProjectionKillEntry {
  month: string;
  event: string;
}

export interface ProjectionSummaryEntry {
  label: string;
  value: string;
}

export interface DebtPaydownProjection {
  months: string[];
  assumptions: { label: string; value: number }[];
  startingCards: { card: string; balance: number; apr: number; minimum: number; avalancheRank: number }[];
  cardBalances: ProjectionCardRow[];
  totalDebt: (number | string)[];
  cashFlow: ProjectionCashFlowRow[];
  weddingSavings: { monthlyDeposit: number[]; cumulative: number[]; goal: number[]; surplus: number[] };
  killTimeline: ProjectionKillEntry[];
  summary: ProjectionSummaryEntry[];
}

export interface MonthlyPlanItem {
  category: string;
  planned: number;
  notes: string;
}

export interface MonthlyPlanSection {
  label: string;
  items: MonthlyPlanItem[];
  total: number;
}

export interface MonthlyPlan {
  income: MonthlyPlanSection;
  fixedObligations: MonthlyPlanSection;
  bnpl: MonthlyPlanSection;
  ccMinimums: MonthlyPlanSection;
  extraDebtPaydown: MonthlyPlanSection;
  variableSpending: MonthlyPlanSection;
  totalOutflows: number;
  netSurplus: number;
}

export interface WorkbookData {
  transactions: Transaction[];
  checkingBalance: number;
  totalDebits: number;
  totalCredits: number;
  categoryBreakdown: CategoryBreakdownData;
  budgetVsActual: BudgetVsActualRow[];
  debtSnapshot: DebtSnapshotData;
  goals: GoalsData;
  projection: DebtPaydownProjection;
  monthlyPlan: MonthlyPlan;
  loadedAt: string;
}

export interface EditNote {
  id: string;
  route: 'cowork' | 'code';
  cardLabel: string;
  tab: string;
  text: string;
  createdAt: string;
}

export interface MobileTransaction {
  id: string;
  date: string;
  account: string;
  description: string;
  category: string;
  amount: number; // positive = debit/expense
  notes: string;
  createdAt: string;
  spreadDays?: number; // 1 = lump sum (default), >1 = spread over N days starting from date
}
