import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from 'wagmi';
import { useLanguage } from '../i18n';
import { useGenesisMintLive } from '../hooks/useLiveChain';

// Campaign post for the Like / Repost / Reply tasks. This is the
// coming-soon post from 28 Nov 2026 — confirm it is the right campaign
// post before sharing this page widely. Change this one constant and
// all three task links follow.
const CAMPAIGN_POST_URL =
  'https://x.com/AethrionHQ/status/2126439455510962303';
const X_PROFILE_URL = 'https://x.com/AethrionHQ';

// Local checklist only: stored in the visitor's own browser, never
// sent anywhere, and NOT verified on-chain or by the project.
const CHECKLIST_KEY = 'aethrion-free-mint-tasks';

type TaskId = 'follow' | 'like' | 'repost' | 'reply';

function loadChecklist(): Record<TaskId, boolean> {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return { follow: false, like: false, repost: false, reply: false };
    const parsed = JSON.parse(raw) as Partial<Record<TaskId, boolean>>;
    return {
      follow: parsed.follow === true,
      like: parsed.like === true,
      repost: parsed.repost === true,
      reply: parsed.reply === true,
    };
  } catch {
    return { follow: false, like: false, repost: false, reply: false };
  }
}

export function FreeMintTasksPage() {
  const { t } = useLanguage();
  const { address, isConnected } = useAccount();
  const mintLive = useGenesisMintLive();
  const [done, setDone] = useState<Record<TaskId, boolean>>(loadChecklist);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(done));
    } catch {
      // Private mode or full storage: the checklist just stays in memory.
    }
  }, [done]);

  const toggle = (id: TaskId) => setDone((prev) => ({ ...prev, [id]: !prev[id] }));

  const tasks: { id: TaskId; url: string }[] = [
    { id: 'follow', url: X_PROFILE_URL },
    { id: 'like', url: CAMPAIGN_POST_URL },
    { id: 'repost', url: CAMPAIGN_POST_URL },
    { id: 'reply', url: CAMPAIGN_POST_URL },
  ];

  const freeClaimedCount = mintLive.freeClaimed.data;
  const hasFreeClaim = freeClaimedCount !== undefined && freeClaimedCount > 0n;
  const remainingGenesis = mintLive.remainingGenesis.data;
  const soldOut = remainingGenesis !== undefined && remainingGenesis === 0n;
  const eligibilityError = mintLive.freeClaimed.isError || mintLive.remainingGenesis.isError;
  const eligibilityLoading =
    mintLive.freeClaimed.isLoading || mintLive.remainingGenesis.isLoading;

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('common.brandAlt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('freeMintTasks.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 23</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('freeMintTasks.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('freeMintTasks.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('freeMintTasks.hero.intro')}
        </p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">
          {t('freeMintTasks.hero.postNote')}{' '}
          <a
            className="font-bold text-gold hover:text-white"
            href={CAMPAIGN_POST_URL}
            target="_blank"
            rel="noreferrer"
          >
            {t('freeMintTasks.tasks.campaignPostLabel')}
          </a>
        </p>
      </div>

      <div className="mx-auto max-w-7xl space-y-8 px-5 pb-24">
        {/* The four tasks */}
        <section className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('freeMintTasks.tasks.title')}</h2>
          <ul className="mt-6 space-y-4">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex flex-col gap-3 rounded-[4px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-base font-bold text-platinum-bright">
                    {t(`freeMintTasks.tasks.${task.id}.title`)}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {t(`freeMintTasks.tasks.${task.id}.body`)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <a
                    className="rounded-full border border-gold bg-gold/10 px-4 py-2 text-sm font-bold text-gold transition hover:bg-gold hover:text-ink"
                    href={task.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t(`freeMintTasks.tasks.${task.id}.button`)}
                  </a>
                  <button
                    type="button"
                    onClick={() => toggle(task.id)}
                    aria-pressed={done[task.id]}
                    className={`rounded-full border px-4 py-2 text-sm font-bold transition ${
                      done[task.id]
                        ? 'border-gold bg-gold text-ink'
                        : 'border-line bg-ink text-platinum hover:text-white'
                    }`}
                  >
                    {done[task.id]
                      ? `✓ ${t('freeMintTasks.tasks.done')}`
                      : t('freeMintTasks.tasks.markDone')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Eligibility + claim CTA */}
        <section className="rounded-[4px] border border-line bg-panel p-6 sm:p-8">
          <h2 className="text-2xl sm:text-3xl">{t('freeMintTasks.eligibility.title')}</h2>
          {!isConnected ? (
            <p className="mt-4 text-muted">{t('freeMintTasks.eligibility.connect')}</p>
          ) : eligibilityLoading ? (
            <p className="mt-4 text-muted">{t('freeMintTasks.eligibility.loading')}</p>
          ) : eligibilityError ? (
            <p className="mt-4 text-muted">{t('freeMintTasks.eligibility.error')}</p>
          ) : (
            <div className="mt-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">{t('freeMintTasks.eligibility.remainingLabel')}</dt>
                  <dd className="font-mono font-bold text-platinum-bright">
                    {remainingGenesis === undefined ? '—' : remainingGenesis.toString()}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-line pb-2">
                  <dt className="text-muted">{t('freeMintTasks.eligibility.totalLabel')}</dt>
                  <dd className="font-mono font-bold text-platinum-bright">333</dd>
                </div>
              </dl>
              <p className="mt-4 text-muted">
                {soldOut
                  ? t('freeMintTasks.eligibility.soldOut')
                  : hasFreeClaim
                    ? t('freeMintTasks.eligibility.alreadyClaimed')
                    : t('freeMintTasks.eligibility.available')}
              </p>
              {!soldOut && !hasFreeClaim ? (
                <div className="mt-6">
                  <Link
                    to="/mint"
                    className="inline-block rounded-full bg-gold px-6 py-3 text-sm font-bold text-ink transition hover:bg-gold-bright"
                  >
                    {t('freeMintTasks.eligibility.claimButton')}
                  </Link>
                  <p className="mt-3 text-sm text-muted">
                    {t('freeMintTasks.eligibility.claimNote')}
                  </p>
                </div>
              ) : null}
              {address ? (
                <p className="mt-4 break-all font-mono text-xs text-muted">{address}</p>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
