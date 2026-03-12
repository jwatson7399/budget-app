import { useBalanceVisibility } from '../context/BalanceVisibility';
import { fmtCurrency } from '../format';

/**
 * Rendered dollar amount with hide/show support.
 * Tap to toggle individual visibility. Respects global hide.
 *
 * @param v - dollar value
 * @param d - decimal places (default 0)
 * @param id - unique key for per-amount override (auto-generated from value if omitted)
 * @param prefix - text before the amount (e.g. "+" or "-")
 * @param suffix - text after the amount (e.g. "/day")
 * @param className - passthrough styling
 */
export function Amt({ v, d = 0, id, prefix, suffix, className, raw }: {
  v: number;
  d?: number;
  id?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
  /** If true, render the number as-is (no $ formatting) */
  raw?: boolean;
}) {
  const { isHidden, toggleOne } = useBalanceVisibility();
  const key = id ?? `amt-${v.toFixed(2)}`;
  const hidden = isHidden(key);
  const formatted = raw ? (d > 0 ? v.toFixed(d) : String(Math.round(v))) : fmtCurrency(v, d);

  return (
    <span
      className={`${className ?? ''} cursor-pointer select-none`}
      onClick={(e) => { e.stopPropagation(); toggleOne(key); }}
      title="Tap to toggle"
    >
      {hidden ? (
        <>{prefix}<span className="tracking-wider">•••</span>{suffix}</>
      ) : (
        <>{prefix}{formatted}{suffix}</>
      )}
    </span>
  );
}

/** Plain string version for contexts where JSX isn't suitable (e.g. inside computed strings).
 *  Use sparingly — prefer <Amt> for tap-to-toggle. */
export function useHiddenFormat() {
  const { isHidden } = useBalanceVisibility();
  return (v: number, decimals = 0, key?: string) => {
    if (isHidden(key)) return '•••';
    return fmtCurrency(v, decimals);
  };
}
