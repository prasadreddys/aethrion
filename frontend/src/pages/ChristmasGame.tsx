import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount, useReadContract } from 'wagmi';
import { bsc } from 'wagmi/chains';
import { WalletButton } from '../components/WalletButton';

// Genesis Pass (Presale Pass) gate: only holders can start the game.
// Read-only genesisBalance(address) check on BNB Smart Chain mainnet.
// Connecting a wallet and reading the balance needs no signature.
const GENESIS_NFT = '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e' as const;
const GENESIS_BALANCE_ABI = [
  {
    type: 'function',
    name: 'genesisBalance',
    inputs: [{ name: '', type: 'address', internalType: 'address' }],
    outputs: [{ name: '', type: 'uint256', internalType: 'uint256' }],
    stateMutability: 'view',
  },
] as const;
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as const;
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

// Christmas Gift Rush, embedded in the main site at /christmas-game.
// Points terms: Presale Pass holders only, pool funded only from real
// presale BNB proceeds after actual sales, rate 2,500 points = 0.00025 BNB, 1 conversion per wallet per day,
// no guaranteed amount. Claim record is local to the browser only.
const W = 760;
const H = 520;
const KINDS = [
  { e: '🎁', pts: 20, w: 0.42, s: 2.6, coal: false },
  { e: '🍬', pts: 10, w: 0.28, s: 3.1, coal: false },
  { e: '⭐', pts: 50, w: 0.12, s: 3.6, coal: false },
  { e: '🪨', pts: -30, w: 0.18, s: 3.0, coal: true },
];
type Item = { k: (typeof KINDS)[number]; x: number; y: number; vy: number; rot: number; vr: number };
type Float = { x: number; y: number; t: string; c: string; life: number };
type LeaderEntry = { score: number; wallet: string; date: string };
// Local leaderboard: only real finished games on this device are recorded.
// No seeded or fake scores. It is not a global ranking.
const loadLeaderboard = (): LeaderEntry[] => {
  try {
    const raw = JSON.parse(store.get('giftRushLeaderboard') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter((e) => e && Number.isFinite(e.score) && typeof e.wallet === 'string' && typeof e.date === 'string')
      .map((e) => ({ score: Math.max(0, Math.floor(e.score)), wallet: e.wallet, date: e.date }))
      .sort((a, b) => b.score - a.score).slice(0, 10);
  } catch { return []; }
};
const shortWallet = (w: string) => (w.length > 12 ? `${w.slice(0, 6)}…${w.slice(-4)}` : w);

export function ChristmasGamePage() {
  const { address, isConnected } = useAccount();
  const passQuery = useReadContract({
    address: GENESIS_NFT,
    abi: GENESIS_BALANCE_ABI,
    functionName: 'genesisBalance',
    args: [address ?? ZERO_ADDRESS],
    chainId: bsc.id,
    query: { enabled: !!address },
  });
  const passBalance = typeof passQuery.data === 'bigint' ? passQuery.data : undefined;
  const isHolder = passBalance !== undefined && passBalance > 0n;
  const canStart = isConnected && isHolder;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ score: 0, time: 60, combo: 1, best: 0 });
  const [phase, setPhase] = useState<'ready' | 'playing' | 'over'>('ready');
  const [finalScore, setFinalScore] = useState(0);
  const [wallet, setWallet] = useState('');
  const [points, setPoints] = useState(0);
  const [status, setStatus] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>(() => loadLeaderboard());
  const game = useRef({
    state: 'ready' as 'ready' | 'playing' | 'over',
    score: 0, best: 0, combo: 1, streak: 0, timeLeft: 60,
    last: 0, spawnT: 0, items: [] as Item[], floats: [] as Float[],
    sleighX: W / 2, targetX: W / 2, player: '',
  });

  useEffect(() => {
    const g = game.current;
    g.best = Math.max(0, Math.floor(+(store.get('giftRushBest') || 0)) || 0);
    setHud((h) => ({ ...h, best: g.best }));
    // Points start at 0: only a game finished in this session can be
    // converted, so an old best score cannot be re-converted every day.
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let hudKey = '';
    const sync = () => { const h = { score: g.score, time: Math.ceil(g.timeLeft), combo: g.combo, best: g.best };
      const k = `${h.score}|${h.time}|${h.combo}|${h.best}`;
      if (k !== hudKey) { hudKey = k; setHud(h); } };
    const pick = () => { let r = Math.random(); for (const k of KINDS) { r -= k.w; if (r < 0) return k; } return KINDS[0]; };
    const end = () => {
      g.state = 'over';
      g.best = Math.max(g.best, g.score);
      store.set('giftRushBest', String(g.best));
      if (g.score > 0 && g.player) {
        const next = [...loadLeaderboard(), { score: g.score, wallet: g.player, date: localDate() }]
          .sort((a, b) => b.score - a.score).slice(0, 10);
        store.set('giftRushLeaderboard', JSON.stringify(next));
        setLeaderboard(next);
      }
      setFinalScore(g.score);
      setPoints(g.score);
      setPhase('over');
      sync();
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(W - 92, 72, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#0f3d27'; ctx.beginPath(); ctx.ellipse(120, H + 30, 340, 110, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.ellipse(W - 90, H + 44, 360, 120, 0, 0, 7); ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '44px serif';
      for (const x of [52, 120, W - 56, W - 128]) ctx.fillText('🎄', x, H - 18);
      ctx.font = '38px serif';
      for (const it of g.items) { ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.rot); ctx.fillText(it.k.e, 0, 14); ctx.restore(); }
      const sy = H - 64;
      ctx.font = '58px serif'; ctx.fillText('🛷', g.sleighX, sy + 22);
      ctx.font = '40px serif'; ctx.fillText('🎅', g.sleighX - 6, sy - 16);
      ctx.font = 'bold 22px system-ui';
      for (const f of g.floats) { ctx.globalAlpha = Math.max(0, f.life); ctx.fillStyle = f.c; ctx.fillText(f.t, f.x, f.y); }
      ctx.globalAlpha = 1;
    };
    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - g.last) / 1000 || 0);
      g.last = ts;
      if (g.state === 'playing') {
        g.timeLeft -= dt;
        if (g.timeLeft <= 0) { g.timeLeft = 0; end(); draw(); raf = requestAnimationFrame(loop); return; }
        g.spawnT -= dt;
        if (g.spawnT <= 0) {
          const k = pick();
          g.items.push({ k, x: 34 + Math.random() * (W - 68), y: -34, vy: k.s + Math.random() * 1.4 + (60 - g.timeLeft) / 45, rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 0.04 });
          g.spawnT = Math.max(0.34, 0.78 - (60 - g.timeLeft) / 110);
        }
        g.sleighX += (g.targetX - g.sleighX) * Math.min(1, dt * 14);
        const sy = H - 64;
        for (const it of g.items) { it.y += it.vy * 60 * dt; it.rot += it.vr; }
        g.items = g.items.filter((it) => {
          const caught = Math.abs(it.x - g.sleighX) < 58 && it.y > sy - 30 && it.y < sy + 30;
          if (caught) {
            if (it.k.coal) { g.score = Math.max(0, g.score - 30); g.streak = 0; g.combo = 1; g.floats.push({ x: it.x, y: it.y, t: '-30 coal!', c: '#ff8a94', life: 1 }); }
            else { g.streak++; g.combo = Math.min(5, 1 + Math.floor(g.streak / 6)); const p = it.k.pts * g.combo; g.score += p; g.floats.push({ x: it.x, y: it.y, t: `+${p}`, c: '#f5c542', life: 1 }); }
            return false;
          }
          if (it.y > H + 40) { if (!it.k.coal) { g.streak = 0; g.combo = 1; } return false; }
          return true;
        });
        for (const f of g.floats) { f.y -= 42 * dt; f.life -= dt * 1.1; }
        g.floats = g.floats.filter((f) => f.life > 0);
        sync();
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e: KeyboardEvent) => {
      if (g.state !== 'playing') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); g.targetX = Math.max(48, g.targetX - 52); }
      if (e.key === 'ArrowRight') { e.preventDefault(); g.targetX = Math.min(W - 48, g.targetX + 52); }
    };
    addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); };
  }, []);

  useEffect(() => {
    if (address) setWallet(address);
    const g = game.current;
    if (g.state === 'playing' && g.player && address?.toLowerCase() !== g.player) {
      g.state = 'ready'; g.items = []; g.floats = [];
      setPhase('ready'); setPoints(0);
      setStatus('Wallet changed during the game, so the run was stopped. Start again with your Pass wallet.');
    }
  }, [address]);

  const start = () => {
    if (!canStart) return;
    const g = game.current;
    g.score = 0; g.combo = 1; g.streak = 0; g.timeLeft = 60; g.items = []; g.floats = []; g.spawnT = 0;
    g.player = (address || '').toLowerCase();
    g.state = 'playing';
    setPhase('playing');
    setHud({ score: 0, time: 60, combo: 1, best: g.best });
  };
  const move = (clientX: number) => {
    const cv = canvasRef.current; if (!cv) return;
    const r = cv.getBoundingClientRect();
    game.current.targetX = Math.max(48, Math.min(W - 48, ((clientX - r.left) / r.width) * W));
  };
  const record = () => ({
    game: 'AETHRION Christmas Gift Rush', wallet: wallet.trim(),
    points: Number.isFinite(points) ? Math.max(0, Math.floor(points)) : 0, bestScore: game.current.best,
    eligibility: 'Presale Pass holders only',
    payoutPool: 'Real presale BNB proceeds after sales only',
    minimumExchangePoints: 2500, rate: '2500 points = 0.00025 BNB', bnbAmount: +(Math.floor((Number.isFinite(points)?Math.max(0,points):0)/2500)*0.00025).toFixed(8), conversionsPerWalletPerDay: 1, conversionDate: localDate(), cap: '1 conversion per wallet per day', guaranteedAmount: 'Pool-funded only',
    recordedAt: new Date().toISOString(),
    note: 'Local claim record only. Not submitted on-chain. Anti-cheat review applies before any payout.',
  });
  const valid = (r: ReturnType<typeof record>) => {
    if (!canStart) { setStatus('Connect your Presale Pass wallet first. Only Pass holders can convert points.'); return false; }
    if (!/^0x[a-fA-F0-9]{40}$/.test(r.wallet)) { setStatus('Enter a valid 0x wallet address first.'); return false; }
    if (r.wallet.toLowerCase() !== (address || '').toLowerCase()) { setStatus('Claim wallet must be the connected Pass wallet.'); return false; }
    if (!Number.isFinite(r.points) || r.points < 2500) { setStatus('Minimum exchange is 2,500 points. Finish a game with 2,500 points or more first.'); return false; }
    try { const prev = JSON.parse(store.get('giftRushConversion') || 'null');
      // Re-saving/exporting/copying the SAME conversion is allowed;
      // a different points amount today is a second conversion.
      if (prev && prev.wallet?.toLowerCase() === r.wallet.toLowerCase() && prev.conversionDate === r.conversionDate && prev.points !== r.points) { setStatus('Already converted today for this wallet. Limit is 1 conversion per wallet per day. Come back tomorrow.'); return false; }
    } catch { /* allow */ }
    return true;
  };
  const markConverted = (r: ReturnType<typeof record>) => {
    store.set('giftRushClaim', JSON.stringify(r));
    store.set('giftRushConversion', JSON.stringify({wallet:r.wallet,conversionDate:r.conversionDate,points:r.points,bnbAmount:r.bnbAmount}));
  };
  const save = () => { const r = record(); if (!valid(r)) return; markConverted(r); setStatus(`Saved locally: ${r.bnbAmount} BNB conversion,  ${r.points} points for ${r.wallet}. Export it and keep it safe.`); };
  const exportRec = () => {
    const r = record(); if (!valid(r)) return;
    markConverted(r);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }));
    a.download = 'aethrion-gift-rush-claim-record.json'; a.click(); URL.revokeObjectURL(a.href);
    setStatus('Exported claim record JSON.');
  };
  const copyRec = async () => {
    const r = record(); if (!valid(r)) return;
    try { await navigator.clipboard.writeText(JSON.stringify(r, null, 2)); markConverted(r); setStatus('Copied claim record.'); }
    catch { setStatus('Copy failed in this browser. Use Export instead.'); }
  };
  const myRank = finalScore > 0 ? leaderboard.findIndex((e) => e.score === finalScore) + 1 : 0;
  const shareText = encodeURIComponent(`I scored ${finalScore} in AETHRION Christmas Gift Rush 🎄${myRank ? ` Rank #${myRank} on my leaderboard.` : ''} Catch gifts, dodge coal. Presale Pass holders only. Beat my score:`);
  const shareUrl = `https://x.com/intent/post?text=${shareText}&url=${encodeURIComponent('https://aethrion.pages.dev/christmas-game')}`;

  return (
    <div className="mx-auto max-w-5xl px-5 py-16">
      <div className="text-center">
        <p className="eyebrow">🎄 Christmas Special · Presale Pass holders only</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Christmas Gift Rush</h1>
        <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-muted">
          Catch the falling gifts with Santa's sleigh. Dodge the coal. You have 60 seconds.
          Your score becomes points. Presale Pass holders can exchange their points for BNB
          from the presale proceeds pool. Minimum exchange is 2,500 points = 0.00025 BNB. Limit is 1 conversion per wallet per day, so play, record your points, and claim your BNB.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3 text-center">
        {([['Score', hud.score], ['Seconds', hud.time], ['Combo', `x${hud.combo}`], ['Best', hud.best]] as const).map(([label, v]) => (
          <div key={label} className="min-w-24 border border-line bg-surface px-5 py-3">
            <b className="block text-3xl">{v}</b>
            <small className="uppercase tracking-widest text-muted">{label}</small>
          </div>
        ))}
      </div>

      <div className="relative mx-auto mt-4 max-w-[760px] overflow-hidden rounded-3xl border border-line" style={{ background: 'linear-gradient(180deg,#0a2a1c,#07140f 70%)' }}>
        <canvas
          ref={canvasRef} width={W} height={H} aria-label="Christmas Gift Rush game canvas"
          className="block h-auto w-full" style={{ touchAction: 'none' }}
          onMouseMove={(e) => move(e.clientX)}
          onTouchStart={(e) => move(e.touches[0].clientX)}
          onTouchMove={(e) => move(e.touches[0].clientX)}
        />
        {phase !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center" style={{ background: 'rgba(4,16,11,0.8)' }}>
            <h2 className="text-3xl sm:text-4xl">{phase === 'over' ? `Time up! Score: ${finalScore}` : 'Ready, Santa?'}</h2>
            <p className="max-w-lg leading-relaxed text-muted">
              {phase === 'over'
                ? 'Share your score, then check the free Genesis Pass and presale on this site.'
                : 'Move with your mouse, finger, or arrow keys. Gold star = 50 points. Gift = 20. Candy = 10. Coal breaks your combo and costs 30 points.'}
            </p>
            {!isConnected && (
              <>
                <p className="max-w-lg leading-relaxed text-muted">
                  Only Presale Pass holders can start this game. Connect the wallet that holds
                  your Genesis Pass. The check is read-only and needs no signature.
                </p>
                <WalletButton />
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/free-mint-tasks" className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Get whitelist</Link>
                  <Link to="/mint" className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">See mint</Link>
                </div>
              </>
            )}
            {isConnected && passBalance === undefined && !passQuery.isError && (
              <p className="max-w-lg leading-relaxed text-muted">Checking your Genesis Pass on BNB Smart Chain… No signature needed.</p>
            )}
            {isConnected && passQuery.isError && (
              <>
                <p className="max-w-lg leading-relaxed text-muted">Could not check your Genesis Pass right now. Try again in a moment.</p>
                <button onClick={() => void passQuery.refetch()} className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Check again</button>
              </>
            )}
            {isConnected && passBalance === 0n && (
              <>
                <p className="max-w-lg leading-relaxed text-muted">
                  No Genesis Pass in this wallet, so the game cannot start. Get whitelisted for a
                  free Genesis Pass, or open mint after you hold a Pass.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link to="/free-mint-tasks" className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Get whitelist</Link>
                  <Link to="/mint" className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">See mint</Link>
                </div>
              </>
            )}
            {canStart && (
              <>
                <p className="max-w-lg leading-relaxed text-muted">
                  Genesis Pass verified for this wallet ({passBalance?.toString()} Pass). You can start.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <button onClick={start} className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright transition hover:bg-gold/20">
                    {phase === 'over' ? '↻ Play again' : '▶ Start game'}
                  </button>
                  {phase === 'over' && (
                    <>
                      <a href={shareUrl} target="_blank" rel="noreferrer" className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright transition hover:border-gold">Share score on X</a>
                      <Link to="/mint" className="rounded-full border border-line bg-surface px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright transition hover:border-gold">See mint</Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-sm text-muted">Controls: mouse move · touch drag · ← → arrow keys</p>

      <section className="mt-14" aria-labelledby="cg-leaderboard">
        <h2 id="cg-leaderboard" className="text-3xl">🏆 Leaderboard</h2>
        <p className="mt-3 leading-relaxed text-muted">
          Top scores from finished games on this device. Share your score on X and challenge
          other Presale Pass holders to beat it. This is a local leaderboard, not a global ranking,
          and no scores are seeded.
        </p>
        <div className="mt-6 border border-line bg-surface p-6">
          {leaderboard.length === 0 ? (
            <p className="leading-relaxed text-muted">No scores yet on this device. Finish a game and your real score will appear here.</p>
          ) : (
            <ol className="space-y-3">
              {leaderboard.map((e, i) => (
                <li key={`${e.wallet}-${e.date}-${e.score}-${i}`} className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                  <span className="font-bold text-platinum-bright">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`} {shortWallet(e.wallet)}</span>
                  <span className="text-muted">{e.date}</span>
                  <b className="text-2xl text-gold-bright">{e.score.toLocaleString()}</b>
                </li>
              ))}
            </ol>
          )}
          {phase === 'over' && finalScore > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              <a href={shareUrl} target="_blank" rel="noreferrer" className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Share my score on X</a>
            </div>
          )}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-3xl">After the game: the real Christmas offer</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <article className="border border-line bg-surface p-6">
            <p className="text-xs font-extrabold uppercase tracking-widest text-gold">Free · Whitelist</p>
            <h3 className="mt-2 text-xl">Genesis Pass</h3>
            <p className="mt-1 text-3xl font-black text-gold-bright">FREE</p>
            <p className="mt-2 leading-relaxed text-muted">333 free Genesis Passes on BNB Smart Chain. One per whitelisted wallet. A Pass unlocks paid mint and presale access. Gas is paid by your wallet.</p>
            <Link to="/free-mint-tasks" className="mt-4 inline-block rounded-full border border-gold bg-gold/10 px-5 py-2 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Get whitelist</Link>
          </article>
          <article className="border border-line bg-surface p-6">
            <p className="text-xs font-extrabold uppercase tracking-widest text-gold">Mint · Pass holders</p>
            <h3 className="mt-2 text-xl">Standard NFT</h3>
            <p className="mt-1 text-3xl font-black text-gold-bright">0.002 BNB</p>
            <p className="mt-2 leading-relaxed text-muted">49,667 Standard NFTs in the 50,000 collection. Combined maximum 25 per wallet. No automatic token rewards.</p>
            <Link to="/mint" className="mt-4 inline-block rounded-full border border-line px-5 py-2 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">Open mint</Link>
          </article>
          <article className="border border-line bg-surface p-6">
            <p className="text-xs font-extrabold uppercase tracking-widest text-gold">Presale · Pass holders</p>
            <h3 className="mt-2 text-xl">50,000 AETHR</h3>
            <p className="mt-1 text-3xl font-black text-gold-bright">0.01 BNB</p>
            <p className="mt-2 leading-relaxed text-muted">One unused Genesis Pass equals one presale claim for 50,000 AETHR. Referral reward is 10% in BNB on eligible claims. Example: 0.01 BNB claim gives 0.001 BNB referral reward, subject to contract rules.</p>
            <Link to="/presale" className="mt-4 inline-block rounded-full border border-line px-5 py-2 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">Open presale</Link>
          </article>
        </div>
      </section>

      <section className="mt-14" aria-labelledby="cg-guide">
        <h2 id="cg-guide" className="text-3xl">Game guide: how to play</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            ['1. Connect your Pass wallet', 'Connect the BNB Smart Chain wallet that holds your Genesis Pass. The game checks your Pass on-chain. This check is read-only and needs no signature.'],
            ['2. Start the 60-second game', 'Press Start game. Gifts, candy, stars and coal fall from the top. Items fall faster and appear more often as time runs down.'],
            ['3. Move Santa\u2019s sleigh', 'Use mouse move on desktop, touch drag on mobile, or the left and right arrow keys. Catch items with the sleigh at the bottom of the screen.'],
            ['4. Build your combo', 'Catch items without missing or hitting coal to raise your combo up to x5. Every 6 catches in a row raises the combo by 1.'],
            ['5. Record your points', 'When time ends, your score becomes points. Reach at least 2,500 points, then save, export or copy your claim record with your Pass wallet.'],
            ['6. Exchange for BNB', 'Presale Pass holders exchange at 2,500 points = 0.00025 BNB, limit 1 conversion per wallet per day, paid from the funded presale proceeds pool after anti-cheat review.'],
          ].map(([title, body]) => (
            <li key={title} className="border border-line bg-surface p-6">
              <h3 className="text-xl">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 leading-relaxed text-muted">
          Tip: gold stars are worth the most, but chasing every item can pull you into coal.
          A clean combo at x5 turns a 20-point gift into 100 points, so protect your streak.
        </p>
      </section>

      <section className="mt-14" aria-labelledby="cg-rules">
        <h2 id="cg-rules" className="text-3xl">Gameplay rules</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="border border-line bg-surface p-6">
            <h3 className="text-xl">Scoring</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              <li>⭐ Gold star: 50 points, multiplied by your combo.</li>
              <li>🎁 Gift: 20 points, multiplied by your combo.</li>
              <li>🍬 Candy: 10 points, multiplied by your combo.</li>
              <li>🪨 Coal: lose 30 points. Your score cannot go below 0.</li>
              <li>Combo: starts at x1, rises every 6 catches in a row, maximum x5.</li>
            </ul>
          </div>
          <div className="border border-line bg-surface p-6">
            <h3 className="text-xl">Rules</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted">
              <li>Only Presale Pass holders can start. Your wallet must hold a Genesis Pass.</li>
              <li>One game lasts 60 seconds. There is no pause.</li>
              <li>Missing a gift, candy or star resets your combo to x1.</li>
              <li>Catching coal costs 30 points and resets your combo to x1.</li>
              <li>Letting coal fall past you is safe. It does not reset your combo.</li>
              <li>Your best score is saved in this browser.</li>
              <li>Bots, scripts, edited scores, duplicate wallets and abnormal play can be disqualified.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-14" aria-labelledby="cg-faq">
        <h2 id="cg-faq" className="text-3xl">FAQ</h2>
        <div className="mt-6 space-y-3">
          {[
            ['Who can play Christmas Gift Rush?', 'Only Presale Pass holders. Connect a wallet that holds a Genesis Pass on BNB Smart Chain and the game unlocks. The Pass check is read-only and needs no signature.'],
            ['I do not have a Genesis Pass. How do I get one?', 'Use Get whitelist on this site. There are 333 free Genesis Passes, one per whitelisted wallet. After whitelisting, mint your free Pass, then come back and connect that wallet. Gas is paid by your wallet.'],
            ['How do points become BNB?', 'Your final score becomes points. Presale Pass holders can exchange points for BNB at 2,500 points = 0.00025 BNB. For example, 5,000 points = 0.0005 BNB and 10,000 points = 0.001 BNB, subject to the funded pool and anti-cheat review.'],
            ['What is the minimum exchange?', '2,500 points. Points below 2,500 cannot be exchanged, so keep playing to reach 2,500.'],
            ['How often can I convert?', 'Limit is 1 conversion per wallet per day for Presale Pass holders. Come back tomorrow for your next conversion.'],
            ['Where does the BNB come from?', 'From the presale proceeds pool. Real presale sales fund the pool, so payouts depend on the funded pool size. No amount is guaranteed.'],
            ['Does saving my claim record send BNB?', 'No. Saving stores a claim record in this browser only. It does not submit on-chain, sign anything, or reserve BNB. Export the record and keep it safe for payout review.'],
            ['Why can I not start the game?', 'Either no wallet is connected, the connected wallet holds no Genesis Pass, or the on-chain check failed. Connect your Pass wallet, or press Check again if the check failed.'],
            ['What is the best way to score high?', 'Protect your combo. At x5, a star gives 250 points and a gift gives 100 points. Dodge coal, and do not chase an item if it means missing the next two.'],
            ['How does the leaderboard work?', 'When you finish a game, your real score is saved to the leaderboard on this device with your Pass wallet and the date. It shows your top 10 finished games here. It is not a global ranking, and no scores are seeded or added by the team. Share your score on X to challenge other Pass holders.'],
            ['Is my seed phrase ever needed?', 'Never. Never share your seed phrase with anyone. Verify contracts on BscScan before signing any transaction.'],
          ].map(([q, a]) => (
            <details key={q} className="border border-line bg-surface p-5">
              <summary className="cursor-pointer font-bold text-platinum-bright">{q}</summary>
              <p className="mt-3 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-3xl">Points exchange: Presale Pass holders only</h2>
        <div className="mt-6 border border-gold/50 bg-gold/5 p-6">
          <p className="leading-relaxed text-muted"><strong className="text-platinum-bright">How it works:</strong> Play, earn points, and record them with the wallet that holds your Genesis Pass and makes the presale claim. Presale Pass holders can then exchange those points for BNB.</p>
          <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-muted">
            <li><strong className="text-platinum-bright">BNB payout pool:</strong> BNB for the exchange comes from real presale proceeds, so every presale claim helps fund the rewards pool for Pass holders.</li>
            <li><strong className="text-platinum-bright">Minimum exchange:</strong> 2,500 points. Points below 2,500 cannot be exchanged for BNB.</li>
            <li><strong className="text-platinum-bright">Conversion rate:</strong> 2,500 points = 0.00025 BNB.</li>
            <li><strong className="text-platinum-bright">Daily limit:</strong> 1 conversion per wallet per day for Presale Pass holders.</li>
            <li><strong className="text-platinum-bright">Your BNB amount:</strong> depends on your recorded points, the announced rate and cap, and the size of the funded pool, so higher scores earn more.</li>
            <li><strong className="text-platinum-bright">Anti-cheat:</strong> scores are checked before any payout. Bots, scripts, edited scores, duplicate wallets, fake Pass claims and abnormal play can be disqualified.</li>
            <li><strong className="text-platinum-bright">Record only:</strong> saving below stores a claim record in this browser only. It does not submit on-chain, does not sign anything, and does not reserve BNB. Export the record and keep it safe.</li>
          </ul>
          <label className="mt-6 block font-bold" htmlFor="cg-wallet">Presale Pass wallet address (BNB Smart Chain)</label>
          <input id="cg-wallet" value={wallet} readOnly placeholder="Connect your Pass wallet" autoComplete="off" spellCheck={false} className="mt-2 w-full border border-line bg-surface px-4 py-3" />
          <label className="mt-4 block font-bold" htmlFor="cg-points">Points to record</label>
          <input id="cg-points" type="number" min={0} step={1} value={points} readOnly aria-describedby="cg-points-help" className="mt-2 w-full border border-line bg-surface px-4 py-3" />
          <p id="cg-points-help" className="mt-2 text-sm text-muted">Points come from your last finished game in this session and cannot be typed in.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={save} className="rounded-full border border-gold bg-gold/10 px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-gold-bright">Save claim record</button>
            <button onClick={exportRec} className="rounded-full border border-line px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">Export record (JSON)</button>
            <button onClick={copyRec} className="rounded-full border border-line px-6 py-3 font-display text-sm font-extrabold uppercase tracking-wider text-platinum-bright">Copy record</button>
          </div>
          {status && <p className="mt-4 font-bold text-gold-bright" aria-live="polite">{status}</p>}
        </div>
      </section>

      <section className="mt-10 border border-gold/50 bg-gold/5 p-6 leading-relaxed text-muted">
        <strong className="text-platinum-bright">Earn BNB with your points:</strong> Presale Pass holders can exchange recorded points for BNB from the presale proceeds pool, with a minimum exchange of 2,500 points, at 2,500 points = 0.00025 BNB, limit 1 conversion per wallet per day. Payout comes from the funded presale pool. Verify contracts on BscScan before signing, and never share your seed phrase.
      </section>
    </div>
  );
}
