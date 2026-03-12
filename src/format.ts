export function fmtCurrency(dollars: number, decimals = 2): string {
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function fmtDate(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function fmtDateFull(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Get the budget period (6th–5th) containing a given date */
export function getBudgetPeriod(date: Date = new Date()): { start: Date; end: Date; label: string; daysRemaining: number } {
  const y = date.getFullYear();
  const m = date.getMonth(); // 0-indexed
  const d = date.getDate();

  let start: Date, end: Date;
  if (d >= 6) {
    start = new Date(y, m, 6);
    end = new Date(y, m + 1, 5);
  } else {
    start = new Date(y, m - 1, 6);
    end = new Date(y, m, 5);
  }

  const label = `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()} – ${end.toLocaleDateString('en-US', { month: 'short' })} ${end.getDate()}`;
  const msRemaining = end.getTime() - date.getTime();
  const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));

  return { start, end, label, daysRemaining };
}

/** Total days in the current budget period */
export function getBudgetPeriodDays(date: Date = new Date()): { daysElapsed: number; totalDays: number } {
  const period = getBudgetPeriod(date);
  const totalMs = period.end.getTime() - period.start.getTime();
  const elapsedMs = date.getTime() - period.start.getTime();
  const totalDays = Math.ceil(totalMs / (1000 * 60 * 60 * 24));
  const daysElapsed = Math.max(0, Math.min(totalDays, Math.ceil(elapsedMs / (1000 * 60 * 60 * 24))));
  return { daysElapsed, totalDays };
}

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
