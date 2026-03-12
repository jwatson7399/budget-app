import { useState, useMemo } from 'react';
import type { WorkbookData, MobileTransaction } from '../types';
import { fmtDate } from '../format';
import { AddTransactionForm } from './AddTransactionForm';
import { ExportButton } from './ExportButton';
import { EditBtn } from './EditNoteModal';
import { Amt } from './Amt';

export function TransactionsList({ data, mobileTxns, onAdd, onDelete, onEdit }: {
  data: WorkbookData;
  mobileTxns: MobileTransaction[];
  onAdd: (txn: MobileTransaction) => void;
  onDelete: (id: string) => void;
  onEdit: (cardLabel: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [filterAccount, setFilterAccount] = useState('');

  const categories = useMemo(() => {
    const s = new Set(data.transactions.map(t => t.category));
    return Array.from(s).sort();
  }, [data]);

  const accounts = useMemo(() => {
    const s = new Set(data.transactions.map(t => t.account));
    return Array.from(s).sort();
  }, [data]);

  // Merge workbook transactions + mobile transactions
  const allTxns = useMemo(() => {
    const wb = data.transactions
      .filter(t => t.category !== 'Starting Balance')
      .map(t => ({
        id: `wb-${t.date}-${t.description}`,
        date: t.date,
        account: t.account,
        description: t.description,
        category: t.category,
        amount: t.debit || -(t.credit || 0),
        notes: t.notes,
        isMobile: false,
      }));
    const mobile = mobileTxns.map(t => ({
      id: t.id,
      date: t.date,
      account: t.account,
      description: t.description,
      category: t.category,
      amount: t.amount,
      notes: t.notes,
      isMobile: true,
    }));
    return [...mobile, ...wb]
      .filter(t => (!filterCat || t.category === filterCat) && (!filterAccount || t.account === filterAccount))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data, mobileTxns, filterCat, filterAccount]);

  if (showForm) {
    return <AddTransactionForm categories={categories} accounts={accounts} onSave={txn => { onAdd(txn); setShowForm(false); }} onCancel={() => setShowForm(false)} />;
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="p-4 pt-6 pb-2 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-slate-800">Transactions</h1>
          <EditBtn onClick={() => onEdit('Transactions')} />
        </div>
        <div className="flex gap-2">
          {mobileTxns.length > 0 && <ExportButton transactions={mobileTxns} />}
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 flex gap-2 mb-3">
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)} className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-600">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterAccount} onChange={e => setFilterAccount(e.target.value)} className="flex-1 text-xs bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-slate-600">
          <option value="">All Accounts</option>
          {accounts.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {/* Transaction list */}
      <div className="divide-y divide-slate-100">
        {allTxns.map(t => (
          <div key={t.id} className="px-4 py-3 flex justify-between items-start">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-slate-800 truncate">{t.description}</span>
                {t.isMobile && <span className="text-[10px] bg-blue-100 text-blue-600 px-1 rounded">NEW</span>}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">{fmtDate(t.date)} · {t.category}</div>
              <div className="text-[10px] text-slate-300">{t.account}</div>
            </div>
            <div className="flex items-center gap-2">
              <Amt v={Math.abs(t.amount)} d={2} id={`txn-${t.id}`} prefix={t.amount > 0 ? '-' : '+'} className={`text-sm font-medium ${t.amount > 0 ? 'text-red-600' : 'text-emerald-600'}`} />
              {t.isMobile && (
                <button onClick={() => onDelete(t.id)} className="text-slate-300 text-xs">✕</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {allTxns.length === 0 && (
        <div className="p-8 text-center text-slate-400 text-sm">No transactions match filters</div>
      )}

      {/* FAB */}
      <button
        onClick={() => setShowForm(true)}
        className="fixed bottom-24 right-4 w-14 h-14 bg-slate-800 text-white rounded-full shadow-lg text-2xl flex items-center justify-center active:bg-slate-700"
      >
        +
      </button>
    </div>
  );
}
