import { useState } from 'react';
import type { MobileTransaction } from '../types';
import { toISODate } from '../format';

export function AddTransactionForm({ categories, accounts, onSave, onCancel }: {
  categories: string[];
  accounts: string[];
  onSave: (txn: MobileTransaction) => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(toISODate(new Date()));
  const [account, setAccount] = useState(accounts[0] || '');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0] || '');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!description || isNaN(amt) || amt === 0) return;

    onSave({
      id: crypto.randomUUID(),
      date,
      account,
      description,
      category,
      amount: Math.abs(amt),
      notes,
      createdAt: new Date().toISOString(),
    });
  }

  return (
    <div className="max-w-lg mx-auto p-4 pt-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-slate-800">Add Transaction</h1>
        <button onClick={onCancel} className="text-slate-400 text-sm">Cancel</button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs text-slate-500 mb-1">Date</label>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Account</label>
          <select value={account} onChange={e => setAccount(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm">
            {accounts.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Description</label>
          <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Uber Eats" className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Category</label>
          <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm">
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Amount</label>
          <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-500 mb-1">Notes (optional)</label>
          <input type="text" value={notes} onChange={e => setNotes(e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="w-full bg-slate-800 text-white rounded-xl py-3 font-medium active:bg-slate-700">
          Save Transaction
        </button>
      </form>
    </div>
  );
}
