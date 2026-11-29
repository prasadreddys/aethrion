import type { ReactNode } from 'react';
import { useLanguage } from '../i18n';

export function RarityBadge({ rarity }: { rarity: string }) {
  const { dict } = useLanguage();
  const label =
    (dict.common.rarity as Record<string, string>)[rarity] ?? rarity;
  const colors: Record<string, string> = {
    Common: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    Rare: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    Epic: 'bg-gold-500/15 text-gold-300 border-gold-500/30',
    Legendary: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Mythic: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
    Genesis: 'bg-white/10 text-white border-white/30',
  };
  const cls = colors[rarity] ?? colors.Common;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: ReactNode;
  intro?: string;
}) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 pb-8 sm:pt-16">
      <div className="flex items-center gap-3">
        <img
          src="/aethrion-insignia.svg"
          alt="AETHRION Shield Crest"
          className="h-6 w-6"
        />
        <p className="eyebrow">{eyebrow}</p>
      </div>
      <h1 className="mt-3 text-4xl sm:text-5xl">{title}</h1>
      {intro ? (
        <p className="mt-4 max-w-3xl text-lg text-muted">{intro}</p>
      ) : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="card-gradient-border p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-3xl font-black text-platinum-bright">
        {value}
      </p>
      {sub ? <p className="mt-1 text-sm text-muted">{sub}</p> : null}
    </div>
  );
}

export function NotDeployed({
  title,
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className="rounded-[14px] border border-gold/40 bg-gold/10 px-5 py-4">
      <p className="font-display text-sm font-extrabold uppercase tracking-[0.18em] text-gold">
        {title ?? t('common.notDeployed.title')}
      </p>
      <div className="mt-2 text-sm text-platinum">
        {children ?? <p>{t('common.notDeployed.body')}</p>}
      </div>
    </div>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  intro,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div className="mb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-2 text-3xl sm:text-4xl">{title}</h2>
      {intro ? <p className="mt-3 max-w-3xl text-muted">{intro}</p> : null}
    </div>
  );
}

export function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
    >
      {children}
    </a>
  );
}

// The six principles now live in the i18n dictionary
// (dict.common.principles) so they render in both languages.

export function PrinciplesStrip() {
  const { dict, t } = useLanguage();
  const principles = dict.common.principles;
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {principles.map((p, i) => (
          <div key={p} className="card-gradient-border p-5">
            <p className="font-mono text-xs font-bold text-gold">
              {String(i + 1).padStart(2, '0')}
            </p>
            <p className="mt-2 font-display text-lg font-extrabold">{p}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">
        {t('common.principlesNote')}
      </p>
    </div>
  );
}
