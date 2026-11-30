import { useState } from 'react';
import { useLanguage } from '../i18n';
import { CONTRACT_ADDRESSES } from '../config/contracts';

/**
 * AI Agents page (/ai-agents). Binance Agent Wallet cannot connect to
 * a website: no browser provider, no WalletConnect. Support means
 * publishing the exact contract calls so an AI agent can drive the
 * wallet from its own environment with Developer Mode on and the baw
 * CLI. Contract addresses come from the live config, never from the
 * dictionary. The baw flow is documented by Binance for BNB mainnet
 * and has NOT been verified against these contracts; these contracts
 * are on BSC Testnet, chain 97, and the page says so.
 */
function CopyButton({ text, label }: { text: string; label: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable; the text stays visible and selectable.
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-[4px] border border-line bg-panel px-3 py-1 font-mono text-xs font-semibold text-platinum-bright hover:border-gold/60"
    >
      {copied ? t('aiAgents.prompt.copied') : label}
    </button>
  );
}

export function AIAgentsPage() {
  const { t, dict } = useLanguage();
  const contracts = [
    { name: 'AethrionGenesisNFT', address: CONTRACT_ADDRESSES.AethrionGenesisNFT },
    { name: 'GenesisPresale', address: CONTRACT_ADDRESSES.GenesisPresale },
    { name: 'PublicSale', address: CONTRACT_ADDRESSES.PublicSale },
  ];

  return (
    <div>
      {/* Museum header */}
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-10 sm:pt-24 sm:pb-14">
        <div className="flex items-center gap-3">
          <img
            src="/aethrion-insignia.svg"
            alt={t('aiAgents.hero.alt')}
            className="h-6 w-6"
          />
          <p className="eyebrow">{t('aiAgents.hero.eyebrow')}</p>
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
          <p className="font-mono text-xs tracking-[0.2em] text-muted">N° 19</p>
        </div>
        <h1 className="mt-8 max-w-4xl text-5xl sm:text-6xl lg:text-7xl">
          {t('aiAgents.hero.titleBefore')}{' '}
          <span className="text-gradient">{t('aiAgents.hero.titleAfter')}</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
          {t('aiAgents.hero.intro')}
        </p>
      </div>

      <div className="mx-auto max-w-7xl px-5 pb-24">
        {/* Your Agent ID */}
        <div className="rounded-[4px] border border-gold/40 bg-panel p-5">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
            {t('aiAgents.agentId.title')}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <p className="font-mono text-xl font-bold text-platinum-bright">
              {t('aiAgents.agentId.id')}
            </p>
            <CopyButton
              text={t('aiAgents.agentId.id')}
              label={t('aiAgents.prompt.copy')}
            />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {t('aiAgents.agentId.note')}
          </p>
        </div>

        {/* Setup */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('aiAgents.setup.title')}</h2>
          </div>
          <p className="mt-4 text-sm text-muted">{t('aiAgents.setup.intro')}</p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {dict.aiAgents.setup.steps.map((step, i) => (
              <li
                key={step.title}
                className="rounded-[4px] border border-line bg-panel p-5"
              >
                <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-gold-bright">
                  {i + 1}
                </p>
                <p className="mt-2 font-display font-extrabold">{step.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* Live contracts */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('aiAgents.contracts.title')}</h2>
          </div>
          <p className="mt-4 text-sm text-muted">{t('aiAgents.contracts.intro')}</p>
          <div className="mt-6 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">
                    {t('aiAgents.contracts.headers.contract')}
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    {t('aiAgents.contracts.headers.address')}
                  </th>
                  <th className="w-24 px-5 py-3" aria-label="Copy" />
                </tr>
              </thead>
              <tbody>
                {contracts.map((c) => (
                  <tr key={c.name} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-3 font-mono font-semibold">{c.name}</td>
                    <td className="break-all px-5 py-3 font-mono text-xs text-muted">
                      {c.address ?? '—'}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {c.address ? (
                        <CopyButton text={c.address} label={t('aiAgents.prompt.copy')} />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Calls */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('aiAgents.calls.title')}</h2>
          </div>
          <p className="mt-4 text-sm text-muted">{t('aiAgents.calls.intro')}</p>
          <div className="mt-6 overflow-x-auto rounded-[4px] border border-line">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-muted">
                  <th className="px-5 py-3 font-semibold">
                    {t('aiAgents.calls.headers.action')}
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    {t('aiAgents.calls.headers.call')}
                  </th>
                  <th className="px-5 py-3 font-semibold">
                    {t('aiAgents.calls.headers.value')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {dict.aiAgents.calls.rows.map((row) => (
                  <tr key={row.action} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-3">{row.action}</td>
                    <td className="px-5 py-3 font-mono text-xs">{row.call}</td>
                    <td className="px-5 py-3 font-mono">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-muted">{t('aiAgents.calls.note')}</p>
        </div>

        {/* Copy-to-agent prompt */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('aiAgents.prompt.title')}</h2>
          </div>
          <p className="mt-4 text-sm text-muted">{t('aiAgents.prompt.body')}</p>
          <div className="mt-6 rounded-[4px] border border-line bg-panel p-5">
            <p className="text-sm leading-relaxed text-platinum-bright">
              {t('aiAgents.prompt.text')}
            </p>
            <div className="mt-4">
              <CopyButton
                text={t('aiAgents.prompt.text')}
                label={t('aiAgents.prompt.copy')}
              />
            </div>
          </div>
        </div>

        {/* Safety */}
        <div className="mt-16">
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 className="text-2xl sm:text-3xl">{t('aiAgents.safety.title')}</h2>
          </div>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {dict.aiAgents.safety.items.map((item) => (
              <li
                key={item.slice(0, 24)}
                className="rounded-[4px] border border-line bg-panel p-5 text-sm leading-relaxed text-muted"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
