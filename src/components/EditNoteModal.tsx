import { useState } from 'react';
import type { EditNote } from '../types';

export function EditBtn({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="p-1 text-slate-300 hover:text-slate-500 active:text-slate-600">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    </button>
  );
}

export function EditNoteModal({ cardLabel, tab, onSave, onClose }: {
  cardLabel: string;
  tab: string;
  onSave: (note: EditNote) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [route, setRoute] = useState<'cowork' | 'code'>('cowork');

  const handleSave = () => {
    if (!text.trim()) return;
    onSave({
      id: crypto.randomUUID(),
      route,
      cardLabel,
      tab,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 pb-8" onClick={e => e.stopPropagation()}>
        <div className="text-xs text-slate-400 uppercase tracking-wide mb-1">Edit Note</div>
        <div className="text-sm font-medium text-slate-700 mb-3">{cardLabel}</div>

        <textarea
          autoFocus
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Describe the change you want..."
          className="w-full h-28 border border-slate-200 rounded-lg p-3 text-sm text-slate-700 resize-none focus:outline-none focus:ring-2 focus:ring-slate-300"
        />

        <div className="flex gap-2 mt-3 mb-4">
          <button
            onClick={() => setRoute('cowork')}
            className={`flex-1 text-xs py-2 rounded-lg font-medium border ${route === 'cowork' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200'}`}
          >Cowork</button>
          <button
            onClick={() => setRoute('code')}
            className={`flex-1 text-xs py-2 rounded-lg font-medium border ${route === 'code' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200'}`}
          >Code</button>
        </div>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 text-sm py-2.5 rounded-lg border border-slate-200 text-slate-500 font-medium">Cancel</button>
          <button onClick={handleSave} disabled={!text.trim()} className="flex-1 text-sm py-2.5 rounded-lg bg-slate-800 text-white font-medium disabled:opacity-40">Save</button>
        </div>
      </div>
    </div>
  );
}
