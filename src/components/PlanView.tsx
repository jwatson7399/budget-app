import { useState } from 'react';
import type { WorkbookData } from '../types';
import { EditBtn } from './EditNoteModal';
import { Amt } from './Amt';

export function PlanView({ data, onEdit }: { data: WorkbookData; onEdit: (cardLabel: string) => void }) {
  const { goals, projection: proj, categoryBreakdown: cb } = data;
  const weddingPct = Math.round((goals.weddingCurrent / goals.weddingTarget) * 100);
  const shortfall = goals.monthlyNeeded - goals.currentMonthlyRate;

  const [showAllRunway, setShowAllRunway] = useState(false);
  const visibleMonths = showAllRunway ? proj.months.length : Math.min(3, proj.months.length);

  return (
    <div className="max-w-lg mx-auto p-4 pt-6 space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Plan</h1>

      {/* Wedding Savings Goal */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <div className="text-xs text-slate-400 uppercase tracking-wide">Wedding Savings Goal</div>
          <EditBtn onClick={() => onEdit('Wedding Savings Goal')} />
        </div>
        <div className="flex justify-between items-baseline">
          <Amt v={goals.weddingCurrent} d={2} id="plan-wedding-cur" className="text-2xl font-bold text-slate-800" />
          <span className="text-sm text-slate-400">of <Amt v={goals.weddingTarget} id="plan-wedding-target" /></span>
        </div>
        <div className="mt-2 h-4 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.min(100, weddingPct)}%` }} />
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-1">
          <span>{weddingPct}%</span>
          <span>Target: {goals.weddingTargetDate}</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Monthly Needed</div>
            <Amt v={goals.monthlyNeeded} id="plan-monthly-needed" className="font-bold text-slate-800" />
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Current Rate</div>
            <Amt v={goals.currentMonthlyRate} id="plan-current-rate" className="font-bold text-slate-800" />
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Months Left</div>
            <div className="font-bold text-slate-800">{goals.monthsRemaining}</div>
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Gap/mo</div>
            <Amt v={Math.abs(shortfall)} id="plan-gap" prefix={shortfall > 0 ? '-' : ''} className={`font-bold ${shortfall > 0 ? 'text-red-600' : 'text-emerald-600'}`} />
          </div>
        </div>

        <div className={`mt-3 text-sm font-medium px-3 py-2 rounded-lg ${goals.onTrack.startsWith('NO') ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {goals.onTrack}
        </div>
      </div>

      {/* Wedding Savings Runway — card-based */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex justify-between items-center mb-3">
          <div className="text-xs text-slate-400 uppercase tracking-wide">Savings Runway</div>
          <EditBtn onClick={() => onEdit('Savings Runway')} />
        </div>
        <div className="space-y-2">
          {proj.months.slice(0, visibleMonths).map((m, i) => {
            const surplus = proj.weddingSavings.surplus[i];
            return (
              <div key={m} className={`rounded-lg p-3 border-l-4 ${surplus >= 0 ? 'border-emerald-400 bg-emerald-50/50' : 'border-red-400 bg-red-50/50'}`}>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-slate-700">{m}</span>
                  <Amt v={surplus} id={`runway-surplus-${i}`} prefix={surplus >= 0 ? '+' : ''} className={`text-sm font-bold ${surplus >= 0 ? 'text-emerald-600' : 'text-red-600'}`} />
                </div>
                <div className="flex gap-4 text-xs text-slate-400 mt-0.5">
                  <span>Saved: <Amt v={proj.weddingSavings.cumulative[i]} id={`runway-saved-${i}`} /></span>
                  <span>Goal: <Amt v={proj.weddingSavings.goal[i]} id={`runway-goal-${i}`} /></span>
                </div>
              </div>
            );
          })}
        </div>
        {proj.months.length > 3 && (
          <button onClick={() => setShowAllRunway(!showAllRunway)}
            className="mt-2 text-xs text-blue-600 font-medium">
            {showAllRunway ? 'Show less' : `Show all ${proj.months.length} months`}
          </button>
        )}
      </div>

      {/* Spending Categories — card-based */}
      <div className="space-y-1.5">
        <div className="flex justify-between items-center px-1">
          <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">Spending Categories</div>
          <EditBtn onClick={() => onEdit('Spending Categories')} />
        </div>
        {cb.spending.map(r => (
          <div key={r.category} className="bg-white rounded-xl p-3 shadow-sm">
            <div className="flex justify-between items-baseline">
              <span className="text-sm font-medium text-slate-700">{r.category}</span>
              <Amt v={r.totalSpent} d={2} id={`spend-${r.category}`} className="text-sm font-bold text-slate-800" />
            </div>
            <div className="flex gap-3 text-xs text-slate-400 mt-1">
              <span>{r.numTransactions} txn{r.numTransactions !== 1 ? 's' : ''}</span>
              {r.avgTransaction != null && <span>avg <Amt v={r.avgTransaction} d={2} id={`spend-avg-${r.category}`} /></span>}
              {r.pctOfSpending != null && <span>{(r.pctOfSpending * 100).toFixed(1)}%</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Debt Payments */}
      {cb.debtPayments.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between items-center px-1">
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">Debt Payments & Transfers</div>
            <EditBtn onClick={() => onEdit('Debt Payments')} />
          </div>
          {cb.debtPayments.map(r => (
            <div key={r.category} className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex justify-between items-baseline">
                <span className="text-sm font-medium text-slate-700">{r.category}</span>
                <Amt v={r.totalSpent} d={2} id={`dpay-${r.category}`} className="text-sm font-bold text-slate-800" />
              </div>
              <div className="flex gap-3 text-xs text-slate-400 mt-1">
                <span>{r.numTransactions} txn{r.numTransactions !== 1 ? 's' : ''}</span>
                {r.totalCredits > 0 && <span>credits: <Amt v={r.totalCredits} d={2} id={`dpay-cr-${r.category}`} /></span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Income */}
      {cb.income.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex justify-between items-center px-1">
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">Income & Credits</div>
            <EditBtn onClick={() => onEdit('Income')} />
          </div>
          {cb.income.map(r => (
            <div key={r.category} className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex justify-between items-baseline">
                <span className="text-sm font-medium text-slate-700">{r.category}</span>
                <Amt v={r.totalReceived} d={2} id={`income-${r.category}`} className="text-sm font-bold text-emerald-600" />
              </div>
              <div className="flex gap-3 text-xs text-slate-400 mt-1">
                <span>{r.numTransactions} txn{r.numTransactions !== 1 ? 's' : ''}</span>
                {r.avgTransaction != null && <span>avg <Amt v={r.avgTransaction} d={2} id={`income-avg-${r.category}`} /></span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
