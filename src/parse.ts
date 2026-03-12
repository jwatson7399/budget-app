import * as XLSX from 'xlsx';
import type {
  WorkbookData, Transaction, CategoryBreakdownData, CategoryBreakdownRow,
  BudgetVsActualRow, DebtSnapshotData, DebtSnapshotCard, DebtSnapshotLoan, DebtSnapshotBNPL,
  GoalsData, DebtPaydownProjection, ProjectionCardRow, ProjectionCashFlowRow,
  MonthlyPlan, MonthlyPlanSection, MonthlyPlanItem,
} from './types';

function toISODate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') {
    // Excel serial date
    const d = XLSX.SSF.parse_date_code(v);
    return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
  }
  return String(v || '');
}

function num(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const n = parseFloat(v.replace(/[$,]/g, ''));
    return isNaN(n) ? 0 : n;
  }
  return 0;
}

function str(v: unknown): string {
  return v == null ? '' : String(v).trim();
}

function parseTransactions(ws: XLSX.WorkSheet): { transactions: Transaction[]; checkingBalance: number; totalDebits: number; totalCredits: number } {
  const range = XLSX.utils.decode_range(ws['!ref']!);
  const transactions: Transaction[] = [];
  let checkingBalance = 0;
  let totalDebits = 0;
  let totalCredits = 0;

  for (let r = 1; r <= range.e.r; r++) {
    const row = [];
    for (let c = 0; c <= 6; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }

    // Row 158 (0-indexed: 157) = TOTALS
    if (row[0] === 'TOTALS') {
      totalDebits = num(row[4]);
      totalCredits = num(row[5]);
      continue;
    }
    // Row 159 (0-indexed: 158) = WF CHECKING BALANCE
    if (row[2] === 'WF CHECKING BALANCE') {
      checkingBalance = num(row[5]);
      continue;
    }
    // Skip empty rows / non-data
    if (row[0] == null && row[1] == null) continue;
    if (row[0] == null) continue;

    transactions.push({
      date: toISODate(row[0]),
      account: str(row[1]),
      description: str(row[2]),
      category: str(row[3]),
      debit: num(row[4]),
      credit: num(row[5]),
      notes: str(row[6]),
    });
  }

  return { transactions, checkingBalance, totalDebits, totalCredits };
}

function parseCategoryBreakdown(ws: XLSX.WorkSheet): CategoryBreakdownData {
  const spending: CategoryBreakdownRow[] = [];
  const debtPayments: CategoryBreakdownRow[] = [];
  const income: CategoryBreakdownData['income'] = [];

  const range = XLSX.utils.decode_range(ws['!ref']!);
  const getRow = (r: number) => {
    const row = [];
    for (let c = 0; c <= 5; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }
    return row;
  };

  // Spending: rows 5-15 (0-indexed: 5-15)
  for (let r = 5; r <= Math.min(15, range.e.r); r++) {
    const row = getRow(r);
    if (!row[0] || str(row[0]).startsWith('TOTAL')) break;
    spending.push({
      category: str(row[0]),
      totalSpent: num(row[1]),
      totalCredits: num(row[2]),
      numTransactions: num(row[3]),
      avgTransaction: row[4] === '-' ? null : num(row[4]),
      pctOfSpending: row[5] != null ? num(row[5]) : null,
    });
  }

  // Debt payments: rows 19-22 (0-indexed: 19-22)
  for (let r = 19; r <= Math.min(22, range.e.r); r++) {
    const row = getRow(r);
    if (!row[0] || str(row[0]).startsWith('TOTAL')) break;
    debtPayments.push({
      category: str(row[0]),
      totalSpent: num(row[1]),
      totalCredits: num(row[2]),
      numTransactions: num(row[3]),
      avgTransaction: num(row[4]),
      pctOfSpending: null,
    });
  }

  // Income: rows 26-29 (0-indexed: 26-29)
  for (let r = 26; r <= Math.min(29, range.e.r); r++) {
    const row = getRow(r);
    if (!row[0] || str(row[0]).startsWith('TOTAL')) break;
    income.push({
      category: str(row[0]),
      totalReceived: num(row[1]),
      numTransactions: num(row[3]),
      avgTransaction: row[4] != null ? num(row[4]) : null,
    });
  }

  return { spending, debtPayments, income };
}

function parseBudgetVsActual(ws: XLSX.WorkSheet): BudgetVsActualRow[] {
  const rows: BudgetVsActualRow[] = [];
  const range = XLSX.utils.decode_range(ws['!ref']!);

  for (let r = 1; r <= range.e.r; r++) {
    const row = [];
    for (let c = 0; c <= 3; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }
    if (!row[0]) continue;
    rows.push({
      category: str(row[0]),
      budget: row[1] != null ? num(row[1]) : null,
      actual: num(row[2]),
      variance: row[3] != null ? num(row[3]) : null,
    });
  }
  return rows;
}

