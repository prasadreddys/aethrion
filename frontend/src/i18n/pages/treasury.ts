// Dictionary namespace for the Treasury dashboard. Live balances
// come from the VestingTreasury contract and the deployer placeholder
// wallet. Decision D3 (28 Nov 2026): owner wallet only, no multisig.
export const treasuryEn = {
  hero: {
    eyebrow: 'Treasury Dashboard',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Treasury.',
    titleAfter: 'One vault, one owner, public records.',
    intro:
      'The treasury holds the team vesting funds and the deployer placeholder pool. The owner wallet is the sole owner of all contracts (decision D3, 28 November 2026); no multisig is planned. Every movement is an on-chain event.',
  },
  balances: {
    title: 'Live balances',
    vestingLabel: 'Vesting treasury — $AETHR funded',
    vestingSub: 'Team allocation, live from the VestingTreasury contract',
    placeholderLabel: 'Deployer placeholder pool — $AETHR',
    placeholderSub: 'Ecosystem, treasury, community, protocol utility and strategic reserve, live from the token contract',
    soleOwnerNote:
      'Owner wallet: sole owner. No multisig: the owner wallet is the sole owner of all contracts (decision D3, 28 November 2026).',
    note: 'The placeholder pool holds the five buckets listed above. The seven vesting schedules for these buckets were created on-chain on 30 November 2026 (decision D4). Its balance is read live from the token contract. At the v5 deployment (28 Nov 2026) the deployer held 816,650,000 $AETHR: the 666,650,000 placeholder pool (700,000,000 minus the 33,350,000 fronted to the public sale) plus the 50,000,000 marketing and 100,000,000 liquidity allocations, because on testnet those wallets default to the deployer address. The live balance above also includes the 100,000 $AETHR released to the deployer in the two smoke-test claims, and it moves as tokens are released or spent.',
  },
  vaults: {
    title: 'Vaults',
    items: [
      {
        name: 'VestingTreasury',
        desc: 'Holds 850,000,000 $AETHR across 7 vesting schedules (team 100M, ecosystem 200M, treasury 120M, marketing 50M, community 150M, protocol 150M, strategic 80M), all starting 30 Dec 2026. Releases only through vesting schedules; treasury withdrawals can never touch tokens owed to a live schedule.',
        status: 'Live on BSC Testnet',
      },
      {
        name: 'Owner wallet',
        desc: 'The owner wallet is the sole owner of the treasury and the contracts (decision D3, 28 November 2026). No multisig is planned.',
        status: 'Decided (D3)',
      },
    ],
  },
  events: {
    title: 'Administrative events',
    body: 'VestingCreated, VestingReleased and TreasuryWithdrawn events from the VestingTreasury contract are the public record of treasury movements. 7 schedules were created on 30 November 2026; no withdrawals have been made yet.',
  },
};

export const treasuryZh: typeof treasuryEn = {
  hero: {
    eyebrow: '金库仪表盘',
    alt: 'AETHRION 盾徽',
    titleBefore: '金库。',
    titleAfter: '一个金库，一位所有者，公开记录。',
    intro:
      '金库持有团队归属资金与部署者占位池。所有者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）；无多签计划。每一次资金移动都是一笔链上事件。',
  },
  balances: {
    title: '实时余额',
    vestingLabel: '归属金库——已注入 $AETHR',
    vestingSub: '团队分配，实时读取自归属金库合约',
    placeholderLabel: '部署者占位池——$AETHR',
    placeholderSub: '生态、金库、社区、协议效用与战略储备，实时读取自代币合约',
    soleOwnerNote: '所有者钱包：唯一所有者。无多签：所有者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）。',
    note: '占位池持有上述五个部分。这些部分的 7 项归属计划已于 2026 年 11 月 30 日在链上创建（D4 决定）。余额实时读取自代币合约。在 v5 部署（2026 年 11 月 28 日）时，部署者持有 816,650,000 枚 $AETHR：666,650,000 枚占位池（700,000,000 减去预付给公开销售的 33,350,000）加上 50,000,000 枚营销与 100,000,000 枚流动性分配，因为在测试网上这些钱包默认均为部署者地址。上面显示的实时余额还包括两次冒烟测试申领中释放给部署者的 100,000 枚 $AETHR，并会随代币释放或支出而变化。',
  },
  vaults: {
    title: '金库',
    items: [
      {
        name: '归属金库',
        desc: '持有 850,000,000 枚 $AETHR，共 7 项归属计划（团队 1 亿、生态 2 亿、金库 1.2 亿、营销 5000 万、社区 1.5 亿、协议 1.5 亿、战略 8000 万），均自 2026 年 12 月 30 日起。仅通过归属计划释放；金库提取永远无法动用已生效计划所欠代币。',
        status: 'BSC 测试网已上线',
      },
      {
        name: '所有者钱包',
        desc: '所有者钱包是金库与合约的唯一所有者（D3 决定，2026 年 11 月 28 日）。无多签计划。',
        status: '已决定（D3）',
      },
    ],
  },
  events: {
    title: '管理事件',
    body: '归属金库合约的 VestingCreated、VestingReleased 与 TreasuryWithdrawn 事件是金库资金移动的公开记录。7 项计划已于 2026 年 11 月 30 日创建；目前尚无提取。',
  },
};
