import * as XLSX from 'xlsx';
import type { MobileTransaction } from '../types';

export function ExportButton({ transactions }: { transactions: MobileTransaction[] }) {
  function handleExport() {
    const rows = transactions.map(t => ({
      Date: t.date,
      Account: t.account,
      Description: t.description,
      Category: t.category,
      'Amount (Debit)': t.amount,
      'Amount (Credit)': '',
      Notes: t.notes,
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Mobile Transactions');
    XLSX.writeFile(wb, `mobile_transactions_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  return (
    <button onClick={handleExport} className="text-xs bg-slate-100 text-slate-600 px-3 py-1.5 rounded-lg">
      Export ({transactions.length})
    </button>
  );
}
