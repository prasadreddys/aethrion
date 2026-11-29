// Transaction status block, shared by Mint and Presale. Shows exactly
// one state at a time: waiting on the wallet, sent and confirming,
// confirmed with a BscScan link, or failed with the chain's own error
// text. Nothing is shown as confirmed until the chain confirms it.
import { BSC_TESTNET_EXPLORER } from '../config/wagmi';
import { useLanguage } from '../i18n';

function shortError(error: Error): string {
  const short = (error as { shortMessage?: string }).shortMessage;
  const message = short ?? error.message;
  return message.length > 240 ? `${message.slice(0, 240)}…` : message;
}

export function TxStatus({
  hash,
  isPending,
  isConfirming,
  isConfirmed,
  error,
}: {
  hash: `0x${string}` | undefined;
  isPending: boolean;
  isConfirming: boolean;
  isConfirmed: boolean;
  error: Error | null;
}) {
  const { t } = useLanguage();

  if (error) {
    return (
      <p className="mt-3 rounded-[4px] border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-300">
        {t('common.tx.failed')} {shortError(error)}
      </p>
    );
  }

  if (isConfirmed && hash) {
    return (
      <p className="mt-3 rounded-[4px] border border-gold-bright/40 bg-gold-bright/10 px-4 py-3 text-sm text-platinum-bright">
        {t('common.tx.confirmed')}{' '}
        <a
          href={`${BSC_TESTNET_EXPLORER}/tx/${hash}`}
          target="_blank"
          rel="noreferrer"
          className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
        >
          {t('common.tx.viewTransaction')}
        </a>
      </p>
    );
  }

  if (hash && isConfirming) {
    return (
      <p className="mt-3 rounded-[4px] border border-line bg-surface px-4 py-3 text-sm text-platinum">
        {t('common.tx.sent')}{' '}
        <a
          href={`${BSC_TESTNET_EXPLORER}/tx/${hash}`}
          target="_blank"
          rel="noreferrer"
          className="text-gold-bright underline decoration-gold-bright/40 underline-offset-4"
        >
          {t('common.tx.viewTransaction')}
        </a>
      </p>
    );
  }

  if (isPending) {
    return (
      <p className="mt-3 rounded-[4px] border border-line bg-surface px-4 py-3 text-sm text-platinum">
        {t('common.tx.waitingWallet')}
      </p>
    );
  }

  return null;
}
