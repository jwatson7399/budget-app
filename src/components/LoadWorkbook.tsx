import { useState, useRef } from 'react';
import type { WorkbookData } from '../types';
import { parseWorkbook } from '../parse';

export function LoadWorkbook({ onLoaded }: { onLoaded: (data: WorkbookData) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const data = parseWorkbook(buffer);
      onLoaded(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to parse workbook');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-slate-800">BudgetTool</h1>
        <p className="text-slate-500 mt-2">Load your Excel budget workbook to get started</p>
      </div>

      <button
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        className="w-full max-w-sm bg-slate-800 text-white rounded-xl py-4 px-6 text-lg font-medium active:bg-slate-700 disabled:opacity-50"
      >
        {loading ? 'Parsing...' : 'Load Workbook'}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />

      {error && (
        <div className="mt-4 text-red-500 text-sm text-center max-w-sm">{error}</div>
      )}

      <p className="mt-6 text-xs text-slate-400 text-center max-w-sm">
        Your file is processed entirely on this device. Nothing is uploaded to any server.
      </p>
    </div>
  );
}
