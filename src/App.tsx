import { useState, useEffect, useCallback } from 'react';
import type { WorkbookData, MobileTransaction, EditNote } from './types';
import { loadWorkbookData, saveWorkbookData, loadMobileTransactions, saveMobileTransaction, deleteMobileTransaction, loadEditNotes, saveEditNote, deleteEditNote, clearEditNotes } from './store';
import { BottomNav } from './components/BottomNav';
import { LoadWorkbook } from './components/LoadWorkbook';
import { Dashboard } from './components/Dashboard';
import { TransactionsList } from './components/TransactionsList';
import { DebtView } from './components/DebtView';
import { PlanView } from './components/PlanView';
import { EditsView } from './components/EditsView';
import { EditNoteModal } from './components/EditNoteModal';
import { BalanceVisibilityProvider } from './context/BalanceVisibility';
import { HideBalancesToggle } from './components/HideBalancesToggle';

export type Tab = 'dashboard' | 'transactions' | 'plan' | 'debt' | 'edits';

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [data, setData] = useState<WorkbookData | null>(null);
  const [mobileTxns, setMobileTxns] = useState<MobileTransaction[]>([]);
  const [editNotes, setEditNotes] = useState<EditNote[]>([]);
  const [editContext, setEditContext] = useState<{ cardLabel: string; tab: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setData(loadWorkbookData());
    setMobileTxns(loadMobileTransactions());
    setEditNotes(loadEditNotes());
    setLoading(false);
  }, []);

  const handleWorkbookLoaded = useCallback((wb: WorkbookData) => {
    setData(wb);
    saveWorkbookData(wb);
  }, []);

  const handleAddTransaction = useCallback((txn: MobileTransaction) => {
    saveMobileTransaction(txn);
    setMobileTxns(loadMobileTransactions());
  }, []);

  const handleDeleteTransaction = useCallback((id: string) => {
    deleteMobileTransaction(id);
    setMobileTxns(loadMobileTransactions());
  }, []);

  const handleReload = useCallback(() => {
    setData(null);
  }, []);

  const handleEdit = useCallback((cardLabel: string, fromTab: string) => {
    setEditContext({ cardLabel, tab: fromTab });
  }, []);

  const handleSaveNote = useCallback((note: EditNote) => {
    saveEditNote(note);
    setEditNotes(loadEditNotes());
    setEditContext(null);
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    deleteEditNote(id);
    setEditNotes(loadEditNotes());
  }, []);

  const handleClearNotes = useCallback((route: 'cowork' | 'code') => {
    clearEditNotes(route);
    setEditNotes(loadEditNotes());
  }, []);

  if (loading) return <div className="p-4 pt-12 text-center text-slate-400">Loading...</div>;
  if (!data) return <LoadWorkbook onLoaded={handleWorkbookLoaded} />;

  return (
    <BalanceVisibilityProvider>
    <div className="min-h-screen pb-20 bg-slate-50">
      <HideBalancesToggle />
      {tab === 'dashboard' && (
        <Dashboard data={data} mobileTxns={mobileTxns} onReload={handleReload} onEdit={l => handleEdit(l, 'dashboard')} onAddTransaction={handleAddTransaction} />
      )}
      {tab === 'transactions' && (
        <TransactionsList
          data={data}
          mobileTxns={mobileTxns}
          onAdd={handleAddTransaction}
          onDelete={handleDeleteTransaction}
          onEdit={l => handleEdit(l, 'transactions')}
        />
      )}
      {tab === 'plan' && <PlanView data={data} onEdit={l => handleEdit(l, 'plan')} />}
      {tab === 'debt' && <DebtView data={data} onEdit={l => handleEdit(l, 'debt')} />}
      {tab === 'edits' && <EditsView notes={editNotes} onDelete={handleDeleteNote} onClear={handleClearNotes} onSynced={setEditNotes} />}
      <BottomNav active={tab} onNavigate={setTab} />
      {editContext && (
        <EditNoteModal
          cardLabel={editContext.cardLabel}
          tab={editContext.tab}
          onSave={handleSaveNote}
          onClose={() => setEditContext(null)}
        />
      )}
    </div>
    </BalanceVisibilityProvider>
  );
}
