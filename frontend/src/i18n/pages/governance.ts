// Dictionary namespace for the Governance dashboard. The admin
// wallet (main wallet) is the sole owner of every live contract
// (decision D3, 28 Nov 2026: owner wallet only, no multisig;
// ownership transferred to the admin wallet 30 Nov 2026, ADM-1).
// The timelock and roles do not exist yet and are never invented.
export const governanceEn = {
  hero: {
    eyebrow: 'Governance Dashboard',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Governance.',
    titleAfter: 'Ownership, pause authority and the owner wallet.',
    intro:
      'Governance today is the owner wallet: the admin wallet is the sole owner of all contracts (decision D3, 28 November 2026; ownership transferred to the admin wallet 30 November 2026, ADM-1). No multisig is planned. The timelock and role-based access do not exist yet.',
  },
  ownership: {
    title: 'Ownership',
    headers: {
      contract: 'Contract',
      owner: 'Owner',
    },
    rows: [
      { contract: 'AethrionToken', owner: 'Admin wallet' },
      { contract: 'AethrionGenesisNFT', owner: 'Admin wallet' },
      { contract: 'GenesisPresale', owner: 'Admin wallet' },
      { contract: 'PublicSale', owner: 'Admin wallet' },
      { contract: 'ReferralManager', owner: 'Admin wallet' },
      { contract: 'VestingTreasury', owner: 'Admin wallet' },
      { contract: 'Marketplace', owner: 'Admin wallet' },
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
      '目前的治理方为所有者钱包：管理钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日；所有权已于 2026 年 11 月 30 日转移至管理钱包，ADM-1）。无多签计划。时间锁与基于角色的访问控制目前均不存在。',
  },
  ownership: {
    title: '所有权',
    headers: {
      contract: '合约',
      owner: '所有者',
    },
    rows: [
      { contract: 'AethrionToken', owner: '管理钱包' },
      { contract: 'AethrionGenesisNFT', owner: '管理钱包' },
      { contract: 'GenesisPresale', owner: '管理钱包' },
      { contract: 'PublicSale', owner: '管理钱包' },
      { contract: 'ReferralManager', owner: '管理钱包' },
      { contract: 'VestingTreasury', owner: '管理钱包' },
      { contract: 'Marketplace', owner: '管理钱包' },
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
