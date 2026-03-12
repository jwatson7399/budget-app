import { useState, useCallback } from 'react';
import type { EditNote } from '../types';
import { isSyncEnabled, pullNotes } from '../sheetsSync';
import { replaceEditNotes } from '../store';

export function EditsView({ notes, onDelete, onClear, onSynced }: {
  notes: EditNote[];
  onDelete: (id: string) => void;
  onClear: (route: 'cowork' | 'code') => void;
  onSynced?: (notes: EditNote[]) => void;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const syncEnabled = isSyncEnabled();

  const coworkNotes = notes.filter(n => n.route === 'cowork');
  const codeNotes = notes.filter(n => n.route === 'code');

  const formatNotes = (items: EditNote[]) =>
    items.map(n => `- [${n.cardLabel}] ${n.text}`).join('\n');

  const copyAll = async (route: 'cowork' | 'code') => {
    const items = route === 'cowork' ? coworkNotes : codeNotes;
    await navigator.clipboard.writeText(formatNotes(items));
    setCopied(route);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleSync = useCallback(async () => {
    setSyncing(true);
    setSyncMsg(null);
    const remote = await pullNotes();
    if (remote) {
      replaceEditNotes(remote);
      onSynced?.(remote);
      setSyncMsg(`Synced ${remote.length} note${remote.length !== 1 ? 's' : ''}`);
    } else {
      setSyncMsg('Sync failed');
    }
    setSyncing(false);
    setTimeout(() => setSyncMsg(null), 2000);
  }, [onSynced]);

  const fmtTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' +
      d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  };

  const renderSection = (title: string, route: 'cowork' | 'code', items: EditNote[]) => (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs text-slate-400 font-medium uppercase tracking-wide">{title}</div>
        {items.length > 0 && (
          <div className="flex gap-2">
            <button onClick={() => copyAll(route)} className="text-xs text-blue-600 font-medium">
              {copied === route ? 'Copied!' : 'Copy All'}
            </button>
            <button onClick={() => onClear(route)} className="text-xs text-red-500 font-medium">Clear</button>
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <div className="bg-white rounded-xl p-4 shadow-sm text-center text-sm text-slate-400">No notes yet</div>
      ) : (
        <div className="space-y-2">
          {items.map(n => (
            <div key={n.id} className="bg-white rounded-xl p-3 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-medium">{n.cardLabel}</span>
                    <span className="text-[10px] text-slate-300">{n.tab}</span>
                  </div>
                  <div className="text-sm text-slate-700 mt-1">{n.text}</div>
                  <div className="text-[10px] text-slate-300 mt-1">{fmtTime(n.createdAt)}</div>
                </div>
                <button onClick={() => onDelete(n.id)} className="text-slate-300 text-xs ml-2 mt-1">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-lg mx-auto p-4 pt-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-slate-800">Edit Notes</h1>
        {syncEnabled ? (
          <div className="flex items-center gap-2">
            {syncMsg && <span className="text-[10px] text-slate-400">{syncMsg}</span>}
            <button
              onClick={handleSync}
              disabled={syncing}
              className="text-xs text-blue-600 font-medium flex items-center gap-1 disabled:opacity-50"
            >
              <svg className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {syncing ? 'Syncing...' : 'Sync'}
            </button>
          </div>
        ) : (
          <span className="text-[10px] text-slate-300">Local only</span>
        )}
      </div>
      {renderSection('Cowork Notes', 'cowork', coworkNotes)}
      {renderSection('Code Notes', 'code', codeNotes)}
    </div>
  );
}
