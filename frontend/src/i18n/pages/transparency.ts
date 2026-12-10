// Dictionary namespace for the Transparency page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Contract names, file paths, addresses, hrefs, stat values and the "N° 08"
// marker are language-neutral and are carried unchanged in both languages.
// The allocation labels are keyed by their English label because they are
// rendered from the shared data file (src/data/collection.ts).
export const transparencyEn = {
  hero: {
    alt: 'AETHRION Shield Crest',
    eyebrow: 'The Ledger',
    number: 'N° 08',
    titleBefore: 'Verify ',
    titleAccent: 'everything',
    leadIn: 'The AETHRION Transparency Center.',
    line: 'Every contract. Every allocation. Every transaction. One public record.',
    body: 'Inspect contract addresses, verified source code, token supply, presale allocations, vesting schedules, and liquidity records directly through on-chain data.',
    principles: [
      'Every claim must have verifiable evidence.',
      'If a contract is not deployed, a transaction has not occurred, or data is not yet available on-chain, the status is explicitly disclosed.',
      'No fabricated records. No assumed activity. No hidden allocations.',
    ],
    closing: 'The blockchain is the source of truth.',
  },
  // Live stats: values are read from the Genesis contracts in the page
  // component, so the dictionary carries labels and subs only.
  stats: [
    { label: 'NFTs minted', sub: 'of 50,000 Genesis NFTs' },
    { label: 'Presale claims', sub: 'of 333 maximum claims' },
    { label: 'Presale allocated', sub: '$AETHR of 50,000,000 reserve' },
    { label: 'Presale raised', sub: 'BNB from presale claims' },
  ],
  chain: {
    label: 'Chain',
    testnet: 'BNB Smart Chain · Chain 56 — live',
    mainnet: 'BSC Mainnet · Chain 56 — live',
  },
  locked: {
    heading: 'Nothing deployed yet',
    body1:
      'All seven Genesis contracts are written and tested locally. None is deployed yet. Addresses, verified source links and BscScan entries appear here only after a real deployment.',
    body2:
      'Every panel below is wired and ready — it fills with real chain data the moment the first transaction exists. No entry, hash or timestamp is shown until a real transaction exists.',
  },
  deployed: {
    heading: 'Deployed on BNB Smart Chain Mainnet',
    body1:
      'All seven Genesis contracts are live on BNB Smart Chain Mainnet (chain 56), deployed 2 Dec 2026. Every address below links to its verified source on BscScan and Sourcify.',
    body2:
      'Every panel below reads live chain data, except the Transaction details panels, which are not indexed yet. A value shown as — is still loading, never a placeholder.',
  },
  index: {
    title: 'Register index',
    modes: [
      {
        mode: 'Discovery',
        items: [
          { label: 'Contract register', href: '#contracts' },
          { label: 'Supply data', href: '#supply' },
          { label: 'On-chain activity ledger', href: '#feed' },
        ],
      },
      {
        mode: 'Due-diligence',
        items: [
          { label: 'Verification checklist', href: '#verification' },
          { label: 'Allocation ledger', href: '#ledger' },
          { label: 'Vesting and liquidity', href: '#vesting' },
          { label: 'Security', href: '#security' },
        ],
      },
      {
        mode: 'Investigation',
        items: [
          { label: 'Transaction details', href: '#transaction' },
          { label: 'Token transfers', href: '#transfers' },
          { label: 'Balance changes', href: '#balances' },
          { label: 'Holder distribution', href: '#holders' },
          { label: 'Watch and alerts', href: '#alerts' },
        ],
      },
    ],
  },
  contracts: {
    title: 'Contract register',
    index: '01 — Seven contracts',
    intro:
      'Every Genesis contract, its purpose, its address and its verification status. Select a contract to read its detail. Source is verified on Sourcify (exact match) for all seven contracts.',
    notDeployed: 'Not deployed',
    deployed: 'Deployed',
    addressLabel: 'Address:',
    verificationLabel: 'Verification:',
    verificationValue: 'Verified (Sourcify)',
    items: [
      {
        name: 'AethrionToken',
        file: 'contracts/src/AethrionToken.sol',
        address: '0x9648239F768B2A02495d5180E7733aAa0Fe33ffE',
        role: 'ERC-20 token, fixed 1B supply',
        detail: [
          'Fixed supply of 1,000,000,000 $AETHR, 18 decimals. No owner mint beyond the allocation.',
          'Genesis allocation: public sale 50,000,000; liquidity 100,000,000; ecosystem and builder grants 200,000,000; treasury and operations 120,000,000; team and contributors 100,000,000; marketing and partnerships 50,000,000; community and Genesis rewards 150,000,000; protocol utility and adoption 150,000,000; strategic reserve 80,000,000.',
        ],
      },
      {
        name: 'AethrionGenesisNFT',
        file: 'contracts/src/AethrionGenesisNFT.sol',
        address: '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e',
        role: 'ERC-721 Genesis NFT, 50,000 supply, EIP-2981 royalty',
        detail: [
          '50,000 Genesis NFTs. 333 free Genesis Passes, 1 per wallet; 49,667 Standard NFTs at 0.002 BNB. Free and paid count toward one combined cap of 25 per wallet.',
          'EIP-2981 royalty of 5%, configurable up to 10%.',
        ],
      },
      {
        name: 'GenesisPresale',
        file: 'contracts/src/GenesisPresale.sol',
        address: '0x73DE99AF92fA37e7f8f639d05F53bF9D9EDAcE85',
        role: 'Claim-based token presale, 50M reserve',
        detail: [
          'One unused Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR. Maximum 333 claims, 16,650,000 tokens allocated.',
          '33,350,000 tokens are the public sale. Recovery of the remainder is capped at the unallocated amount. Launch is once-only and requires claims closed.',
        ],
      },
      {
        name: 'PublicSale',
        file: 'contracts/src/PublicSale.sol',
        address: '0x19b684E6Ff31DA3ade474C63489EffcBdB0a46D0',
        role: 'Claim-based public token sale, 33.35M reserve',
        detail: [
          'Maximum 667 claims, one per wallet: exactly 0.015 BNB for 50,000 $AETHR. Standard NFT holders get a priority window proven by an owned Standard token ID.',
          '100% release at launch. Launch is once-only and requires claims closed.',
        ],
      },
      {
        name: 'ReferralManager',
        file: 'contracts/src/ReferralManager.sol',
        address: '0xB3933a90e0500613d68e8513d3a1247E8dACCBD2',
        role: 'Referral tracking, 10% BNB commission',
        detail: [
          '10% of each sale payment goes to the referrer: 0.001 BNB per presale claim, 0.0015 BNB per public sale claim. Commissions are withdrawable by the referrer at any time.',
          'One permanent referrer per buyer. Self-referrals are rejected.',
        ],
      },
      {
        name: 'VestingTreasury',
        file: 'contracts/src/VestingTreasury.sol',
        address: '0xBC8ac1c5b4d311A124B0889829FC554fFb183321',
        role: 'Vesting treasury (7 schedules, 850M $AETHR), treasury controls, owner wallet',
        detail: [
          'Vesting treasury: 7 schedules totalling 850,000,000 $AETHR (team 100M, ecosystem 200M, treasury 120M, marketing 50M, community 150M, protocol 150M, strategic 80M), all starting 2 Dec 2026. Treasury controls live here.',
          'All 7 vesting schedules are defined (decision D4) and will be created on-chain by the admin wallet; marketing vesting parameters are set. No multisig is planned (decision D3).',
        ],
      },
      {
        name: 'Marketplace',
        file: 'contracts/src/Marketplace.sol',
        address: '0x78DC5f64763b349493D799e80fD7C40f864b5464',
        role: 'NFT marketplace, 2.5% fee, EIP-2981 royalty',
        detail: [
          'Buy and sell Genesis NFTs for BNB. 2.5% marketplace fee plus the EIP-2981 royalty (5% by default).',
          'Activation gate: trading opens only after the owner closes the NFT mint and the token presale and activates the marketplace.',
        ],
      },
    ],
  },
  supply: {
    title: 'Supply data',
    index: '02 — What exists so far',
    note: 'The Genesis collection is 50,000 NFTs: 333 free Genesis Passes and 49,667 Standard NFTs. Mint counts are read live from the Genesis NFT contract.',
    // Live stats: values are read from the chain in the page component.
    stats: [
      { label: 'NFTs minted', sub: 'Live on-chain count' },
      { label: 'NFTs remaining', sub: 'of 50,000 total supply' },
      { label: 'Presale claims', sub: 'of 333 maximum claims' },
      { label: 'Presale allocated', sub: 'of 50,000,000 reserve' },
    ],
  },
  feed: {
    title: 'On-chain activity ledger',
    index: '03 — The ledger',
    note: 'On-chain activity exists. The ledger index is not built yet — the first entries are the deployment, the first mints and the first presale claim. View every transaction on BscScan.',
    headerTime: 'Time',
    headerEvent: 'Event',
    headerTokenAmount: 'Token / amount',
    headerTransaction: 'Transaction',
    empty:
      'The ledger is not indexed yet. Deployment, mint and presale transactions are live on BscScan.',
  },
  verification: {
    title: 'Verification checklist',
    index: '04 — What is still open',
    note: 'Every check that must clear before the project can call itself verified. Items marked complete are verified on-chain.',
    // 'Pending' reuses common.status.pending; 'Complete' reuses
    // common.status.done; only the other two statuses live here.
    // Items carry a status key, not a display string.
    statusToBeConfirmed: 'To be confirmed',
    statusComingSoon: 'Coming soon',
    items: [
      {
        item: 'BscScan source verification',
        status: 'pending',
        note: 'Source is verified on Sourcify (exact match) for all seven Genesis contracts. BscScan verification is still open.',
      },
      {
        item: 'Mainnet deployment',
        status: 'done',
        note: 'All seven Genesis contracts deployed to BNB Smart Chain Mainnet (chain 56) on 2 Dec 2026.',
      },
      {
        item: 'Presale reserve funding',
        status: 'done',
        note: 'The presale was funded with the full 50,000,000 $AETHR reserve; no claims have been made yet.',
      },
      {
        item: 'Deployer wallet',
        status: 'done',
        note: 'Deployer 0x91E02A06659BC8512180A741D55e471cC0b66CdD funded the deployment.',
      },
      {
        item: 'Treasury ownership (D3)',
        status: 'done',
        note: 'Treasury controls live in the Genesis VestingTreasury contract. The owner wallet is the sole owner (decision D3, 28 November 2026); no multisig is planned.',
      },
      {
        item: 'Marketing vesting parameters',
        status: 'tbc',
        note: 'The marketing allocation vesting schedule (schedule 4) is defined (decision D4) and will be created on-chain by the admin wallet.',
      },
      {
        item: 'Whitepaper',
        status: 'soon',
        note: 'The whitepaper is not published yet and none is claimed.',
      },
    ],
  },
  ledger: {
    title: 'Allocation ledger',
    index: '05 — The full supply',
    note: 'The full Genesis token allocation, from the specification. Presale allocations are read live from the chain.',
    headerAllocation: 'Allocation',
    headerTokens: 'Tokens',
    headerShare: 'Share',
    headerStatus: 'Status',
    notDistributed: 'Not distributed',
    allocated: '{amount} $AETHR allocated',
    total: 'Total',
    allocations: {
      'Public sale': 'Public sale',
      Liquidity: 'Liquidity',
      'Ecosystem and builder grants': 'Ecosystem and builder grants',
      'Treasury and operations': 'Treasury and operations',
      'Team and contributors': 'Team and contributors',
      'Marketing and partnerships': 'Marketing and partnerships',
      'Community and Genesis rewards': 'Community and Genesis rewards',
      'Protocol utility and adoption': 'Protocol utility and adoption',
      'Strategic reserve': 'Strategic reserve',
    },
  },
  vesting: {
    title: 'Vesting and liquidity',
    index: '06 — Locked value',
    vestingTitle: 'Vesting and liquidity',
    vestingBody:
      'Team vesting (12-month cliff, 36-month linear) and treasury controls live in the Genesis VestingTreasury contract, deployed on BNB Smart Chain Mainnet. No liquidity is locked, no exchange listing exists, and none is claimed.',
  },
  security: {
    title: 'Security',
    index: '07 — What has been checked',
    intro:
      'The contract test suite carries 273 Foundry tests, all passing (2 December 2026), covering Genesis mint limits, presale caps, referral rules, release accounting and vesting schedules.',
    rows: [
      { label: 'Foundry tests', value: '273 passed / 0 failed' },
      { label: 'Presale recovery', value: 'Capped at the unallocated remainder' },
      { label: 'Internal project review', value: 'Done — not an independent audit' },
      { label: 'Static analysis', value: 'Done — Slither, findings triaged (26 Nov 2026)' },
      { label: 'Independent audit', value: 'Not done yet — none is claimed' },
    ],
    note: 'An independent audit has not happened yet. Nothing on this site is marketed as audited.',
  },
  transaction: {
    title: 'Transaction details',
    index: '08 — First transaction',
    note: 'Transaction details are not indexed on this page yet. Every transaction is public on BscScan.',
    rows: [
      'Transaction hash',
      'Status',
      'Timestamp',
      'Block',
      'From',
      'To',
      'Value',
      'Transaction fee',
    ],
  },
  transfers: {
    title: 'Token transfers',
    count: 'Not indexed yet',
    body: 'Transfers exist on-chain. The transfer index is not built yet — view them on BscScan.',
  },
  balances: {
    title: 'Balance changes',
    count: 'Not indexed yet',
    body: 'Balance changes exist on-chain. The balance index is not built yet — view them on BscScan.',
  },
  holders: {
    title: 'Holder distribution',
    body: 'Holders exist on-chain. The holder graph — who holds how many tokens and NFTs, and how concentrated ownership is — is not indexed yet.',
  },
  alerts: {
    title: 'Watch and alerts',
    body: 'No alerts are live yet. The watch list is planned to track large mints, presale claims, and referral payouts. Alerts are configured only against real on-chain events — none are invented here.',
  },
  footer:
    'Open items: the whitepaper is coming soon. Treasury ownership is decided (D3, owner wallet only) and all 7 vesting schedules are defined (D4), to be created on-chain by the admin wallet. No independent audit exists yet, and none is claimed.',
};

