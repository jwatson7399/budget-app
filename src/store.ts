import type { WorkbookData, MobileTransaction, EditNote } from './types';
import { pushNote, deleteNoteRemote, clearNotesRemote } from './sheetsSync';

const WORKBOOK_KEY = 'budget_workbook_data';
const MOBILE_TXN_KEY = 'budget_mobile_txns';

const EMPTY_PLAN: WorkbookData['monthlyPlan'] = {
  income: { label: 'Income', items: [], total: 0 },
  fixedObligations: { label: 'Fixed Obligations', items: [], total: 0 },
  bnpl: { label: 'BNPL', items: [], total: 0 },
  ccMinimums: { label: 'CC Minimums', items: [], total: 0 },
  extraDebtPaydown: { label: 'Extra Debt Paydown', items: [], total: 0 },
  variableSpending: { label: 'Variable Spending', items: [], total: 0 },
  totalOutflows: 0,
  netSurplus: 0,
};

export function loadWorkbookData(): WorkbookData | null {
  try {
    const raw = localStorage.getItem(WORKBOOK_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as WorkbookData;
    // Migrate cached data missing monthlyPlan
    if (!data.monthlyPlan) {
      data.monthlyPlan = EMPTY_PLAN;
    }
    return data;
  } catch {
    return null;
  }
}

export function saveWorkbookData(data: WorkbookData): void {
  localStorage.setItem(WORKBOOK_KEY, JSON.stringify(data));
}

export function clearWorkbookData(): void {
  localStorage.removeItem(WORKBOOK_KEY);
}

export function loadMobileTransactions(): MobileTransaction[] {
  try {
    const raw = localStorage.getItem(MOBILE_TXN_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveMobileTransaction(txn: MobileTransaction): void {
  const all = loadMobileTransactions();
  all.push(txn);
  localStorage.setItem(MOBILE_TXN_KEY, JSON.stringify(all));
}

export function deleteMobileTransaction(id: string): void {
  const all = loadMobileTransactions().filter(t => t.id !== id);
  localStorage.setItem(MOBILE_TXN_KEY, JSON.stringify(all));
}

export function clearMobileTransactions(): void {
  localStorage.removeItem(MOBILE_TXN_KEY);
}

const EDIT_NOTES_KEY = 'budget_edit_notes';

export function loadEditNotes(): EditNote[] {
  try {
    const raw = localStorage.getItem(EDIT_NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveEditNote(note: EditNote): void {
  const all = loadEditNotes();
  all.push(note);
  localStorage.setItem(EDIT_NOTES_KEY, JSON.stringify(all));
  pushNote(note).catch(() => {});
}

export function deleteEditNote(id: string): void {
  const all = loadEditNotes().filter(n => n.id !== id);
  localStorage.setItem(EDIT_NOTES_KEY, JSON.stringify(all));
  deleteNoteRemote(id).catch(() => {});
}

export function clearEditNotes(route?: 'cowork' | 'code'): void {
  if (!route) {
    localStorage.removeItem(EDIT_NOTES_KEY);
  } else {
    const all = loadEditNotes().filter(n => n.route !== route);
    localStorage.setItem(EDIT_NOTES_KEY, JSON.stringify(all));
  }
  clearNotesRemote(route).catch(() => {});
}

/** Replace local notes with remote notes from Google Sheet */
export function replaceEditNotes(notes: EditNote[]): void {
  localStorage.setItem(EDIT_NOTES_KEY, JSON.stringify(notes));
}
