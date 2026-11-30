// Dictionary namespace for the Tokenomics page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Token/contract names, URLs, chain names/IDs and all numbers stay
// unchanged in both languages. Arabic numerals are kept in Chinese too.
export const tokenomicsEn = {
  hero: {
    eyebrow: 'The Economic Layer',
    titlePrefix: 'The token is the ',
    titleHighlight: 'settlement layer',
    leadIn: 'One token. One supply. One Genesis collection.',
    para1:
      'AETHRION Genesis runs on a single $AETHR token with a fixed total supply of 1,000,000,000 and 18 decimal precision. There is one active collection and one token economy. Earlier testnet deployments (v2, v3, v4) exist as history on BSC Testnet; the v5 token is the live one.',
    para2:
      'Genesis Pass claims, Standard NFT mints and referral commissions all settle in the same economy. No token is counted twice, sold twice, or distributed twice.',
    para3:
      'Every allocation has a defined purpose. The complete distribution totals exactly 1,000,000,000 $AETHR, verified through computational validation against the protocol specification.',
    closing: 'Fixed supply. Defined allocations. Transparent token economics.',
    alt: 'AETHRION Shield Crest',
  },
  economyStats: [
    { label: 'Total supply', value: '1,000,000,000 $AETHR', sub: 'Fixed maximum' },
    { label: 'Decimals', value: '18', sub: 'BEP-20 compatible ERC-20' },
    { label: 'Public sale', value: '50,000,000 $AETHR', sub: 'Presale 16,650,000 + public sale 33,350,000' },
    { label: 'Max initial allocation', value: '16,650,000 $AETHR', sub: '333 claims at 50,000 each' },
  ],
  sections: {
    allocation: 'Allocation — every token accounted for',
    ledger: 'Allocation ledger',
    flows: 'How the token moves through the civilization',
    monitor: 'Live economic monitor',
    presale: 'Presale details',
    vesting: 'Vesting and treasury',
  },
  allocationIntro:
    'Select an allocation in the ledger or on the ring to inspect it. The ring carries the selected share; the ledger carries every amount and its release terms.',
  ringCaption:
    'The ring centre carries the selected allocation: its share of supply and its token count.',
  ring: {
    ariaLabel: 'Ring chart of the $AETHR token allocation',
    title: '{label} — {share}% · {tokens} tokens',
    ofFixed: 'of 1,000,000,000 fixed',
  },
  tokensCount: '{count} tokens',
  allocation: {
    ofSupply: '{share}% of supply',
    selectedLabel: 'Selected allocation',
    detail: '{tokens} tokens — {share}% of the fixed supply.',
    ofTotal: '{share}% of 1,000,000,000 $AETHR',
  },
  flows: [
    {
      title: 'Mint flow',
      body: 'Genesis Passes mint free, one per wallet. Standard NFTs cost 0.002 BNB each. Free and paid mints share one 25-per-wallet cap. Minting pays no token rewards.',
      stat: '50,000 NFTs · max 25 per wallet',
    },
    {
      title: 'Presale flow',
      body: 'One unused Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR. At most 333 claims, at most 16,650,000 $AETHR. Reserved tokens release 100% at launch.',
      stat: '333 claims · 16,650,000 max',
    },
    {
      title: 'Referral flow',
      body: 'A referrer earns 10% of the claim price in BNB, paid only when the referred claim succeeds. One permanent referrer per wallet; no self-referrals.',
      stat: '10% in BNB',
    },
    {
      title: 'Release flow',
      body: 'Claimed tokens stay reserved in the presale contract until the official launch, then release 100%. The 33,350,000 $AETHR remainder is the public sale: 667 claims at 0.015 BNB per 50,000 $AETHR, Standard holders first in a priority window.',
      stat: '100% release at launch',
    },
  ],
  monitor: {
    intro:
      'The monitor reads live chain values. A value that has not loaded yet shows "—". No live number is fabricated. Live state is on the Transparency page.',
    metricHeader: 'Metric',
    valueHeader: 'Value',
    sourceHeader: 'Source',
    rows: [
      { metric: 'Symbol', value: '$AETHR', source: 'Specification — fixed' },
      { metric: 'Total supply', value: '1,000,000,000 $AETHR', source: 'Specification — fixed' },
      { metric: 'Genesis NFTs minted', value: '—', source: 'Live: Genesis NFT contract' },
      { metric: 'Genesis Passes minted', value: '—', source: 'Live: Genesis NFT contract' },
      { metric: 'Standard NFTs minted', value: '—', source: 'Live: Genesis NFT contract' },
      { metric: 'Presale claims', value: '—', source: 'Live: Genesis Presale contract' },
      { metric: 'Presale allocated', value: '—', source: 'Live: Genesis Presale contract' },
      { metric: 'Presale proceeds', value: '—', source: 'Live: Genesis Presale contract' },
      { metric: 'Presale reserve remaining', value: '—', source: 'Live: Genesis Presale contract' },
      { metric: 'Public sale claims', value: '—', source: 'Live: Public Sale contract' },
      { metric: 'Public sale allocated', value: '—', source: 'Live: Public Sale contract' },
      { metric: 'Public sale proceeds', value: '—', source: 'Live: Public Sale contract' },
    ],
  },
  presaleStats: [
    { label: 'Claim price', value: '0.01 BNB', sub: 'per Genesis Pass claim' },
    { label: 'Tokens per claim', value: '50,000 $AETHR', sub: 'Fixed, one Pass' },
    { label: 'Maximum claims', value: '333', sub: 'One per Genesis Pass' },
    { label: 'Presale reserve', value: '50,000,000 $AETHR', sub: '5% of supply' },
  ],
  presalePerToken: 'Per claim: 0.01 BNB buys 50,000 $AETHR. The 33,350,000 $AETHR remainder is the public sale at 0.015 BNB per 50,000 $AETHR.',
  genesisPlan: {
    notes: {
      publicsale: 'Held by the Genesis Presale and Public Sale contracts. 50,000,000 reserved in total: 16,650,000 maximum claimable in the presale, 33,350,000 in the public sale (667 claims at 0.015 BNB per 50,000 $AETHR). Unallocated presale reserve (the 50,000,000 reserve minus allocated claims) is owner-recoverable after launch.',
      liquidity: 'Liquidity wallet (owner wallet). Allocation 100,000,000. Initial plan decided 28 November 2026: PancakeSwap V2, AETHR/WBNB, 20,000,000 $AETHR + 6 BNB at 0.0000003 BNB per AETHR, created at launch from the BNB actually collected; 80,000,000 held in reserve, further releases need owner approval. No pool is deployed yet.',
      ecosystem: 'Vesting. 6-month cliff, 42-month controlled release. Schedule created on-chain 30 November 2026 (decision D4). Program parameters open.',
      treasury: 'Vesting. 6-month cliff, 48-month controlled release. Schedule created on-chain 30 November 2026 (decision D4).',
      team: 'Vesting. 12-month cliff, then 36-month linear release. One schedule per beneficiary.',
      marketing: 'Vesting. 3-month cliff, 36-month controlled release. Schedule created on-chain 30 November 2026 (decision D4).',
      community: 'Community program operator (TBD). 48-month program-based distribution across four sub-budgets: holder rewards 50,000,000; missions 40,000,000; builder rewards 35,000,000; engagement 25,000,000. No guaranteed individual rewards; minting distributes no tokens.',
      protocol: 'Vesting. 48-month controlled release. No cliff. Schedule created on-chain 30 November 2026 (decision D4).',
      strategic: 'Vesting. 12-month cliff, 48-month linear release. Schedule created on-chain 30 November 2026 (decision D4).',
    },
  },
  genesisVesting: {
    title: 'Genesis vesting',
    intro:
      'Seven vesting schedules are defined: team (12-month cliff, 36-month linear), ecosystem (6-month cliff, 42-month controlled), treasury (6-month cliff, 48-month controlled), marketing (3-month cliff, 36-month controlled), strategic reserve (12-month cliff, 48-month linear), community and protocol utility (48-month program and controlled release). All 7 schedules were created on-chain on 30 November 2026 (decision D4), starting 30 December 2026.',
    teamLabel: 'Team and contributors — 100,000,000',
    teamNote: '12-month cliff, then 36-month linear release. Beneficiary: the admin wallet 0xFB92…35E8 (schedule 1, created 30 November 2026).',
    schedulesCreatedLabel: 'Schedules created on-chain',
    schedulesNone:
      'All 7 vesting schedules were created on-chain on 30 November 2026 (decision D4), starting 30 December 2026.',
    ecosystemNote:
      'Ecosystem (200,000,000), treasury (120,000,000), marketing (50,000,000), strategic reserve (80,000,000), community (150,000,000) and protocol utility (150,000,000) schedules use the same engine with their own parameters. The full schedule table is on the Vesting page.',
    multisigNote:
      'Treasury, marketing and liquidity buckets sit in the owner wallet. No multisig: the owner wallet is the sole owner of all contracts (decision D3, 28 November 2026).',
    vestingLink: 'Full vesting dashboard',
  },
  genesisAllocations: {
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

  ledger: {
    title: 'Allocation ledger',
    intro:
      'Every bucket, its destination, and its live state. Released, locked and remaining come from chain reads where the destination exists on-chain; otherwise they show "—". The nine buckets reconcile to exactly 1,000,000,000 $AETHR.',
    headers: {
      bucket: 'Allocation',
      share: 'Share',
      tokens: 'Tokens',
      destination: 'Destination',
      released: 'Released',
      locked: 'Locked',
      remaining: 'Remaining',
    },
    destinations: {
      publicsale: 'Genesis Presale + Public Sale contracts',
      liquidity: 'Liquidity wallet (owner wallet)',
      ecosystem: 'VestingTreasury contract (schedule created 30 Nov 2026)',
      treasury: 'VestingTreasury contract (schedule created 30 Nov 2026)',
      team: 'VestingTreasury contract',
      marketing: 'VestingTreasury contract (schedule 4, created 30 Nov 2026)',
      community: 'Deployer placeholder, then program operator',
      protocol: 'VestingTreasury contract (schedule created 30 Nov 2026)',
      strategic: 'VestingTreasury contract (schedule created 30 Nov 2026)',
    },
    totalLabel: 'Total — nine allocations',
    publicSaleNote: 'Both sales live: presale and public sale.',
    teamNote: '7 schedules created on-chain 30 Nov 2026; the funded balance is shown as remaining until releases begin.',
    reconcile: 'Reconciles to 1,000,000,000 $AETHR.',
  },
};

export const tokenomicsZh: typeof tokenomicsEn = {
  hero: {
    eyebrow: '经济层',
    titlePrefix: '代币即是',
    titleHighlight: '结算层',
    leadIn: '一份代币。一份供应。一个创世收藏。',
    para1:
      'AETHRION 创世使用单一 $AETHR 代币，总供应量固定为 1,000,000,000 枚，精度为 18 位小数。只有一个活跃收藏与一个代币经济体系。早期测试网部署（v2、v3、v4）作为历史保留在 BNB 测试网上；v5 代币为当前生效版本。',
    para2:
      '创世通行证申领、标准 NFT 铸造与推荐佣金均在同一经济体系内结算。任何代币都不会被重复计算、重复出售或重复发放。',
    para3:
      '每一项分配都有明确用途。完整分配总计恰好为 1,000,000,000 枚 $AETHR，并已通过针对协议规范的计算验证。',
    closing: '固定供应。明确分配。透明的代币经济学。',
    alt: 'AETHRION 盾徽',
  },
  economyStats: [
    { label: '总供应量', value: '1,000,000,000 $AETHR', sub: '固定上限' },
    { label: '小数位数', value: '18', sub: 'BEP-20 compatible ERC-20' },
    { label: '公开销售', value: '50,000,000 $AETHR', sub: '预售 16,650,000 + 公开销售 33,350,000' },
    { label: '初始最大分配', value: '16,650,000 $AETHR', sub: '333 次申领，每次 50,000 枚' },
  ],
  sections: {
    allocation: '分配——每一枚代币都有去向',
    ledger: '分配账本',
    flows: '代币如何在文明中流转',
    monitor: '实时经济监测',
    presale: '预售详情',
    vesting: '归属与金库',
  },
  allocationIntro:
    '在账本或圆环上选择一项分配进行查看。圆环显示所选份额，账本列出每一项金额及其释放条件。',
  ringCaption: '圆环中心显示所选分配：其占供应量的份额与代币数量。',
  ring: {
    ariaLabel: '$AETHR 代币分配环形图',
    title: '{label} — {share}% · {tokens} 个代币',
    ofFixed: '固定总量 1,000,000,000 枚',
  },
  tokensCount: '{count} 个代币',
  allocation: {
    ofSupply: '占供应量的 {share}%',
    selectedLabel: '已选分配',
    detail: '{tokens} 个代币——占固定总量的 {share}%。',
    ofTotal: '占 1,000,000,000 $AETHR 总量的 {share}%',
  },
  flows: [
    {
      title: '铸造流转',
      body: '创世通行证免费铸造，每钱包限 1 张。标准 NFT 每个 0.002 BNB。免费与付费铸造共享每钱包 25 个的上限。铸造不发放代币奖励。',
      stat: '50,000 个 NFT · 每钱包最多 25 个',
    },
    {
      title: '预售流转',
      body: '一个未使用的创世通行证对应一次申领：正好 0.01 BNB 兑换 50,000 枚 $AETHR。最多 333 次申领，最多分配 16,650,000 枚 $AETHR。锁定代币在上线时 100% 释放。',
      stat: '333 次申领 · 最多 16,650,000 枚',
    },
    {
      title: '推荐流转',
      body: '推荐人可获得申领价格 10% 的 BNB 佣金，仅在被推荐的申领成功后支付。每个钱包只有一个永久推荐人，不允许自我推荐。',
      stat: '10% BNB 佣金',
    },
    {
      title: '释放流转',
      body: '申领的代币在正式上线前保留在预售合约中，上线时 100% 释放。预售储备中剩余的 33,350,000 枚 $AETHR 为公开销售：667 次申领，每次 0.015 BNB 兑换 50,000 枚 $AETHR，标准 NFT 持有者优先（优先窗口）。',
      stat: '上线时 100% 释放',
    },
  ],
  monitor: {
    intro:
      '监测器读取链上实时数值。尚未加载的数值显示为“—”。此处不伪造任何实时数字。实时状态见透明度页面。',
    metricHeader: '指标',
    valueHeader: '数值',
    sourceHeader: '来源',
    rows: [
      { metric: '代币符号', value: '$AETHR', source: '规范——固定值' },
      { metric: '总供应量', value: '1,000,000,000 $AETHR', source: '规范——固定值' },
      { metric: '已铸造创世 NFT', value: '—', source: '实时——创世 NFT 合约' },
      { metric: '已铸造创世通行证', value: '—', source: '实时——创世 NFT 合约' },
      { metric: '已铸造标准 NFT', value: '—', source: '实时——创世 NFT 合约' },
      { metric: '预售申领次数', value: '—', source: '实时——创世预售合约' },
      { metric: '预售已分配', value: '—', source: '实时——创世预售合约' },
      { metric: '预售收入', value: '—', source: '实时——创世预售合约' },
      { metric: '预售储备剩余', value: '—', source: '实时——创世预售合约' },
      { metric: '公开销售申领次数', value: '—', source: '实时——公开销售合约' },
      { metric: '公开销售已分配', value: '—', source: '实时——公开销售合约' },
      { metric: '公开销售收入', value: '—', source: '实时——公开销售合约' },
    ],
  },
  presaleStats: [
    { label: '申领价格', value: '0.01 BNB', sub: '每次申领' },
    { label: '每次申领代币', value: '50,000 $AETHR', sub: '固定数量，一张通行证' },
    { label: '最多申领次数', value: '333', sub: '每张创世通行证一次' },
    { label: '预售储备', value: '50,000,000 $AETHR', sub: '占供应量的 5%' },
  ],
  presalePerToken: '每次申领：0.01 BNB 可购 50,000 枚 $AETHR。剩余的 33,350,000 枚 $AETHR 为公开销售，每次 0.015 BNB 兑换 50,000 枚 $AETHR。',
  genesisPlan: {
    notes: {
      publicsale: '由创世预售与公开销售合约持有。总计预留 50,000,000 枚：预售最多可申领 16,650,000 枚，公开销售 33,350,000 枚（667 次申领，每次 0.015 BNB 兑换 50,000 枚 $AETHR）。预售未分配储备（50,000,000 枚储备减去已分配申领）可在上线后由所有者回收。',
      liquidity: '流动性钱包（所有者钱包）。分配 100,000,000 枚。初始计划已于 2026 年 11 月 28 日决定：PancakeSwap V2，AETHR/WBNB，20,000,000 枚 $AETHR + 6 枚 BNB，价格为 0.0000003 BNB / 枚，于上线时以实际募集的 BNB 创建；80,000,000 枚作为储备，进一步释放需所有者批准。暂无流动性池。',
      ecosystem: '归属。6 个月锁定期，42 个月受控释放。计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。计划参数未定。',
      treasury: '归属。6 个月锁定期，48 个月受控释放。计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。',
      team: '归属。12 个月锁定期，之后 36 个月线性释放。每位受益人一份计划。',
      marketing: '归属。3 个月锁定期，36 个月受控释放。计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。',
      community: '社区计划运营方（待定）。48 个月计划型分配，分为四个子预算：持有者奖励 50,000,000 枚；任务 40,000,000 枚；建设者奖励 35,000,000 枚；互动 25,000,000 枚。不承诺个人固定奖励；铸造不发放代币。',
      protocol: '归属。48 个月受控释放。无锁定期。计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。',
      strategic: '归属。12 个月锁定期，48 个月线性释放。计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。',
    },
  },
  genesisVesting: {
    title: '创世归属',
    intro:
      '七项归属计划已定义：团队（12 个月锁定期，36 个月线性释放）、生态（6 个月锁定期，42 个月受控释放）、金库（6 个月锁定期，48 个月受控释放）、营销（3 个月锁定期，36 个月受控释放）、战略储备（12 个月锁定期，48 个月线性释放）、社区与协议效用（48 个月计划与受控释放）。7 项计划已于 2026 年 11 月 30 日在链上创建（D4 决定），起始时间为 2026 年 12 月 30 日。',
    teamLabel: '团队与贡献者 — 100,000,000',
    teamNote: '12 个月锁定期，之后 36 个月线性释放。受益人：管理钱包 0xFB92…35E8（第 1 项计划，2026 年 11 月 30 日创建）。',
    schedulesCreatedLabel: '链上已创建的计划',
    schedulesNone: '7 项归属计划已于 2026 年 11 月 30 日在链上创建（D4 决定），起始时间为 2026 年 12 月 30 日。',
    ecosystemNote:
      '生态（200,000,000）、金库（120,000,000）、营销（50,000,000）、战略储备（80,000,000）、社区（150,000,000）与协议效用（150,000,000）计划使用同一引擎，各自设定参数。完整计划表见归属页面。',
    multisigNote: '金库、营销与流动性部分存放在所有者钱包中。无多签：所有者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）。',
    vestingLink: '完整归属仪表盘',
  },
  genesisAllocations: {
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

  ledger: {
    title: '分配账本',
    intro:
      '每一项分配、其目的地与实时状态。已释放、锁定与剩余数量来自链上读取（目的地已上链时）；否则显示“—”。九项分配合计恰好为 1,000,000,000 枚 $AETHR。',
    headers: {
      bucket: '分配',
      share: '占比',
      tokens: '代币数量',
      destination: '目的地',
      released: '已释放',
      locked: '锁定',
      remaining: '剩余',
    },
    destinations: {
      publicsale: '创世预售 + 公开销售合约',
      liquidity: '流动性钱包（所有者钱包）',
      ecosystem: '归属金库合约（计划已于 2026 年 11 月 30 日创建）',
      treasury: '归属金库合约（计划已于 2026 年 11 月 30 日创建）',
      team: '归属金库合约',
      marketing: '归属金库合约（第 4 项计划，2026 年 11 月 30 日创建）',
      community: '部署者占位钱包，之后为计划运营方',
      protocol: '归属金库合约（计划已于 2026 年 11 月 30 日创建）',
      strategic: '归属金库合约（计划已于 2026 年 11 月 30 日创建）',
    },
    totalLabel: '合计——九项分配',
    publicSaleNote: '预售与公开销售均为实时数据。',
    teamNote: '7 项计划已于 2026 年 11 月 30 日在链上创建；释放开始前，已注资金额显示为剩余。',
    reconcile: '合计为 1,000,000,000 枚 $AETHR。',
  },
};
