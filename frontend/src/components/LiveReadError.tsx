import { useLanguage } from '../i18n';

// One plain line with a Retry button, shown on Transparency, Mint and
// Presale when the page's live chain reads have errored on every RPC
// endpoint. The pages keep "—" only while a read is genuinely loading;
// once a read errors, this line says so instead of leaving the
// numbers blank.
export function LiveReadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLanguage();
  return (
    <div
      role="alert"
      className="mt-6 flex flex-wrap items-center gap-4 rounded-[4px] border border-line bg-panel px-5 py-4"
    >
      <p className="min-w-0 flex-1 text-sm leading-relaxed text-platinum">
        {t('common.liveError.message')}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-full border border-gold/60 bg-gold/10 px-4 py-1.5 text-xs font-bold text-platinum-bright transition hover:bg-gold/20"
      >
        {t('common.liveError.retry')}
      </button>
    </div>
  );
}
