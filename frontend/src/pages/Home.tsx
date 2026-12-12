import { Link } from 'react-router-dom';
import { HeroCanvas } from '../components/HeroCanvas';
import { NotDeployed } from '../components/ui';
import { useLanguage } from '../i18n';
import { ROADMAP } from '../data/collection';

function SectionHead({
  index,
  eyebrow,
  title,
  intro,
}: {
  index: string;
  eyebrow: string;
  title: string;
  intro?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-3 text-3xl sm:text-4xl">{title}</h2>
        </div>
        <p className="shrink-0 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          {index}
        </p>
      </div>
      {intro ? (
        <p className="mt-6 max-w-3xl text-base leading-relaxed text-muted">
          {intro}
        </p>
      ) : null}
    </div>
  );
}

function StatusWord({ status }: { status: string }) {
  const { t } = useLanguage();
  if (status === 'done') {
    return (
      <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold">
        {t('common.status.done')}
      </span>
    );
  }
  if (status === 'locked') {
    return (
      <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
        {t('common.status.locked')}
      </span>
    );
  }
  return (
    <span className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
      {t('common.status.pending')}
    </span>
  );
}

export function HomePage() {
  const { t, dict } = useLanguage();
  const doneCount = ROADMAP.filter((m) => m.status === 'done').length;

  return (
    <div>
      {/* Hero: the user-supplied portal image as the backdrop, with a dark
          gradient overlay for legibility and the particle canvas as a
          subtle overlay above it. No video: the hero video is a Phase 6
          decision and is not claimed anywhere on this site. */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0" aria-hidden="true">
          <img
            src="/hero-entrance.jpg"
            alt=""
            className="h-full w-full object-cover object-center"
          />
        </div>
        <HeroCanvas />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black/90"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-5 pt-16 pb-14 sm:pt-24 sm:pb-20">
          <div className="flex items-center gap-3">
            <img
              src="/aethrion-insignia.svg"
              alt={t('home.hero.crestAlt')}
              className="h-6 w-6"
            />
            <p className="eyebrow">{t('common.tagline')}</p>
            <span className="h-px flex-1 bg-line" aria-hidden="true" />
            <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 01</p>
          </div>

          <div className="mt-14 flex flex-col items-center text-center sm:mt-20">
            <div className="relative">
              <img
                src="/aethrion-insignia.svg"
                alt={t('home.hero.crestAlt')}
                className="float-slow h-28 w-28 sm:h-36 sm:w-36"
              />
              <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                <span className="hero-sheen absolute inset-y-0 w-1/3 bg-white/10" />
              </span>
            </div>
            <h1 className="mt-8 font-display text-6xl font-black tracking-[0.12em] sm:text-8xl">
              <span className="text-chrome">AETHRION</span>
            </h1>
            <p className="mt-5 font-display text-sm font-extrabold uppercase tracking-[0.32em] text-gold sm:text-base">
              {t('common.tagline')}
            </p>
            <p className="mt-5 text-xl font-semibold text-platinum-bright sm:text-2xl">
              {t('home.hero.subtitle')}
            </p>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-platinum">
              {t('home.hero.description')}
            </p>
            <p className="mt-6 font-display text-base font-extrabold uppercase tracking-[0.28em] text-platinum-bright sm:text-lg">
              {t('home.hero.closing')}
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                to="/mint"
                className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright transition hover:border-gold"
              >
                {t('common.nav.mint')}
              </Link>
              <a
                href="https://aethrion-christmas-game.pages.dev/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright transition hover:bg-gold/20"
              >
                🎄 Christmas Gift Rush — Play Free
              </a>
            </div>
          </div>

          {/* Hero stat index — hairline-ruled, museum style */}
          <div className="mt-16 grid grid-cols-1 divide-y divide-line border-t border-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { id: 'identities', label: t('home.hero.stats.identities.label'), value: '50,000', sub: t('home.hero.stats.identities.sub') },
              { id: 'supply', label: t('home.hero.stats.supply.label'), value: '1,000,000,000', sub: t('home.hero.stats.supply.sub') },
              { id: 'freeMints', label: t('home.hero.stats.freeMints.label'), value: '333', sub: t('home.hero.stats.freeMints.sub') },
              { id: 'milestones', label: t('home.hero.stats.milestones.label'), value: t('home.hero.stats.milestones.value', { done: doneCount, total: ROADMAP.length }), sub: t('home.hero.stats.milestones.sub') },
            ].map((s) => (
              <div key={s.id} className="px-5 py-8 first:pl-0 sm:px-8">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                  {s.label}
                </p>
                <p className="mt-3 font-display text-3xl font-black text-platinum-bright sm:text-4xl">
                  {s.value}
                </p>
                <p className="mt-2 text-sm text-muted">{s.sub}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-center text-sm text-muted">
            {t('home.hero.launchStatus')}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Christmas special game */}
        <section className="mt-16 border border-gold/50 bg-gold/5 px-6 py-10 text-center sm:mt-20 sm:px-10">
          <p className="eyebrow">🎄 Christmas Special · BNB Smart Chain</p>
          <h2 className="mt-3 text-3xl sm:text-4xl">AETHRION Christmas Gift Rush</h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted">
            Play free for 60 seconds. Catch gifts, dodge coal, build your combo and share your score.
            Points exchange is for Presale Pass holders only, funded only from real presale BNB proceeds
            after actual sales. No sales means no pool and no payout. Rate and cap are set by the owner.
            No amount is guaranteed.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a
              href="https://aethrion-christmas-game.pages.dev/"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright transition hover:bg-gold/20"
            >
              Play Christmas Game
            </a>
            <a
              href="https://aethrion-christmas.pages.dev/"
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright transition hover:border-gold"
            >
              Christmas Genesis Pass
            </a>
          </div>
        </section>

        {/* Six principles — hairline-ruled numbered rows */}
        <section className="mt-16 sm:mt-20">
          <SectionHead
            index="01"
            eyebrow={t('common.tagline')}
            title={t('home.principles.title')}
            intro={t('home.principles.intro')}
          />
          <ol className="mt-8">
            {dict.common.principles.map((p, i) => (
              <li
                key={p}
                className="grid gap-2 border-b border-line py-6 sm:grid-cols-[5rem_1fr] sm:gap-6"
              >
                <p className="font-display text-2xl font-black text-gold-bright">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <p className="font-display text-xl font-extrabold text-platinum-bright sm:text-2xl">
                  {p}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* On-chain activity */}
        <section className="mt-16 sm:mt-20">
          <SectionHead
            index="02"
            eyebrow={t('home.activity.eyebrow')}
            title={t('home.activity.title')}
            intro={t('home.activity.intro')}
          />
          <div className="mt-8 border-y border-line py-10">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.28em] text-gold">
              {t('home.activity.emptyTitle')}
            </p>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-platinum">
              {t('home.activity.emptyBody')}
            </p>
            <p className="mt-4 text-base text-muted">
              <Link
                to="/transparency"
                className="font-semibold text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
              >
                {t('home.activity.openFeed')}
              </Link>
            </p>
          </div>
        </section>

        {/* Collection overview — the single Genesis collection */}
        <section className="mt-16 sm:mt-20">
          <SectionHead
            index="03"
            eyebrow={t('home.collection.eyebrow')}
            title={t('home.collection.title')}
            intro={t('home.collection.intro')}
          />
          <div className="mt-8 grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { id: 'totalSupply', label: t('home.collection.stats.totalSupply.label'), value: '50,000', sub: t('home.collection.stats.totalSupply.sub') },
              { id: 'freeAllocation', label: t('home.collection.stats.freeAllocation.label'), value: '333', sub: t('home.collection.stats.freeAllocation.sub') },
              { id: 'paidAllocation', label: t('home.collection.stats.paidAllocation.label'), value: '49,667', sub: t('home.collection.stats.paidAllocation.sub') },
              { id: 'walletCap', label: t('home.collection.stats.walletCap.label'), value: '25', sub: t('home.collection.stats.walletCap.sub') },
            ].map((s) => (
              <div key={s.id} className="px-5 py-8 first:pl-0 sm:px-8">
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

          <div className="mt-10">
            <NotDeployed title={t('common.deployedTitle')}>
              <p>{t('home.collection.notDeployedBody')}</p>
            </NotDeployed>
          </div>
        </section>

        {/* Token — the single Genesis token, 1B fixed */}
        <section className="mt-16 sm:mt-20">
          <SectionHead
            index="04"
            eyebrow={t('home.token.eyebrow')}
            title={t('home.token.title')}
            intro={t('home.token.intro')}
          />
          <div className="mt-8 grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {[
              { id: 'totalSupply', label: t('home.token.stats.totalSupply.label'), value: '1,000,000,000', sub: t('home.token.stats.totalSupply.sub') },
              { id: 'presaleReserve', label: t('home.token.stats.presaleReserve.label'), value: '50,000,000', sub: t('home.token.stats.presaleReserve.sub') },
              { id: 'maxAllocation', label: t('home.token.stats.maxAllocation.label'), value: '16,650,000', sub: t('home.token.stats.maxAllocation.sub') },
              { id: 'referral', label: t('home.token.stats.referral.label'), value: '10%', sub: t('home.token.stats.referral.sub') },
            ].map((s) => (
              <div key={s.id} className="px-5 py-8 first:pl-0 sm:px-8">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                  {s.label}
                </p>
                <p className="mt-3 font-display text-3xl font-black text-platinum-bright sm:text-4xl">
                  {s.value}
                </p>
                <p className="mt-2 text-sm text-muted">{s.sub}</p>
              </div>
            ))}
          </div>
          <p className="mt-4">
            <Link
              to="/tokenomics"
              className="font-semibold text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
            >
              {t('home.token.readTokenomics')}
            </Link>
          </p>
        </section>

        {/* Launch status */}
        <section className="mt-16 sm:mt-20">
          <SectionHead
            index="05"
            eyebrow={t('home.launch.eyebrow')}
            title={t('home.launch.title')}
            intro={t('home.launch.intro', { done: doneCount, total: ROADMAP.length })}
          />
          <ol className="mt-8">
            {ROADMAP.slice(0, 6).map((m) => (
              <li
                key={m.phase}
                className="grid gap-2 border-b border-line py-6 sm:grid-cols-[5rem_1fr_8rem] sm:gap-6"
              >
                <p className="font-display text-2xl font-black text-gold-bright">
                  {m.phase.replace('Phase ', '')}
                </p>
                <div>
                  <h3 className="font-display text-xl font-extrabold text-platinum-bright">
                    {m.phase} — {dict.common.roadmap[m.phase].title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted">
                    {dict.common.roadmap[m.phase].detail}
                  </p>
                </div>
                <p className="sm:pt-2 sm:text-right">
                  <StatusWord status={m.status} />
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-8">
            <Link
              to="/roadmap"
              className="font-semibold text-gold-bright underline decoration-gold-bright/40 underline-offset-4 hover:text-platinum-bright"
            >
              {t('home.launch.fullRoadmap')}
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