export const transparencyZh: typeof transparencyEn = {
  hero: {
    alt: 'AETHRION 盾徽',
    eyebrow: '账本',
    number: 'N° 08',
    titleBefore: '验证',
    titleAccent: '一切',
    leadIn: 'AETHRION 透明中心。',
    line: '每个合约。每项分配。每笔交易。一份公开记录。',
    body: '通过链上数据直接查看合约地址、已验证源代码、代币供应、预售分配、归属时间表与流动性记录。',
    principles: [
      '每一项声明都必须有可验证的证据。',
      '若合约尚未部署、交易尚未发生，或链上数据尚不可用，状态将明确披露。',
      '没有伪造的记录。没有假设的活动。没有隐藏的分配。',
    ],
    closing: '区块链即真相之源。',
  },
  stats: [
    { label: '已铸造 NFT', sub: '共 50,000 个创世 NFT' },
    { label: '预售申领', sub: '最多 333 次申领' },
    { label: '预售已分配', sub: '$AETHR，储备 50,000,000' },
    { label: '预售收入', sub: 'BNB，来自预售申领' },
  ],
  chain: {
    label: '链',
    testnet: 'BNB 智能链 · 链 56 — 已上线',
    mainnet: 'BSC 主网 · 链 56 — 已上线',
  },
  locked: {
    heading: '尚未部署',
    body1:
      '七个创世合约均已在本地编写并测试。无一部署至 BSC 测试网或主网。地址、已验证源码链接与 BscScan 条目仅在真实部署后出现于此。',
    body2:
      '下方每个面板均已接线就绪，首笔交易出现后即填入真实链上数据。在真实交易出现之前，不会显示任何条目、哈希或时间戳。',
  },
  deployed: {
    heading: '已部署至 BNB 智能链主网',
    body1:
      '七个创世合约均已上线 BNB 智能链主网（链 56），部署于 2026 年 12 月 2 日。下方每个地址均可链接至 BscScan 与 Sourcify 的已验证源码。',
    body2: '下方每个面板均读取实时链上数据，交易详情面板除外，该部分尚未索引。显示为 — 的数值正在加载中，绝非占位符。',
  },
  index: {
    title: '登记索引',
    modes: [
      {
        mode: '探索',
        items: [
          { label: '合约登记', href: '#contracts' },
          { label: '供应数据', href: '#supply' },
          { label: '链上活动账本', href: '#feed' },
        ],
      },
      {
        mode: '尽职调查',
        items: [
          { label: '验证清单', href: '#verification' },
          { label: '分配账本', href: '#ledger' },
          { label: '归属与流动性', href: '#vesting' },
          { label: '安全', href: '#security' },
        ],
      },
      {
        mode: '调查',
        items: [
          { label: '交易详情', href: '#transaction' },
          { label: '代币转账', href: '#transfers' },
          { label: '余额变动', href: '#balances' },
          { label: '持有人分布', href: '#holders' },
          { label: '关注与提醒', href: '#alerts' },
        ],
      },
    ],
  },
  contracts: {
    title: '合约登记',
    index: '01 — 七个合约',
    intro:
      '每个创世合约的用途、地址与验证状态。选择一个合约查看详情。七个合约的源码均已在 Sourcify 上验证（完全匹配）。',
    notDeployed: '未部署',
    deployed: '已部署',
    addressLabel: '地址：',
    verificationLabel: '验证：',
    verificationValue: '已验证（Sourcify）',
    items: [
      {
        name: 'AethrionToken',
        file: 'contracts/src/AethrionToken.sol',
        address: '0x9648239F768B2A02495d5180E7733aAa0Fe33ffE',
        role: 'ERC-20 代币，总量固定为 10 亿',
        detail: [
          '$AETHR 总量固定为 1,000,000,000，18 位小数。除分配额度外，合约所有者不得增发。',
          '创世分配：公开销售 50,000,000；流动性 100,000,000；生态与建设者资助 200,000,000；金库与运营 120,000,000；团队与贡献者 100,000,000；营销与合作 50,000,000；社区与创世奖励 150,000,000；协议效用与采用 150,000,000；战略储备 80,000,000。',
        ],
      },
      {
        name: 'AethrionGenesisNFT',
        file: 'contracts/src/AethrionGenesisNFT.sol',
        address: '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e',
        role: 'ERC-721 创世 NFT，总量 50,000，EIP-2981 版税',
        detail: [
          '50,000 个创世 NFT。333 张免费创世通行证，每钱包 1 张；49,667 个标准 NFT，每个 0.002 BNB。免费与付费计入同一上限，每钱包最多 25 个。',
          'EIP-2981 版税为 5%，最高可调至 10%。',
        ],
      },
      {
        name: 'GenesisPresale',
        file: 'contracts/src/GenesisPresale.sol',
        address: '0x73DE99AF92fA37e7f8f639d05F53bF9D9EDAcE85',
        role: '按申领进行的代币预售，储备 5,000 万',
        detail: [
          '一张未使用的创世通行证对应一次申领：正好 0.01 BNB 兑换 50,000 枚 $AETHR。最多 333 次申领，共分配 16,650,000 枚代币。',
          '33,350,000 枚代币为公开销售。剩余部分回收上限为未分配数量。上线只能进行一次，且要求申领已关闭。',
        ],
      },
      {
        name: 'PublicSale',
        file: 'contracts/src/PublicSale.sol',
        address: '0x19b684E6Ff31DA3ade474C63489EffcBdB0a46D0',
        role: '按申领进行的代币公开销售，储备 3,335 万',
        detail: [
          '最多 667 次申领，每钱包一次：正好 0.015 BNB 兑换 50,000 枚 $AETHR。标准 NFT 持有者在优先窗口期内凭持有的标准 NFT 序号申领。',
          '上线时 100% 释放。上线只能进行一次，且要求申领已关闭。',
        ],
      },
      {
        name: 'ReferralManager',
        file: 'contracts/src/ReferralManager.sol',
        address: '0xB3933a90e0500613d68e8513d3a1247E8dACCBD2',
        role: '推荐追踪，10% BNB 佣金',
        detail: [
          '每笔销售付款的 10% 归推荐人：每次预售申领 0.001 BNB，每次公开销售申领 0.0015 BNB。推荐人可随时提取佣金。',
          '每位购买者对应一位永久推荐人。自我推荐将被拒绝。',
        ],
      },
      {
        name: 'VestingTreasury',
        file: 'contracts/src/VestingTreasury.sol',
        address: '0xBC8ac1c5b4d311A124B0889829FC554fFb183321',
        role: '归属金库（7 项计划，8.5 亿枚 $AETHR）、国库控制、所有者钱包',
        detail: [
          '归属金库：7 项计划共 850,000,000 枚 $AETHR（团队 1 亿、生态 2 亿、金库 1.2 亿、营销 5000 万、社区 1.5 亿、协议 1.5 亿、战略 8000 万），均自 2026 年 12 月 2 日起。国库控制均在此合约中。',
          '7 项归属计划已定义（D4 决定），将由管理钱包在链上创建；营销归属参数已确定。无多签计划（D3 决定）。',
        ],
      },
      {
        name: 'Marketplace',
        file: 'contracts/src/Marketplace.sol',
        address: '0x78DC5f64763b349493D799e80fD7C40f864b5464',
        role: 'NFT 交易市场，手续费 2.5%，EIP-2981 版税',
        detail: [
          '用 BNB 买卖创世 NFT。市场手续费 2.5%，另加 EIP-2981 版税（默认 5%）。',
          '激活门槛：只有在所有者关闭 NFT 铸造与代币预售并激活市场后，交易才会开放。',
        ],
      },
    ],
  },
  supply: {
    title: '供应数据',
    index: '02 — 已有内容',
    note: '创世系列共 50,000 个 NFT：333 张免费创世通行证与 49,667 个标准 NFT。铸造数量从创世 NFT 合约实时读取。',
    stats: [
      { label: '已铸造 NFT', sub: '实时链上数量' },
      { label: '剩余 NFT', sub: '总量 50,000' },
      { label: '预售申领', sub: '最多 333 次' },
      { label: '预售已分配', sub: '储备 50,000,000' },
    ],
  },
  feed: {
    title: '链上活动账本',
    index: '03 — 账本',
    note: '链上活动已存在。账本索引尚未建立——首批记录为部署、首次铸造与首次预售申领。每笔交易均可在 BscScan 查看。',
    headerTime: '时间',
    headerEvent: '事件',
    headerTokenAmount: '代币 / 数量',
    headerTransaction: '交易',
    empty: '账本尚未编入索引。部署、铸造与预售交易已在 BscScan 上线。',
  },
  verification: {
    title: '验证清单',
    index: '04 — 待完成事项',
    note: '项目自称已验证之前必须通过的每一项检查。标记为已完成的项目均已在链上验证。',
    statusToBeConfirmed: '待确认',
    statusComingSoon: '即将发布',
    items: [
      {
        item: 'BscScan 源码验证',
        status: 'pending',
        note: '七个创世合约的源码均已在 Sourcify 上验证（完全匹配）。BscScan 验证仍在进行。',
      },
      {
        item: '测试网部署',
        status: 'done',
        note: '七个创世合约已于 2026 年 12 月 2 日部署至 BNB 智能链主网（链 56）。',
      },
      {
        item: '预售储备注资',
        status: 'done',
        note: '预售已注资完整的 50,000,000 枚 $AETHR 储备；尚无申领。',
      },
      {
        item: '部署钱包',
        status: 'done',
        note: '部署钱包 0x91E02A06659BC8512180A741D55e471cC0b66CdD 为部署提供了资金。',
      },
      {
        item: '国库所有权（D3）',
        status: 'done',
        note: '国库控制位于创世 VestingTreasury 合约中。所有者钱包是唯一所有者（D3 决定，2026 年 11 月 28 日）；无多签计划。',
      },
      {
        item: '市场归属参数',
        status: 'tbc',
        note: '市场分配的归属计划（第 4 项）已定义（D4 决定），将由管理钱包在链上创建。',
      },
      {
        item: '白皮书',
        status: 'soon',
        note: '白皮书尚未发布，也未宣称已有白皮书。',
      },
    ],
  },
  ledger: {
    title: '分配账本',
    index: '05 — 全部供应',
    note: '依据规范列出的完整创世代币分配。预售分配数量从链上实时读取。',
    headerAllocation: '分配',
    headerTokens: '代币',
    headerShare: '占比',
    headerStatus: '状态',
    notDistributed: '未分发',
    allocated: '已分配 {amount} 枚 $AETHR',
    total: '总计',
    allocations: {
      'Public sale': '公开销售',
      Liquidity: '流动性',
      'Ecosystem and builder grants': '生态与建设者资助',
      'Treasury and operations': '金库与运营',
      'Team and contributors': '团队与贡献者',
      'Marketing and partnerships': '营销与合作',
      'Community and Genesis rewards': '社区与创世奖励',
      'Protocol utility and adoption': '协议效用与采用',
      'Strategic reserve': '战略储备',
    },
  },
  vesting: {
    title: '归属与流动性',
    index: '06 — 锁定价值',
    vestingTitle: '归属与流动性',
    vestingBody:
      '团队归属（12 个月锁定期，36 个月线性释放）与国库控制均位于已部署至 BNB 智能链主网的创世 VestingTreasury 合约中。目前没有锁定的流动性，也不存在任何交易所挂牌，且未作任何此类宣称。',
  },
  security: {
    title: '安全',
    index: '07 — 已检查内容',
    intro:
      '合约测试套件共有 273 项 Foundry 测试，全部通过（2026 年 12 月 2 日），覆盖创世铸造上限、预售上限、推荐规则、释放核算与归属计划。',
    rows: [
      { label: 'Foundry 测试', value: '273 通过 / 0 失败' },
      { label: '预售回收', value: '仅限未分配剩余部分' },
      { label: '内部项目审查', value: '已完成——非独立审计' },
      { label: '静态分析', value: '已完成——Slither，检查结果已分类（2026 年 11 月 26 日）' },
      { label: '独立审计', value: '尚未进行——未作任何宣称' },
    ],
    note: '独立审计尚未进行。本站没有任何内容以“已审计”进行宣传。',
  },
  transaction: {
    title: '交易详情',
    index: '08 — 首笔交易',
    note: '本页面尚未编入交易详情索引。每笔交易均可在 BscScan 公开查看。',
    rows: ['交易哈希', '状态', '时间戳', '区块', '发送方', '接收方', '金额', '交易手续费'],
  },
  transfers: {
    title: '代币转账',
    count: '尚未编入索引',
    body: '链上已有转账记录。转账索引尚未建立——请在 BscScan 查看。',
  },
  balances: {
    title: '余额变动',
    count: '尚未编入索引',
    body: '链上已有余额变动。余额索引尚未建立——请在 BscScan 查看。',
  },
  holders: {
    title: '持有人分布',
    body: '链上已有持有人。持有人图谱——谁持有多少代币与 NFT，以及所有权集中程度——尚未编入索引。',
  },
  alerts: {
    title: '关注与提醒',
    body: '目前尚无生效的提醒。关注列表计划追踪大额铸造、预售申领与推荐佣金。提醒仅针对真实链上事件配置，此处不虚构任何提醒。',
  },
  footer:
    '待办事项：白皮书即将发布。国库所有权已决定（D3，仅所有者钱包），7 项归属计划均已定义（D4），将由管理钱包在链上创建。目前尚无独立审计，也未宣称有审计。',
};