function parseDebtSnapshot(ws: XLSX.WorkSheet): DebtSnapshotData {
  const creditCards: DebtSnapshotCard[] = [];
  const personalLoans: DebtSnapshotLoan[] = [];
  const bnpl: DebtSnapshotBNPL[] = [];

  const getRow = (r: number) => {
    const row = [];
    for (let c = 0; c <= 5; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }
    return row;
  };

  // Credit cards: rows 4-11 (0-indexed), header at row 3
  for (let r = 4; r <= 11; r++) {
    const row = getRow(r);
    if (!row[0] || row[0] === 'PERSONAL LOANS') break;
    creditCards.push({
      name: str(row[0]),
      balance: num(row[1]),
      apr: row[2] === 'N/A' ? null : num(row[2]),
      minPayment: row[3] != null ? num(row[3]) : null,
      dueDate: str(row[4]),
      status: str(row[5]),
    });
  }

  // Personal loans: rows 15-22
  for (let r = 15; r <= 22; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    personalLoans.push({
      lender: str(row[0]),
      balance: num(row[1]),
      monthlyPayment: num(row[2]),
    });
  }

  // BNPL: rows 26-28
  for (let r = 26; r <= 28; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    bnpl.push({
      platform: str(row[0]),
      totalOwed: num(row[1]),
      monthlyPayment: num(row[2]),
    });
  }

  // Totals: rows 31-34
  const totalCC = num(getRow(31)[1]);
  const totalLoans = num(getRow(32)[1]);
  const totalBNPL = num(getRow(33)[1]);
  const grandTotal = num(getRow(34)[1]);

  return { creditCards, personalLoans, bnpl, totalCC, totalLoans, totalBNPL, grandTotal };
}

function parseGoals(ws: XLSX.WorkSheet): GoalsData {
  const getRow = (r: number) => {
    const row = [];
    for (let c = 0; c <= 1; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }
    return row;
  };

  const avalanchePriority: GoalsData['avalanchePriority'] = [];
  const range = XLSX.utils.decode_range(ws['!ref']!);
  for (let r = 11; r <= range.e.r; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    const name = str(row[0]);
    const match = name.match(/^(\d+)\.\s*(.+)/);
    if (match) {
      avalanchePriority.push({ rank: parseInt(match[1]), name: match[2], detail: str(row[1]) });
    }
  }

  return {
    weddingTarget: num(getRow(1)[1]),
    weddingCurrent: num(getRow(2)[1]),
    weddingTargetDate: str(getRow(3)[1]),
    monthsRemaining: num(getRow(4)[1]),
    monthlyNeeded: num(getRow(5)[1]),
    currentMonthlyRate: num(getRow(6)[1]),
    onTrack: str(getRow(7)[1]),
    avalanchePriority,
  };
}

function parseProjection(ws: XLSX.WorkSheet): DebtPaydownProjection {
  const getRow = (r: number, maxCol = 11) => {
    const row = [];
    for (let c = 0; c <= maxCol; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      row.push(cell ? cell.v : null);
    }
    return row;
  };

  // Assumptions: rows 4-9 (0-indexed)
  const assumptions: DebtPaydownProjection['assumptions'] = [];
  for (let r = 4; r <= 9; r++) {
    const row = getRow(r);
    if (row[0] && row[1] != null) {
      assumptions.push({ label: str(row[0]), value: num(row[1]) });
    }
  }

  // Starting card data: rows 13-20
  const startingCards: DebtPaydownProjection['startingCards'] = [];
  for (let r = 13; r <= 19; r++) {
    const row = getRow(r);
    if (!row[0] || str(row[0]).startsWith('TOTAL')) break;
    startingCards.push({
      card: str(row[0]),
      balance: num(row[1]),
      apr: num(row[2]),
      minimum: num(row[3]),
      avalancheRank: num(row[4]),
    });
  }

  // Month headers: row 23 (0-indexed)
  const monthRow = getRow(23);
  const months = monthRow.slice(1).filter(v => v != null && String(v) !== 'Total').map(String) as string[];

  // Card balances: rows 25-31 (0-indexed)
  const cardBalances: ProjectionCardRow[] = [];
  for (let r = 25; r <= 31; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    const values = row.slice(1, 1 + months.length).map(v =>
      v === 'KILLED' ? 'KILLED' as const : num(v)
    );
    cardBalances.push({ card: str(row[0]), values });
  }

  // Total debt row 32
  const totalRow = getRow(32);
  const totalDebt = totalRow.slice(1, 1 + months.length).map(v =>
    typeof v === 'string' && v.startsWith('Start') ? v : (typeof v === 'number' ? v : str(v))
  );

  // Cash flow: rows 35-42
  const cashFlow: ProjectionCashFlowRow[] = [];
  for (let r = 35; r <= 42; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    cashFlow.push({
      label: str(row[0]),
      values: row.slice(1, 1 + months.length).map(v => num(v)),
    });
  }

  // Wedding savings: rows 45-48
  const weddingSavings = {
    monthlyDeposit: getRow(45).slice(1, 1 + months.length).map(v => num(v)),
    cumulative: getRow(46).slice(1, 1 + months.length).map(v => num(v)),
    goal: getRow(47).slice(1, 1 + months.length).map(v => num(v)),
    surplus: getRow(48).slice(1, 1 + months.length).map(v => num(v)),
  };

  // Kill timeline: rows 51-57
  const killTimeline: DebtPaydownProjection['killTimeline'] = [];
  for (let r = 51; r <= 57; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    killTimeline.push({ month: str(row[0]).trim(), event: str(row[1]) });
  }

  // Summary: rows 60-66
  const summary: DebtPaydownProjection['summary'] = [];
  for (let r = 60; r <= 66; r++) {
    const row = getRow(r);
    if (!row[0]) break;
    summary.push({ label: str(row[0]), value: str(row[1]) });
  }

  return { months, assumptions, startingCards, cardBalances, totalDebt, cashFlow, weddingSavings, killTimeline, summary };
}

