import { useState, useMemo } from 'react';
import type { WorkbookData, MobileTransaction, Transaction } from '../types';
import { getBudgetPeriod, fmtDateFull, toISODate } from '../format';
import { EditBtn } from './EditNoteModal';
import { Amt, useHiddenFormat } from './Amt';

/** Dual concentric SVG rings: dim outer (total) + bold inner (variable) */
function DualRing({ outerPct, innerPct, size = 140 }: { outerPct: number; innerPct: number; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;

  // Outer ring: larger, dim — shows total (variable + buffer) progress
  const outerR = 60;
  const outerStroke = 8;
  const outerCirc = 2 * Math.PI * outerR;
  const outerOffset = outerCirc - (Math.min(outerPct, 100) / 100) * outerCirc;

  // Inner ring: smaller, bold — shows variable-only progress
  const innerR = 45;
  const innerStroke = 12;
  const innerCirc = 2 * Math.PI * innerR;
  const innerOffset = innerCirc - (Math.min(innerPct, 100) / 100) * innerCirc;
  const innerColor = innerPct >= 90 ? '#ef4444' : innerPct >= 70 ? '#f59e0b' : '#10b981';

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      {/* Outer track */}
      <circle cx={cx} cy={cy} r={outerR} fill="none" stroke="rgba(100,116,139,0.3)" strokeWidth={outerStroke} />
      {/* Outer fill */}
      <circle cx={cx} cy={cy} r={outerR} fill="none" stroke="#94a3b8" strokeWidth={outerStroke}
        strokeDasharray={outerCirc} strokeDashoffset={outerOffset} strokeLinecap="round"
        opacity={0.35} className="transition-all duration-500" />
      {/* Inner track */}
      <circle cx={cx} cy={cy} r={innerR} fill="none" stroke="rgba(100,116,139,0.5)" strokeWidth={innerStroke} />
      {/* Inner fill */}
      <circle cx={cx} cy={cy} r={innerR} fill="none" stroke={innerColor} strokeWidth={innerStroke}
        strokeDasharray={innerCirc} strokeDashoffset={innerOffset} strokeLinecap="round"
        className="transition-all duration-500" />
    </svg>
  );
}

/** Compute how much of a spread transaction is "realized" as of today */
function realizedAmount(txn: MobileTransaction, today: string): number {
  const spread = txn.spreadDays ?? 1;
  if (spread <= 1) return Math.max(0, txn.amount);
  const startMs = new Date(txn.date + 'T00:00:00').getTime();
  const todayMs = new Date(today + 'T00:00:00').getTime();
  const elapsedDays = Math.floor((todayMs - startMs) / (1000 * 60 * 60 * 24)) + 1;
  const realizedDays = Math.max(0, Math.min(spread, elapsedDays));
  return (txn.amount / spread) * realizedDays;
}

/** How much of a spread txn lands on a specific day */
function spreadAmountOnDay(txn: MobileTransaction, dayISO: string): number {
  const spread = txn.spreadDays ?? 1;
  const txnStart = new Date(txn.date + 'T00:00:00').getTime();
  const dayMs = new Date(dayISO + 'T00:00:00').getTime();
  if (spread <= 1) return dayMs === txnStart ? Math.max(0, txn.amount) : 0;
  const dayIdx = Math.floor((dayMs - txnStart) / (1000 * 60 * 60 * 24));
  if (dayIdx < 0 || dayIdx >= spread) return 0;
  return txn.amount / spread;
}

