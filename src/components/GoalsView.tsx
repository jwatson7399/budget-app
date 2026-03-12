import type { WorkbookData } from '../types';
import { Amt } from './Amt';

export function GoalsView({ data }: { data: WorkbookData }) {
  const { goals, projection: proj } = data;
  const weddingPct = Math.round((goals.weddingCurrent / goals.weddingTarget) * 100);
  const shortfall = goals.monthlyNeeded - goals.currentMonthlyRate;

  return (
    <div className="max-w-lg mx-auto p-4 pt-6 space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Goals</h1>

      {/* Wedding Savings Goal */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-3">Wedding Savings Goal</div>
        <div className="flex justify-between items-baseline">
          <Amt v={goals.weddingCurrent} d={2} id="goals-wedding-cur" className="text-2xl font-bold text-slate-800" />
          <span className="text-sm text-slate-400">of <Amt v={goals.weddingTarget} id="goals-wedding-target" /></span>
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
            <Amt v={goals.monthlyNeeded} id="goals-monthly-needed" className="font-bold text-slate-800" />
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Current Rate</div>
            <Amt v={goals.currentMonthlyRate} id="goals-current-rate" className="font-bold text-slate-800" />
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Months Left</div>
            <div className="font-bold text-slate-800">{goals.monthsRemaining}</div>
          </div>
          <div className="bg-slate-50 rounded-lg p-3">
            <div className="text-xs text-slate-400">Gap/mo</div>
            <Amt v={Math.abs(shortfall)} id="goals-gap" prefix={shortfall > 0 ? '-' : ''} className={`font-bold ${shortfall > 0 ? 'text-red-600' : 'text-emerald-600'}`} />
          </div>
        </div>

        <div className={`mt-3 text-sm font-medium px-3 py-2 rounded-lg ${goals.onTrack.startsWith('NO') ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {goals.onTrack}
        </div>
      </div>

      {/* Wedding Savings Runway */}
      <div className="bg-white rounded-xl p-4 shadow-sm overflow-x-auto">
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-2">Wedding Savings Runway</div>
        <table className="text-xs w-full min-w-[500px]">
          <thead>
            <tr className="text-slate-400">
              <th className="text-left py-1 font-medium">Month</th>
              {proj.months.map(m => <th key={m} className="text-right py-1 px-1 font-medium">{m.split(' ')[0]}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-slate-50">
              <td className="py-1.5 text-slate-600 font-medium">Cumulative</td>
              {proj.weddingSavings.cumulative.map((v, i) => (
                <td key={i} className="text-right py-1.5 px-1 text-slate-600"><Amt v={v} id={`goals-cum-${i}`} /></td>
              ))}
            </tr>
            <tr className="border-t border-slate-50">
              <td className="py-1.5 text-slate-600 font-medium">Goal</td>
              {proj.weddingSavings.goal.map((v, i) => (
                <td key={i} className="text-right py-1.5 px-1 text-slate-400"><Amt v={v} id={`goals-goal-${i}`} /></td>
              ))}
            </tr>
            <tr className="border-t border-slate-50">
              <td className="py-1.5 text-slate-600 font-medium">Surplus</td>
              {proj.weddingSavings.surplus.map((v, i) => (
                <td key={i} className={`text-right py-1.5 px-1 font-medium ${v >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  <Amt v={v} id={`goals-surplus-${i}`} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
