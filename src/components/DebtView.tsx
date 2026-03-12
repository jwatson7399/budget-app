import { useState } from 'react';
import type { WorkbookData } from '../types';
import { fmtPct } from '../format';
import { EditBtn } from './EditNoteModal';
import { Amt } from './Amt';

type Section = 'snapshot' | 'projection' | 'timeline';

export function DebtView({ data, onEdit }: { data: WorkbookData; onEdit: (cardLabel: string) => void }) {
  const [section, setSection] = useState<Section>('snapshot');
  const [showAllCards, setShowAllCards] = useState(false);
  const { debtSnapshot: ds, projection: proj } = data;

  return (
    <div className="max-w-lg mx-auto p-4 pt-6">
      <h1 className="text-xl font-bold text-slate-800 mb-3">Debt</h1>

      {/* Section tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-lg p-1 mb-4">
        {(['snapshot', 'projection', 'timeline'] as Section[]).map(s => (
          <button key={s} onClick={() => setSection(s)}
            className={`flex-1 text-xs py-2 rounded-md font-medium capitalize ${section === s ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >{s}</button>
        ))}
      </div>

      {section === 'snapshot' && (
        <div className="space-y-4">
          {/* Grand total */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Grand Total Debt</div>
              <EditBtn onClick={() => onEdit('Grand Total Debt')} />
            </div>
            <div className="text-2xl font-bold text-slate-800 mt-1"><Amt v={ds.grandTotal} id="debt-grand" /></div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-xs text-slate-500">
              <div><div className="text-slate-400">Credit Cards</div><Amt v={ds.totalCC} id="debt-snap-cc" /></div>
              <div><div className="text-slate-400">Loans</div><Amt v={ds.totalLoans} id="debt-snap-loans" /></div>
              <div><div className="text-slate-400">BNPL</div><Amt v={ds.totalBNPL} id="debt-snap-bnpl" /></div>
            </div>
          </div>

          {/* Credit Cards */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Credit Cards</div>
              <EditBtn onClick={() => onEdit('Credit Cards')} />
            </div>
            <div className="space-y-3">
              {ds.creditCards.map(c => (
                <div key={c.name} className="flex justify-between items-start">
                  <div>
                    <div className="text-sm font-medium text-slate-700">{c.name}</div>
                    <div className="text-xs text-slate-400">
                      {c.apr != null ? `${fmtPct(c.apr)} APR` : 'Paid off'}
                      {c.dueDate ? ` · Due ${c.dueDate}` : ''}
                    </div>
                    {c.status && <div className="text-[10px] text-amber-600 mt-0.5">{c.status}</div>}
                  </div>
                  <Amt v={c.balance} d={2} id={`cc-${c.name}`} className={`text-sm font-medium ${c.balance > 0 ? 'text-slate-800' : 'text-emerald-600'}`} />
                </div>
              ))}
            </div>
          </div>

          {/* Personal Loans */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Personal Loans</div>
              <EditBtn onClick={() => onEdit('Personal Loans')} />
            </div>
            <div className="space-y-3">
              {ds.personalLoans.map(l => (
                <div key={l.lender} className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-slate-700">{l.lender}</div>
                    <div className="text-xs text-slate-400"><Amt v={l.monthlyPayment} d={2} id={`loan-mo-${l.lender}`} suffix="/mo" /></div>
                  </div>
                  <Amt v={l.balance} id={`loan-${l.lender}`} className="text-sm font-medium text-slate-800" />
                </div>
              ))}
            </div>
          </div>

          {/* BNPL */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Buy Now Pay Later</div>
              <EditBtn onClick={() => onEdit('BNPL')} />
            </div>
            <div className="space-y-3">
              {ds.bnpl.map(b => (
                <div key={b.platform} className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-medium text-slate-700">{b.platform}</div>
                    <div className="text-xs text-slate-400">~<Amt v={b.monthlyPayment} d={2} id={`bnpl-mo-${b.platform}`} suffix="/mo" /></div>
                  </div>
                  <Amt v={b.totalOwed} d={2} id={`bnpl-${b.platform}`} className="text-sm font-medium text-slate-800" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'projection' && (
        <div className="space-y-4">
          {/* Summary card — most important info up front */}
          {proj.summary.length > 0 && (
            <div className="bg-gradient-to-br from-slate-800 to-slate-700 rounded-2xl p-4 shadow-md text-white">
              <div className="flex justify-between items-center mb-2">
              <div className="text-xs text-slate-300 uppercase tracking-wide">Projection Summary</div>
              <EditBtn onClick={() => onEdit('Projection Summary')} />
            </div>
              {proj.summary.map(s => (
                <div key={s.label} className="flex justify-between text-sm py-1.5 border-b border-slate-600/40 last:border-0">
                  <span className="text-slate-300">{s.label}</span>
                  <span className="font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Assumptions */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Assumptions</div>
              <EditBtn onClick={() => onEdit('Assumptions')} />
            </div>
            {proj.assumptions.map(a => (
              <div key={a.label} className="flex justify-between text-sm py-1">
                <span className="text-slate-600">{a.label}</span>
                <Amt v={a.value} id={`assume-${a.label}`} className="text-slate-800 font-medium" />
              </div>
            ))}
          </div>

          {/* Card Balances — card-based instead of table */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">Card Balances by Month</div>
              <EditBtn onClick={() => onEdit('Card Balances')} />
            </div>
            {proj.cardBalances.map(row => {
              // "killed" = balance hit $0 within visible months; "on track" = has a kill date in timeline but not yet $0
              const firstKilledIdx = row.values.findIndex(v => v === 'KILLED');
              const visibleCount = showAllCards ? row.values.length : Math.min(3, row.values.length);
              const killedInView = firstKilledIdx >= 0 && firstKilledIdx < visibleCount;
              const killEntry = proj.killTimeline.find(k => k.event.toLowerCase().includes(row.card.toLowerCase()) && k.event.includes('KILLED'));
              const hasKillDate = firstKilledIdx >= 0 || !!killEntry;
              const killMonth = killEntry?.month;

              const badgeLabel = killedInView ? 'KILLED' : hasKillDate ? (killMonth ? `Paid off ${killMonth}` : 'On Track') : null;
              const badgeCls = killedInView
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-blue-100 text-blue-600';
              const borderCls = killedInView
                ? 'border-l-4 border-emerald-400'
                : hasKillDate ? 'border-l-4 border-blue-300' : '';

              return (
                <div key={row.card} className={`bg-white rounded-xl p-3 shadow-sm ${borderCls}`}>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-slate-700">{row.card}</span>
                    {badgeLabel && <span className={`text-[10px] ${badgeCls} px-2 py-0.5 rounded-full font-medium`}>{badgeLabel}</span>}
                  </div>
                  <div className="flex gap-3 flex-wrap text-xs text-slate-400 mt-1">
                    {row.values.slice(0, visibleCount).map((v, i) => (
                      <span key={i}>
                        <span className="text-slate-300">{proj.months[i]?.split(' ')[0]}: </span>
                        <span className={v === 'KILLED' ? 'text-emerald-600 font-bold' : 'text-slate-600'}>
                          {v === 'KILLED' ? 'KILLED' : <Amt v={v as number} id={`cb-${row.card}-${i}`} />}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            {proj.months.length > 3 && (
              <button onClick={() => setShowAllCards(!showAllCards)}
                className="text-xs text-blue-600 font-medium px-1">
                {showAllCards ? 'Show less' : `Show all ${proj.months.length} months`}
              </button>
            )}
          </div>

          {/* Cash flow — current month only */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">
                Cash Flow — {proj.months[0]?.split(' ')[0] ?? 'Current'}
              </div>
              <EditBtn onClick={() => onEdit('Cash Flow')} />
            </div>
            <div className="space-y-1.5">
              {proj.cashFlow.map(row => (
                <div key={row.label} className="flex justify-between text-sm">
                  <span className="text-slate-600">{row.label}</span>
                  <Amt v={row.values[0] ?? 0} id={`cf-${row.label}`} className="text-slate-800 font-medium" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'timeline' && (
        <div className="space-y-4">
          {/* Kill Timeline */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Card Kill Timeline</div>
              <EditBtn onClick={() => onEdit('Kill Timeline')} />
            </div>
            <div className="relative pl-6">
              <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-200" />
              {proj.killTimeline.map((k, i) => {
                const isKill = k.event.includes('KILLED');
                return (
                  <div key={i} className="relative mb-4 last:mb-0">
                    <div className={`absolute -left-4 top-1 w-3 h-3 rounded-full border-2 ${isKill ? 'bg-emerald-500 border-emerald-500' : 'bg-amber-500 border-amber-500'}`} />
                    <div className="text-xs text-slate-400 font-medium">{k.month}</div>
                    <div className={`text-sm font-medium ${isKill ? 'text-emerald-700' : 'text-amber-700'}`}>{k.event}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Avalanche Priority */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-center mb-3">
              <div className="text-xs text-slate-400 uppercase tracking-wide">Avalanche Priority (by APR)</div>
              <EditBtn onClick={() => onEdit('Avalanche Priority')} />
            </div>
            {data.goals.avalanchePriority.map(a => (
              <div key={a.rank} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                <div className="w-6 h-6 bg-slate-800 text-white rounded-full text-xs flex items-center justify-center font-bold">{a.rank}</div>
                <div>
                  <div className="text-sm font-medium text-slate-700">{a.name}</div>
                  <div className="text-xs text-slate-400">{a.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
