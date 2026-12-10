import { createContext, useContext, type ReactNode } from "react";

export const MoneyPrivacy = createContext(false);
import { formatInr, formatInrCompact, type Paise } from "@wealth/domain";

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title ? <h2>{title}</h2> : null}
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="muted">{label}</span>
      {children}
    </label>
  );
}

/** Currency display. Full value is always available via title (hover/long-press) even when compact. */
export function Money({ value, compact }: { value: Paise; compact?: boolean }) {
  const masked = useContext(MoneyPrivacy);
  if (masked) return <span aria-label="Balance hidden">••••</span>;
  return <span title={formatInr(value, { showPaise: true })}>{compact ? formatInrCompact(value) : formatInr(value)}</span>;
}

export function ShareBar({ share }: { share: number }) {
  const pct = Math.max(0, Math.min(1, share)) * 100;
  return (
    <div className="bar" role="img" aria-label={`${pct.toFixed(1)} percent`}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Banner({ children }: { children: ReactNode }) {
  return (
    <div className="banner" role="status">
      {children}
    </div>
  );
}