function addDays(iso: string, n: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Water-level budget visual — 3 day columns with rolling daily allowance */
function BurndownChart({ dailyAllowance, periodStart, today, daysRemaining, workbookTxns, mobileTxns, varCategories }: {
  dailyAllowance: number;
  periodStart: string;
  today: string;
  daysRemaining: number;
  workbookTxns: Transaction[];
  mobileTxns: MobileTransaction[];
  varCategories: Set<string>;
}) {
  const fmt = useHiddenFormat();
  const columns = useMemo(() => {
    // Today's spend
    let todaySpend = 0;
    for (const t of workbookTxns) {
      if (!varCategories.has(t.category) || t.date !== today) continue;
      todaySpend += t.debit;
    }
    for (const t of mobileTxns) {
      if (!varCategories.has(t.category)) continue;
      todaySpend += spreadAmountOnDay(t, today);
    }

    // Today: allowance minus what I spent, leftover rolls forward
    const todayLeft = dailyAllowance - todaySpend;

    // Tomorrow: fresh allowance + today's rollover, minus scheduled spread txns
    const day1 = addDays(today, 1);
    let day1Spend = 0;
    for (const t of mobileTxns) {
      if (!varCategories.has(t.category)) continue;
      day1Spend += spreadAmountOnDay(t, day1);
    }
    const day1Left = dailyAllowance + todayLeft - day1Spend;

    // Day after: fresh allowance + day1 rollover, minus scheduled spread txns
    const day2 = addDays(today, 2);
    let day2Spend = 0;
    for (const t of mobileTxns) {
      if (!varCategories.has(t.category)) continue;
      day2Spend += spreadAmountOnDay(t, day2);
    }
    const day2Left = dailyAllowance + day1Left - day2Spend;

    const dayOfWeek = (iso: string) => {
      const d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('en-US', { weekday: 'short' });
    };

    return [
      { label: 'Today', amount: todayLeft, parts: todaySpend > 0
        ? `${fmt(dailyAllowance)} − ${fmt(todaySpend)} spent`
        : `${fmt(dailyAllowance)} daily` },
      { label: dayOfWeek(day1), amount: day1Left, parts: todayLeft !== 0
        ? `${fmt(dailyAllowance)} + ${fmt(todayLeft)} roll${day1Spend > 0 ? ` − ${fmt(day1Spend)}` : ''}`
        : `${fmt(dailyAllowance)} daily${day1Spend > 0 ? ` − ${fmt(day1Spend)}` : ''}` },
      { label: dayOfWeek(day2), amount: day2Left, parts: day1Left !== dailyAllowance
        ? `${fmt(dailyAllowance)} + ${fmt(day1Left)} roll${day2Spend > 0 ? ` − ${fmt(day2Spend)}` : ''}`
        : `${fmt(dailyAllowance)} daily${day2Spend > 0 ? ` − ${fmt(day2Spend)}` : ''}` },
    ];
  }, [dailyAllowance, periodStart, today, daysRemaining, workbookTxns, mobileTxns, varCategories]);

  // Scale: use the largest column value (or 3x allowance as floor) so bars are relative
  const maxVal = Math.max(dailyAllowance * 3, ...columns.map(c => Math.abs(c.amount)));

  return (
    <div className="rounded-2xl overflow-hidden shadow-md">
      {/* Day pills row */}
      <div className="bg-slate-900 px-3 pt-3 pb-2 flex gap-2">
        {columns.map((col, i) => {
          const isOverflow = col.amount < 0;
          return (
            <div key={i} className="flex-1 text-center">
              <div className={`rounded-full border px-2 py-1.5 ${
                i === 0
                  ? 'border-cyan-400 bg-cyan-500/15'
                  : 'border-slate-600 bg-slate-800'
              }`}>
                <div className={`text-[10px] font-medium ${i === 0 ? 'text-cyan-400' : 'text-slate-400'}`}>{col.label}</div>
                <div className={`text-sm font-bold ${isOverflow ? 'text-amber-400' : i === 0 ? 'text-cyan-300' : 'text-slate-300'}`}>
                  <Amt v={Math.abs(col.amount)} id={`burn-${col.label}`} prefix={isOverflow ? '-' : ''} />
                </div>
              </div>
              <div className="text-[9px] text-slate-500 mt-1 leading-tight">{col.parts}</div>
            </div>
          );
        })}
      </div>

      {/* Water columns */}
      <div className="flex h-44 relative">
        {columns.map((col, i) => {
          const pct = maxVal > 0 ? Math.max(0, Math.min(1, col.amount / maxVal)) : 0;
          const isOverflow = col.amount < 0;
          return (
            <div key={i} className="flex-1 relative overflow-hidden" style={{ borderLeft: i > 0 ? '1px solid rgba(30,41,59,0.5)' : undefined }}>
              {/* Empty (dark) background */}
              <div className="absolute inset-0 bg-slate-900" />
              {/* Filled portion rising from bottom */}
              <div
                className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-out"
                style={{ height: `${pct * 100}%` }}
              >
                {/* Wave-like top edge */}
                <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="absolute top-0 left-0 w-full h-2 -translate-y-full">
                  <path
                    d="M0,8 C20,0 35,6 50,4 C65,2 80,7 100,3 L100,8 Z"
                    fill={isOverflow ? '#f59e0b' : '#06b6d4'}
                    opacity={i === 0 ? 0.9 : 0.5}
                  />
                </svg>
                {/* Gradient fill */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: isOverflow
                      ? 'linear-gradient(to bottom, rgba(245,158,11,0.7) 0%, rgba(245,158,11,0.2) 100%)'
                      : i === 0
                        ? 'linear-gradient(to bottom, rgba(6,182,212,0.85) 0%, rgba(13,148,136,0.4) 100%)'
                        : 'linear-gradient(to bottom, rgba(6,182,212,0.45) 0%, rgba(13,148,136,0.15) 100%)',
                  }}
                />
              </div>
              {/* Overflow indicator */}
              {isOverflow && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-amber-400 text-xs font-semibold bg-slate-900/70 rounded-full px-2 py-0.5">overflow</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Dashboard({ data, mobileTxns, onReload, onEdit, onAddTransaction }: {
  data: WorkbookData;
  mobileTxns: MobileTransaction[];
  onReload: () => void;
  onEdit: (cardLabel: string) => void;
  onAddTransaction: (txn: MobileTransaction) => void;
}) {
  const period = getBudgetPeriod();
  const today = toISODate(new Date());
  const todayMobile = mobileTxns.filter(t => t.date === today);
  const todaySpending = todayMobile.reduce((s, t) => s + t.amount, 0);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [debtOpen, setDebtOpen] = useState(false);
  const [weddingOpen, setWeddingOpen] = useState(false);

  const plan = data.monthlyPlan;

  // Variable spending + buffer (net surplus)
  const varCategoryNames = new Set(plan.variableSpending.items.map(i => i.category));
  const varBudget = plan.variableSpending.total;
  const playBudget = varBudget + plan.netSurplus;
  const periodStart = toISODate(period.start);
  const playActual = data.transactions
    .filter(t => varCategoryNames.has(t.category) && t.date >= periodStart)
    .reduce((s, t) => s + t.debit, 0)
    + mobileTxns
      .filter(t => varCategoryNames.has(t.category) && t.date >= periodStart)
      .reduce((s, t) => s + realizedAmount(t, today), 0);
  const varPct = varBudget > 0 ? Math.round((playActual / varBudget) * 100) : 0;
  const playPct = playBudget > 0 ? Math.round((playActual / playBudget) * 100) : 0;
  const varRemaining = Math.max(0, varBudget - playActual);
  const intoBuffer = playActual > varBudget;
  const dailyAllowance = period.daysRemaining > 0 ? varRemaining / period.daysRemaining : 0;

  // Default category for quick-add: first variable category
  const defaultCategory = plan.variableSpending.items[0]?.category || '';

  const spendingSections = [
    plan.fixedObligations,
    plan.bnpl,
    plan.ccMinimums,
    plan.extraDebtPaydown,
    plan.variableSpending,
  ];

  // Wedding progress
  const weddingPct = Math.round((data.goals.weddingCurrent / data.goals.weddingTarget) * 100);

  return (
    <div className="p-4 pt-6 space-y-3 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{period.label}</h1>
          <p className="text-xs text-slate-400">Loaded {fmtDateFull(data.loadedAt.slice(0, 10))}</p>
        </div>
        <button onClick={onReload} className="text-xs text-slate-400 underline mt-1">Reload</button>
      </div>

      {/* Hero Card — overall budget progress */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-5 shadow-md text-white">
        <div className="flex justify-end -mb-3 -mt-1"><EditBtn onClick={() => onEdit('Budget Progress')} /></div>
        <div className="flex items-center gap-5">
          <div className="relative flex-shrink-0">
            <DualRing outerPct={playPct} innerPct={varPct} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold"><Amt v={dailyAllowance} id="hero-daily" suffix="/day" /><span className="text-xs font-normal text-slate-300"></span></span>
            </div>
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="text-2xl font-bold"><Amt v={varRemaining} id="hero-remaining" /> <span className="text-sm font-normal text-slate-300">left</span></div>
            <div className="text-sm text-slate-300">
              Spent <Amt v={playActual} id="hero-spent" className="text-white font-semibold" /> of <Amt v={varBudget} id="hero-varbudget" /> variable
            </div>
            <div className="flex gap-3 text-xs text-slate-300 pt-1">
              <span>{period.daysRemaining}d remaining</span>
              <span className="text-white font-medium"><Amt v={dailyAllowance} id="hero-daily2" suffix="/day" /></span>
            </div>
            {intoBuffer && (
              <div className="text-xs text-amber-400 font-medium">⚠ Into buffer</div>
            )}
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-600/40 flex justify-between items-center text-xs text-slate-400">
          <div>
            <span>Variable: <Amt v={plan.variableSpending.total} id="footer-var" /></span>
            <span className="mx-2">|</span>
            <span>Buffer: <Amt v={plan.netSurplus} id="footer-buffer" /></span>
          </div>
          <button
            onClick={() => setShowQuickAdd(true)}
            className="text-white/80 bg-white/10 hover:bg-white/20 rounded-lg px-2.5 py-1 text-xs font-medium active:bg-white/30 transition-colors"
          >
            + Add
          </button>
        </div>
      </div>

      {/* Quick-add transaction modal */}
      {showQuickAdd && (
        <QuickAddModal
          categories={plan.variableSpending.items.map(i => i.category)}
          defaultCategory={defaultCategory}
          daysRemaining={period.daysRemaining}
          onSave={(txn) => { onAddTransaction(txn); setShowQuickAdd(false); }}
          onClose={() => setShowQuickAdd(false)}
        />
      )}

      {/* Water-level budget visual */}
      <BurndownChart
        dailyAllowance={dailyAllowance}
        periodStart={periodStart}
        today={today}
        daysRemaining={period.daysRemaining}
        workbookTxns={data.transactions}
        mobileTxns={mobileTxns}
        varCategories={varCategoryNames}
      />

      {/* Quick stats row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-xl p-3 shadow-sm relative">
          <div className="absolute top-1 right-1"><EditBtn onClick={() => onEdit('Checking')} /></div>
          <div className="text-[10px] text-slate-400 uppercase tracking-wide">Checking</div>
          <div className="text-lg font-bold text-slate-800 mt-0.5"><Amt v={data.checkingBalance} id="stat-checking" /></div>
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm relative">
          <div className="absolute top-1 right-1"><EditBtn onClick={() => onEdit('Today Spending')} /></div>
          <div className="text-[10px] text-slate-400 uppercase tracking-wide">Today</div>
          <div className="text-lg font-bold text-slate-800 mt-0.5">
            {todaySpending > 0 ? <Amt v={todaySpending} id="stat-today" /> : '—'}
          </div>
          {todaySpending > 0 && (
            <div className="text-[10px] text-slate-400">{todayMobile.length} txn{todayMobile.length !== 1 ? 's' : ''}</div>
          )}
          {todaySpending === 0 && (
            <div className="text-[10px] text-slate-400">Nothing yet</div>
          )}
        </div>
        <div className="bg-white rounded-xl p-3 shadow-sm relative">
          <div className="absolute top-1 right-1"><EditBtn onClick={() => onEdit('Total Debt')} /></div>
          <div className="text-[10px] text-slate-400 uppercase tracking-wide">Total Debt</div>
          <div className="text-lg font-bold text-slate-800 mt-0.5"><Amt v={data.debtSnapshot.grandTotal} id="stat-debt" /></div>
        </div>
      </div>

      {/* Monthly Budget — from March Plan */}
      <div className="bg-white rounded-xl shadow-sm">
        <button onClick={() => setPlanOpen(!planOpen)} className="w-full flex justify-between items-center p-4 active:bg-slate-50 transition-colors">
          <div className="flex items-center gap-2">
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">Monthly Plan</div>
            <span className={`text-slate-300 text-xs transition-transform ${planOpen ? 'rotate-90' : ''}`}>&#9654;</span>
          </div>
          <div className="flex items-center gap-2">
            <Amt v={plan.totalOutflows} id="plan-total-collapsed" className="text-xs text-slate-500 font-medium" />
            <EditBtn onClick={() => onEdit('Monthly Plan')} />
          </div>
        </button>
        {planOpen && (
          <div className="px-4 pb-4 -mt-1">
            {spendingSections.map(section => (
              <div key={section.label} className="mb-3">
                <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-1">{section.label}</div>
                <div className="space-y-1">
                  {section.items.map(item => (
                    <div key={item.category} className="flex justify-between text-sm">
                      <span className="text-slate-700">{item.category}</span>
                      <Amt v={item.planned} id={`plan-${item.category}`} className="text-slate-700 font-medium" />
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-100 mt-1 pt-1 flex justify-between text-xs text-slate-500 font-medium">
                  <span>Subtotal</span>
                  <Amt v={section.total} id={`subtotal-${section.label}`} />
                </div>
              </div>
            ))}
            <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between text-sm font-bold">
              <span className="text-slate-800">Total Outflows</span>
              <Amt v={plan.totalOutflows} id="plan-total" className="text-slate-800" />
            </div>
            <div className="flex justify-between text-sm font-semibold text-emerald-600 mt-1">
              <span>Buffer (Net Surplus)</span>
              <Amt v={plan.netSurplus} id="plan-surplus" />
            </div>
          </div>
        )}
      </div>

      {/* Progress pills for wedding + debt */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white rounded-xl shadow-sm">
          <button onClick={() => setWeddingOpen(!weddingOpen)} className="w-full p-3 text-left active:bg-slate-50 transition-colors relative">
            <div className="absolute top-1 right-1"><EditBtn onClick={() => onEdit('Wedding Savings')} /></div>
            <div className="flex items-center gap-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Wedding Savings</div>
              <span className={`text-slate-300 text-[9px] transition-transform ${weddingOpen ? 'rotate-90' : ''}`}>&#9654;</span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <Amt v={weddingPct} id="wedding-pct" suffix="%" raw className="text-lg font-bold text-slate-800" />
              <Amt v={data.goals.weddingCurrent} id="wedding-current" className="text-[10px] text-slate-400" />
            </div>
            <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, weddingPct)}%` }} />
            </div>
          </button>
          {weddingOpen && (
            <div className="px-3 pb-3 -mt-1 text-xs space-y-1">
              <div className="flex justify-between"><span className="text-slate-400">Target</span><Amt v={data.goals.weddingTarget} id="wedding-target" className="text-slate-700 font-medium" /></div>
              <div className="flex justify-between"><span className="text-slate-400">Saved</span><Amt v={data.goals.weddingCurrent} id="wedding-saved" className="text-slate-700 font-medium" /></div>
              <div className="flex justify-between"><span className="text-slate-400">Remaining</span><Amt v={data.goals.weddingTarget - data.goals.weddingCurrent} id="wedding-remaining" className="text-slate-700 font-medium" /></div>
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl shadow-sm">
          <button onClick={() => setDebtOpen(!debtOpen)} className="w-full p-3 text-left active:bg-slate-50 transition-colors relative">
            <div className="absolute top-1 right-1"><EditBtn onClick={() => onEdit('Debt Breakdown')} /></div>
            <div className="flex items-center gap-1">
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Debt Breakdown</div>
              <span className={`text-slate-300 text-[9px] transition-transform ${debtOpen ? 'rotate-90' : ''}`}>&#9654;</span>
            </div>
            <div className="text-lg font-bold text-slate-800 mt-1"><Amt v={data.debtSnapshot.grandTotal} id="debt-total-pill" /></div>
          </button>
          {debtOpen && (
            <div className="px-3 pb-3 -mt-1 space-y-0.5 text-xs">
              <div className="flex justify-between"><span className="text-slate-400">CC</span><Amt v={data.debtSnapshot.totalCC} id="debt-cc" className="text-slate-700 font-medium" /></div>
              <div className="flex justify-between"><span className="text-slate-400">Loans</span><Amt v={data.debtSnapshot.totalLoans} id="debt-loans" className="text-slate-700 font-medium" /></div>
              <div className="flex justify-between"><span className="text-slate-400">BNPL</span><Amt v={data.debtSnapshot.totalBNPL} id="debt-bnpl" className="text-slate-700 font-medium" /></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Inline quick-add transaction modal with spread-days picker */
function QuickAddModal({ categories, defaultCategory, daysRemaining, onSave, onClose }: {
  categories: string[];
  defaultCategory: string;
  daysRemaining: number;
  onSave: (txn: MobileTransaction) => void;
  onClose: () => void;
}) {
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [spreadDays, setSpreadDays] = useState(1);
  const maxSpread = Math.max(1, daysRemaining);

  const amt = parseFloat(amount) || 0;
  const perDay = spreadDays > 1 && amt > 0 ? amt / spreadDays : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!desc.trim() || amt <= 0) return;
    onSave({
      id: crypto.randomUUID(),
      date: toISODate(new Date()),
      account: '',
      description: desc.trim(),
      category,
      amount: amt,
      notes: spreadDays > 1 ? `spread over ${spreadDays}d` : '',
      createdAt: new Date().toISOString(),
      spreadDays: spreadDays > 1 ? spreadDays : undefined,
    });
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-xl p-5 pb-8 max-w-lg mx-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-slate-800">Quick Add</h2>
          <button onClick={onClose} className="text-slate-400 text-sm">Cancel</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={desc}
              onChange={e => setDesc(e.target.value)}
              placeholder="What did you spend on?"
              autoFocus
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
            />
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="$0"
              className="w-24 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-right"
            />
          </div>

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm"
          >
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Spread days picker */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-slate-500 font-medium">Impact timing</span>
              {spreadDays > 1 && amt > 0 && (
                <Amt v={perDay} id="quick-perday" suffix="/day" className="text-xs text-blue-600 font-medium" />
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSpreadDays(1)}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${spreadDays === 1 ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSpreadDays(Math.min(7, maxSpread))}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${spreadDays > 1 && spreadDays <= 7 ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
              >
                Spread
              </button>
              <button
                type="button"
                onClick={() => setSpreadDays(maxSpread)}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${spreadDays === maxSpread && maxSpread > 7 ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
              >
                Full period
              </button>
            </div>
            {spreadDays > 1 && (
              <div className="mt-2">
                <input
                  type="range"
                  min={2}
                  max={maxSpread}
                  value={spreadDays}
                  onChange={e => setSpreadDays(parseInt(e.target.value))}
                  className="w-full accent-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>2 days</span>
                  <span className="font-medium text-slate-600">{spreadDays} days</span>
                  <span>{maxSpread} days</span>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!desc.trim() || amt <= 0}
            className="w-full bg-slate-800 text-white rounded-xl py-3 font-medium active:bg-slate-700 disabled:opacity-40 disabled:active:bg-slate-800"
          >
            Add {amt > 0 ? <Amt v={amt} id="quick-total" /> : 'Transaction'}
            {spreadDays > 1 ? ` over ${spreadDays}d` : ''}
          </button>
        </form>
      </div>
    </>
  );
}
