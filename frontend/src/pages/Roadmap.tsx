import { ROADMAP } from '../data/collection';
import { useLanguage } from '../i18n';

// Status pills in the site palette only: gold, platinum.
// Labels come from the shared status words in dict.common.status.
const STATUS: Record<string, { cls: string; dot: string }> = {
  done: {
    cls: 'border-gold/60 bg-gold/10 text-platinum-bright',
    dot: 'bg-gold',
  },
  pending: {
    cls: 'border-gold-bright/50 bg-gold-bright/10 text-gold-bright',
    dot: 'bg-gold-bright',
  },
  locked: {
    cls: 'border-line bg-surface text-platinum',
    dot: 'bg-platinum',
  },
};

function StatusPill({ status }: { status: string }) {
  const { t } = useLanguage();
  const s = STATUS[status] ?? STATUS.pending;
  const labelKey = STATUS[status] ? status : 'pending';
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-[0.18em] ${s.cls}`}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status === 'locked'
        ? t('roadmap.lockedNeedsApproval')
        : t(`common.status.${labelKey}`)}
    </span>
  );
}

const CHAPTERS = [
  {
    numeral: 'I',
    key: 'genesis' as const,
    phases: ['Phase 1', 'Phase 2'],
  },
  {
    numeral: 'II',
    key: 'foundation' as const,
    phases: ['Phase 3', 'Phase 4'],
  },
  {
    numeral: 'III',
    key: 'genesisBuild' as const,
    phases: ['Phase 5', 'Phase 6', 'Phase 7', 'Phase 8'],
  },
  {
    numeral: 'IV',
    key: 'launch' as const,
    phases: ['Phase 9', 'Phase 10', 'Phase 11'],
  },
  {
    numeral: 'V',
    key: 'civilization' as const,
    phases: ['Phase 12', 'Phase 13'],
  },
];

export function RoadmapPage() {
  const { t, dict } = useLanguage();
  const totalDone = ROADMAP.filter((m) => m.status === 'done').length;
  const totalLocked = ROADMAP.filter((m) => m.status === 'locked').length;
  // Pending is the remainder: no phase currently carries the 'pending'
  // status (Phase 2 artwork completed 28 Nov 2026), so a direct
  // === 'pending' filter would fail the literal-union type check.
  const totalPending = ROADMAP.length - totalDone - totalLocked;

  return (
    <div>
      {/* Museum header — same language as the Marketplace and Mint pages */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('roadmap.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('roadmap.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 07</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('roadmap.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('roadmap.hero.titleAccent')}</span>{' '}
          {t('roadmap.hero.titleAfter')}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('roadmap.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Journey — hairline-ruled index row */}
        <div className="grid grid-cols-2 divide-x divide-line lg:grid-cols-4">
          {[
            {
              label: t('roadmap.stats.originLabel'),
              value: t('roadmap.stats.originValue'),
              sub: t('roadmap.stats.originSub'),
            },
            {
              label: t('roadmap.stats.milestonesLabel'),
              value: t('roadmap.stats.milestonesValue', {
                done: totalDone,
                total: ROADMAP.length,
              }),
              sub: t('roadmap.stats.milestonesSub', {
                pending: totalPending,
                locked: totalLocked,
              }),
            },
            {
              label: t('roadmap.stats.chaptersLabel'),
              value: t('roadmap.stats.chaptersValue'),
              sub: t('roadmap.stats.chaptersSub'),
            },
            {
              label: t('roadmap.stats.destinationLabel'),
              value: t('roadmap.stats.destinationValue'),
              sub: t('roadmap.stats.destinationSub'),
            },
          ].map((s) => (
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

        {/* Journey progress */}
        <div className="mt-2 border-y border-line py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
              {t('roadmap.progress.origin')}
            </p>
            <p className="font-mono text-sm text-platinum-bright">
              {t('roadmap.progress.text', {
                done: totalDone,
                total: ROADMAP.length,
              })}
            </p>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold">
              {t('roadmap.progress.destination')}
            </p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-gradient-to-r from-gold to-gold-bright"
              style={{ width: `${(totalDone / ROADMAP.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Chapter index */}
        <div className="mt-10 flex flex-wrap items-center gap-5 border-b border-line pb-5 sm:gap-8">
          {CHAPTERS.map((c) => {
            const milestones = ROADMAP.filter((m) => c.phases.includes(m.phase));
            const done = milestones.filter((m) => m.status === 'done').length;
            return (
              <p
                key={c.numeral}
                className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-muted sm:text-sm"
              >
                <span className="text-gold-bright">{c.numeral}</span>
                {'  '}
                <span className="text-platinum-bright">
                  {dict.roadmap.chapters[c.key].name}
                </span>
                {'  '}
                <span className="font-mono font-semibold normal-case tracking-normal text-muted">
                  {done}/{milestones.length}
                </span>
              </p>
            );
          })}
        </div>

        {/* The chronicle — four chapters, hairline timeline */}
        <ol className="relative mt-4">
          {CHAPTERS.map((chapter, ci) => {
            const milestones = ROADMAP.filter((m) =>
              chapter.phases.includes(m.phase),
            );
            const done = milestones.filter((m) => m.status === 'done').length;
            return (
              <li
                key={chapter.numeral}
                className={`relative py-12 sm:py-16 ${ci > 0 ? 'border-t border-line' : ''}`}
              >
                <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-12">
                  {/* Chapter plate */}
                  <div>
                    <p className="font-display text-6xl font-black leading-none text-gold-bright sm:text-7xl">
                      {chapter.numeral}
                    </p>
                    <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
                      {t('roadmap.chapterLabel', { numeral: chapter.numeral })}
                    </p>
                    <h2 className="mt-3 text-3xl sm:text-4xl">
                      {dict.roadmap.chapters[chapter.key].name}
                    </h2>
                    <p className="mt-3 max-w-xs text-base leading-relaxed text-muted">
                      {dict.roadmap.chapters[chapter.key].tagline}
                    </p>
                    <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.22em] text-platinum-bright">
                      {t('roadmap.chapterComplete', {
                        done,
                        total: milestones.length,
                      })}
                    </p>
                    <div className="mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-gold to-gold-bright"
                        style={{
                          width: `${(done / milestones.length) * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Milestones — hairline rows */}
                  <ol>
                    {milestones.map((m) => {
                      const phase =
                        (
                          dict.common.roadmap as Record<
                            string,
                            { title: string; detail: string }
                          >
                        )[m.phase] ?? { title: m.title, detail: m.detail };
                      return (
                        <li
                          key={m.phase}
                          className="grid gap-2 border-b border-line py-6 first:pt-0 sm:grid-cols-[7rem_1fr_auto] sm:items-start sm:gap-6"
                        >
                          <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright sm:pt-2">
                            {m.phase}
                          </p>
                          <div>
                            <h3 className="font-display text-xl font-extrabold text-platinum-bright">
                              {phase.title}
                            </h3>
                            <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
                              {phase.detail}
                            </p>
                          </div>
                          <div className="sm:pt-1">
                            <StatusPill status={m.status} />
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </li>
            );
          })}
        </ol>

        <p className="mt-10 border-t border-line pt-6 text-sm leading-relaxed text-muted">
          {t('roadmap.disclaimer')}
        </p>
      </div>
    </div>
  );
}
