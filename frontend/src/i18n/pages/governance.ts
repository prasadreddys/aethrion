// Dictionary namespace for the Governance dashboard. The deployer
// wallet is the sole owner of every live contract (decision D3,
// 28 Nov 2026: owner wallet only, no multisig). The timelock and
// roles do not exist yet and are never invented.
export const governanceEn = {
  hero: {
    eyebrow: 'Governance Dashboard',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Governance.',
    titleAfter: 'Ownership, pause authority and the owner wallet.',
    intro:
      'Governance today is the owner wallet: the deployer wallet is the sole owner of all contracts (decision D3, 28 November 2026). No multisig is planned. The timelock and role-based access do not exist yet.',
  },
  ownership: {
    title: 'Ownership',
    headers: {
      contract: 'Contract',
      owner: 'Owner',
    },
    rows: [
      { contract: 'AethrionToken', owner: 'Deployer (placeholder)' },
      { contract: 'AethrionGenesisNFT', owner: 'Deployer (placeholder)' },
      { contract: 'GenesisPresale', owner: 'Deployer (placeholder)' },
      { contract: 'PublicSale', owner: 'Deployer (placeholder)' },
      { contract: 'ReferralManager', owner: 'Deployer (placeholder)' },
      { contract: 'VestingTreasury', owner: 'Deployer (placeholder)' },
    ],
    note: 'The owner wallet is the sole owner (decision D3). Ownership can only change by an explicit owner transfer; no multisig is planned.',
  },
  multisig: {
    title: 'Owner wallet',
    body: 'No multisig: the owner wallet is the sole owner of all contracts (decision D3, 28 November 2026). Mainnet deployment stays locked until the user explicitly approves it — not until a multisig exists.',
    status: 'Decided (D3)',
  },
  timelock: {
    title: 'Timelock',
    body: 'Sensitive operations (ownership changes, treasury movements, sale launches) will go through a timelock once it is deployed. No timelock exists yet.',
    status: 'Pending',
  },
  pause: {
    title: 'Emergency pause',
    body: 'The presale and public sale contracts are pausable by the owner; a pause stops new claims only and never blocks releases or referral withdrawals. The referral manager is deliberately not pausable, so commissions can never be frozen.',
  },
};

export const governanceZh: typeof governanceEn = {
  hero: {
    eyebrow: '治理仪表盘',
    alt: 'AETHRION 盾徽',
    titleBefore: '治理。',
    titleAfter: '所有权、暂停权限与所有者钱包。',
    intro:
      '目前的治理方为所有者钱包：部署者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）。无多签计划。时间锁与基于角色的访问控制目前均不存在。',
  },
  ownership: {
    title: '所有权',
    headers: {
      contract: '合约',
      owner: '所有者',
    },
    rows: [
      { contract: 'AethrionToken', owner: '部署者（占位）' },
      { contract: 'AethrionGenesisNFT', owner: '部署者（占位）' },
      { contract: 'GenesisPresale', owner: '部署者（占位）' },
      { contract: 'PublicSale', owner: '部署者（占位）' },
      { contract: 'ReferralManager', owner: '部署者（占位）' },
      { contract: 'VestingTreasury', owner: '部署者（占位）' },
    ],
    note: '所有者钱包是唯一所有者（D3 决定）。所有权仅可通过所有者的明确转让变更；无多签计划。',
  },
  multisig: {
    title: '所有者钱包',
    body: '无多签：所有者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）。主网部署在用户明确批准之前保持锁定——而非等到多签成立。',
    status: '已决定（D3）',
  },
  timelock: {
    title: '时间锁',
    body: '敏感操作（所有权变更、金库移动、销售上线）一旦时间锁部署，将通过时间锁执行。目前尚无时间锁。',
    status: '待定',
  },
  pause: {
    title: '紧急暂停',
    body: '预售与公开销售合约可由所有者暂停；暂停仅停止新申领，绝不阻止释放或推荐提取。推荐管理合约按设计不可暂停，因此佣金永远不会被冻结。',
  },
};
