import type { WorkbookData } from '../types';
import { Amt } from './Amt';

export function CategoryBreakdown({ data }: { data: WorkbookData }) {
  const { spending, debtPayments, income } = data.categoryBreakdown;

  return (
    <div className="max-w-lg mx-auto p-4 pt-6 space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Spending</h1>

      {/* Spending Categories */}
      <div className="bg-white rounded-xl p-4 shadow-sm overflow-x-auto">
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Spending Categories</div>
        <table className="text-xs w-full min-w-[400px]">
          <thead>
            <tr className="text-slate-400 border-b border-slate-100">
              <th className="text-left py-1.5 font-medium">Category</th>
              <th className="text-right py-1.5 font-medium">Total</th>
              <th className="text-right py-1.5 font-medium">#</th>
              <th className="text-right py-1.5 font-medium">Avg</th>
              <th className="text-right py-1.5 font-medium">%</th>
            </tr>
          </thead>
          <tbody>
            {spending.map(r => (
              <tr key={r.category} className="border-b border-slate-50">
                <td className="py-2 text-slate-700 font-medium">{r.category}</td>
                <td className="text-right py-2 text-slate-600"><Amt v={r.totalSpent} d={2} id={`cb-spend-${r.category}`} /></td>
                <td className="text-right py-2 text-slate-400">{r.numTransactions}</td>
                <td className="text-right py-2 text-slate-400">{r.avgTransaction != null ? <Amt v={r.avgTransaction} d={2} id={`cb-avg-${r.category}`} /> : '-'}</td>
                <td className="text-right py-2 text-slate-400">{r.pctOfSpending != null ? `${(r.pctOfSpending * 100).toFixed(1)}%` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Debt Payments */}
      <div className="bg-white rounded-xl p-4 shadow-sm overflow-x-auto">
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Debt Payments & Transfers</div>
        <table className="text-xs w-full">
          <thead>
            <tr className="text-slate-400 border-b border-slate-100">
              <th className="text-left py-1.5 font-medium">Category</th>
              <th className="text-right py-1.5 font-medium">Spent</th>
              <th className="text-right py-1.5 font-medium">Credits</th>
              <th className="text-right py-1.5 font-medium">#</th>
            </tr>
          </thead>
          <tbody>
            {debtPayments.map(r => (
              <tr key={r.category} className="border-b border-slate-50">
                <td className="py-2 text-slate-700 font-medium">{r.category}</td>
                <td className="text-right py-2 text-slate-600"><Amt v={r.totalSpent} d={2} id={`cb-dp-${r.category}`} /></td>
                <td className="text-right py-2 text-slate-400"><Amt v={r.totalCredits} d={2} id={`cb-dpcr-${r.category}`} /></td>
                <td className="text-right py-2 text-slate-400">{r.numTransactions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Income */}
      <div className="bg-white rounded-xl p-4 shadow-sm overflow-x-auto">
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Income & Credits</div>
        <table className="text-xs w-full">
          <thead>
            <tr className="text-slate-400 border-b border-slate-100">
              <th className="text-left py-1.5 font-medium">Category</th>
              <th className="text-right py-1.5 font-medium">Received</th>
              <th className="text-right py-1.5 font-medium">#</th>
              <th className="text-right py-1.5 font-medium">Avg</th>
            </tr>
          </thead>
          <tbody>
            {income.map(r => (
              <tr key={r.category} className="border-b border-slate-50">
                <td className="py-2 text-slate-700 font-medium">{r.category}</td>
                <td className="text-right py-2 text-emerald-600 font-medium"><Amt v={r.totalReceived} d={2} id={`cb-inc-${r.category}`} /></td>
                <td className="text-right py-2 text-slate-400">{r.numTransactions}</td>
                <td className="text-right py-2 text-slate-400">{r.avgTransaction != null ? <Amt v={r.avgTransaction} d={2} id={`cb-inca-${r.category}`} /> : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
