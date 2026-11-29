// Dictionary namespace for the Governance dashboard. The deployer
// key is the placeholder owner of every live contract; the multisig,
// timelock and roles do not exist yet and are never invented.
export const governanceEn = {
  hero: {
    eyebrow: 'Governance Dashboard',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Governance.',
    titleAfter: 'Ownership, pause authority and the road to multisig.',
    intro:
      'Governance today is the deployer placeholder owner. The 3-of-5 multisig, the timelock and role-based access are the mainnet prerequisites; none exist yet.',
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
    note: 'The deployer key must not remain the permanent owner. Ownership transfers to the multisig before mainnet.',
  },
  multisig: {
    title: 'Multisig',
    body: '3-of-5 multisig ownership is required before mainnet. The five members are a user decision and are never invented here. Mainnet deployment stays blocked until the multisig exists.',
    status: 'Pending',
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
    titleAfter: '所有权、暂停权限与多签之路。',
    intro:
      '目前的治理方为部署者占位所有者。3-of-5 多签、时间锁与基于角色的访问控制是主网的前提条件；目前均不存在。',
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
    note: '部署者密钥不得成为永久所有者。主网之前，所有权将转移至多签。',
  },
  multisig: {
    title: '多签',
    body: '主网之前需要 3-of-5 多签所有权。五位成员由用户决定，此处绝不编造。主网部署在多签成立之前保持锁定。',
    status: '待定',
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
