import type { ReactNode } from 'react';

// Shared presentation for the Genesis sections: the same Obsidian
// language the v2 pages use (hairline stat rows, gold state bands,
// bordered panels). Nothing here reads the chain; the sections that
// use these components supply live values or "—" themselves.

/** A bigint count as a grouped integer string, or "—" while loading. */
export function genesisValue(value: bigint | undefined): string {
  return value === undefined ? '—' : value.toLocaleString();
}

export function GenesisStatRow({
  items,
}: {
  items: { label: string; value: string; sub: string }[];
}) {
  return (
    <div className="mt-14 grid grid-cols-2 divide-x divide-line lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="px-5 py-8 first:pl-0 sm:px-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
            {s.label}
          </p>
          <p className="mt-3 font-display text-4xl font-black text-platinum-bright sm:text-5xl">
            {s.value}
          </p>
          <p className="mt-2 text-sm text-muted">{s.sub}</p>
        </div>
      ))}
    </div>
  );
}

export function GenesisBand({
  eyebrow,
  body,
  note,
}: {
  eyebrow: string;
  body: string;
  note?: ReactNode;
}) {
  return (
    <div className="mt-10 border-y border-gold/40 py-10">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
        {eyebrow}
      </p>
      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-platinum">{body}</p>
      {note ? (
        <div className="mt-4 max-w-3xl text-base leading-relaxed text-muted">{note}</div>
      ) : null}
    </div>
  );
}

export function GenesisNotDeployedCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[4px] border border-dashed border-line bg-panel p-6 sm:p-8">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
        {title}
      </p>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted">{body}</p>
    </div>
  );
}

export function GenesisSectionHeader({
  title,
  subtitle,
  intro,
}: {
  title: string;
  subtitle: string;
  intro: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{subtitle}</p>
      </div>
      <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">{intro}</p>
    </div>
  );
}

export function GenesisStatusPill({ text }: { text: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-gold/60 bg-gold/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-[0.18em] text-platinum-bright">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-gold" />
      {text}
    </span>
  );
}

export function GenesisDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line/60 py-3 text-sm last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold text-platinum-bright">{value}</span>
    </div>
  );
}