function parsePlanSection(ws: XLSX.WorkSheet, label: string, startRow: number, endRow: number, totalRow: number): MonthlyPlanSection {
  const items: MonthlyPlanItem[] = [];
  for (let r = startRow; r <= endRow; r++) {
    const catCell = ws[XLSX.utils.encode_cell({ r: r - 1, c: 0 })];
    const planCell = ws[XLSX.utils.encode_cell({ r: r - 1, c: 1 })];
    const noteCell = ws[XLSX.utils.encode_cell({ r: r - 1, c: 3 })];
    const category = catCell ? str(catCell.v) : '';
    if (!category) continue;
    items.push({ category, planned: planCell ? num(planCell.v) : 0, notes: noteCell ? str(noteCell.v) : '' });
  }
  const totalCell = ws[XLSX.utils.encode_cell({ r: totalRow - 1, c: 1 })];
  return { label, items, total: totalCell ? num(totalCell.v) : 0 };
}

function parseMonthlyPlan(ws: XLSX.WorkSheet): MonthlyPlan {
  const income = parsePlanSection(ws, 'Income', 6, 8, 9);
  const fixedObligations = parsePlanSection(ws, 'Fixed Obligations', 12, 17, 18);
  const bnpl = parsePlanSection(ws, 'BNPL', 21, 23, 24);
  const ccMinimums = parsePlanSection(ws, 'CC Minimums', 27, 33, 34);
  const extraDebtPaydown = parsePlanSection(ws, 'Extra Debt Paydown', 37, 37, 38);
  const variableSpending = parsePlanSection(ws, 'Variable Spending', 41, 47, 48);

  const outflowCell = ws[XLSX.utils.encode_cell({ r: 50, c: 1 })]; // row 51
  const surplusCell = ws[XLSX.utils.encode_cell({ r: 51, c: 1 })]; // row 52
  return {
    income,
    fixedObligations,
    bnpl,
    ccMinimums,
    extraDebtPaydown,
    variableSpending,
    totalOutflows: outflowCell ? num(outflowCell.v) : 0,
    netSurplus: surplusCell ? num(surplusCell.v) : 0,
  };
}

export function parseWorkbook(buffer: ArrayBuffer): WorkbookData {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });

  const txSheet = wb.Sheets['Transactions'];
  const { transactions, checkingBalance, totalDebits, totalCredits } = parseTransactions(txSheet);

  const categoryBreakdown = parseCategoryBreakdown(wb.Sheets['Category Breakdown']);
  const budgetVsActual = parseBudgetVsActual(wb.Sheets['Budget vs Actual']);
  const debtSnapshot = parseDebtSnapshot(wb.Sheets['Debt Snapshot']);
  const goals = parseGoals(wb.Sheets['Goals Tracker']);
  const projection = parseProjection(wb.Sheets['Debt Paydown Projection']);
  const planSheetName = wb.SheetNames.find(n => /march\s*plan/i.test(n));
  if (!planSheetName) {
    console.warn('Available sheets:', wb.SheetNames);
  }
  const monthlyPlan = planSheetName
    ? parseMonthlyPlan(wb.Sheets[planSheetName])
    : { income: { label: 'Income', items: [], total: 0 }, fixedObligations: { label: 'Fixed Obligations', items: [], total: 0 }, bnpl: { label: 'BNPL', items: [], total: 0 }, ccMinimums: { label: 'CC Minimums', items: [], total: 0 }, extraDebtPaydown: { label: 'Extra Debt Paydown', items: [], total: 0 }, variableSpending: { label: 'Variable Spending', items: [], total: 0 }, totalOutflows: 0, netSurplus: 0 };

  return {
    transactions,
    checkingBalance,
    totalDebits,
    totalCredits,
    categoryBreakdown,
    budgetVsActual,
    debtSnapshot,
    goals,
    projection,
    monthlyPlan,
    loadedAt: new Date().toISOString(),
  };
}
