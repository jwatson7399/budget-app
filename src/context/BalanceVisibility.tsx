import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

interface VisibilityState {
  globalHidden: boolean;
  /** Per-key overrides: true = force-shown even when global is hidden, false = force-hidden even when global is shown */
  overrides: Record<string, boolean>;
}

interface VisibilityCtx extends VisibilityState {
  toggleGlobal: () => void;
  toggleOne: (key: string) => void;
  isHidden: (key?: string) => boolean;
}

const STORAGE_KEY = 'budget-hide-balances';

function load(): VisibilityState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { globalHidden: false, overrides: {} };
}

const Ctx = createContext<VisibilityCtx>({
  globalHidden: false,
  overrides: {},
  toggleGlobal: () => {},
  toggleOne: () => {},
  isHidden: () => false,
});

export function BalanceVisibilityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<VisibilityState>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const toggleGlobal = useCallback(() => {
    setState(s => ({ globalHidden: !s.globalHidden, overrides: {} }));
  }, []);

  const toggleOne = useCallback((key: string) => {
    setState(s => {
      const current = s.overrides[key] ?? !s.globalHidden; // current effective visibility (true=visible)
      const next = { ...s.overrides, [key]: !current };
      return { ...s, overrides: next };
    });
  }, []);

  const isHidden = useCallback((key?: string) => {
    if (key && key in state.overrides) return !state.overrides[key];
    return state.globalHidden;
  }, [state]);

  return <Ctx.Provider value={{ ...state, toggleGlobal, toggleOne, isHidden }}>{children}</Ctx.Provider>;
}

export function useBalanceVisibility() {
  return useContext(Ctx);
}
