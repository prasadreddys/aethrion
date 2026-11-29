// Dictionary namespace for the Community Rewards dashboard.
// Program figures come from repo/docs/AETHRION-2.0-Community-Rewards-Design.md.
// Design only: no distributor contract exists in Phase 2.
export const communityEn = {
  hero: {
    eyebrow: 'Community Rewards',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Community.',
    titleAfter: 'Rewards by program, not by promise.',
    intro:
      'The community bucket is 150,000,000 $AETHR across four programs. Holding a Standard NFT gives eligibility, never a guaranteed individual reward. Minting distributes no tokens.',
  },
  programs: {
    title: 'Programs',
    headers: {
      program: 'Program',
      budget: 'Budget',
      status: 'Status',
    },
    rows: [
      {
        program: 'Standard NFT holder rewards',
        budget: '50,000,000',
        status: 'Design only',
        desc: 'Periodic reward rounds for Standard holders, proven by snapshot at a published block, with a published per-round cap and per-wallet cap.',
      },
      {
        program: 'Community missions',
        budget: '40,000,000',
        status: 'Design only',
        desc: 'Published tasks with a fixed reward and participant cap; completion proven by a verifiable activity check.',
      },
      {
        program: 'Builder and contributor rewards',
        budget: '35,000,000',
        status: 'Design only',
        desc: 'Rewards for shipped work, priced by the operator before any tokens move; large rewards vest instead of paying out at once.',
      },
      {
        program: 'Community engagement programs',
        budget: '25,000,000',
        status: 'Design only',
        desc: 'AMAs, calls, contests and referral drives, with published rules, reward pools and winner selection before each round starts.',
      },
    ],
    totalLabel: 'Total community budget',
    totalValue: '150,000,000 $AETHR',
  },
  rules: {
    title: 'Rules that apply to every program',
    items: [
      'Published eligibility criteria before a round opens.',
      'Snapshot or verifiable activity checks.',
      'Sybil protection: one reward per wallet per round or mission unless the rules state otherwise.',
      'Claim tracking: every claim is recorded on-chain; a second claim for the same round reverts.',
      'Distribution limits: every round has a hard budget cap.',
      'Vesting where appropriate for large or long-horizon rewards.',
      'Public transaction records for every distribution.',
    ],
  },
  hardRules: {
    title: 'Hard rules',
    items: [
      'No automatic distribution on NFT mint.',
      'No guaranteed individual rewards.',
      'No double claims, no duplicate allocations.',
      'No unfunded staking; no fixed APR promised.',
      'No buybacks or dividends without a separately approved design.',
    ],
  },
  open: {
    title: 'Decided rules',
    body: 'Decided 28 November 2026. Holder rewards need 1 Standard NFT at the snapshot block, no holding period for round 1, 7 days from round 2. Snapshots are monthly, first on 30 January 2027. Per-round cap 2,500,000, per-wallet cap 1,000. Claims are distributed manually by the operator with published on-chain records until the distributor contract ships in Phase 2. The operator reviews mission evidence within 7 days. Builder rewards above 100,000 $AETHR vest linearly over 6 months. The operator is the owner wallet. Holder rounds start after launch.',
  },
};

export const communityZh: typeof communityEn = {
  hero: {
    eyebrow: '社区奖励',
    alt: 'AETHRION 盾徽',
    titleBefore: '社区。',
    titleAfter: '按计划奖励，而非空口承诺。',
    intro:
      '社区部分共 150,000,000 枚 $AETHR，分为四个计划。持有标准 NFT 仅获得参与资格，绝不保证个人固定奖励。铸造不发放任何代币。',
  },
  programs: {
    title: '计划',
    headers: {
      program: '计划',
      budget: '预算',
      status: '状态',
    },
    rows: [
      {
        program: '标准 NFT 持有者奖励',
        budget: '50,000,000',
        status: '仅设计',
        desc: '面向标准持有者的定期奖励轮次，以已公布区块的快照证明资格，并公布每轮上限与每钱包上限。',
      },
      {
        program: '社区任务',
        budget: '40,000,000',
        status: '仅设计',
        desc: '已公布的任务，奖励与参与名额固定；完成情况以可验证的活动检查证明。',
      },
      {
        program: '建设者与贡献者奖励',
        budget: '35,000,000',
        status: '仅设计',
        desc: '奖励已交付的工作，由运营方在代币转移前定价；大额奖励改为归属释放，而非一次性支付。',
      },
      {
        program: '社区互动计划',
        budget: '25,000,000',
        status: '仅设计',
        desc: 'AMA、社区电话、内容竞赛与推荐活动，每轮开始前公布规则、奖励池与获奖者评选方式。',
      },
    ],
    totalLabel: '社区总预算',
    totalValue: '150,000,000 $AETHR',
  },
  rules: {
    title: '适用于所有计划的规则',
    items: [
      '每轮开始前公布资格标准。',
      '快照或可验证的活动检查。',
      '防女巫保护：除非规则另有说明，每钱包每轮或每个任务限领一次。',
      '申领记录：每次申领均记录在链上；同一轮次的第二次申领将被拒绝。',
      '分配上限：每轮都有硬性预算上限。',
      '大额或长期奖励适用归属释放。',
      '每次分配都有公开交易记录。',
    ],
  },
  hardRules: {
    title: '硬性规则',
    items: [
      'NFT 铸造不自动发放代币。',
      '不保证个人奖励。',
      '不重复申领，不重复分配。',
      '无资金支持的质押不启动；不承诺固定年化收益。',
      '未经单独批准的经济与法律设计，不进行回购或分红。',
    ],
  },
  open: {
    title: '已定规则',
    body: '已于 2026 年 11 月 28 日决定。持有者奖励需在快照区块持有 1 枚标准 NFT，第一轮无持有期限要求，第二轮起需持有 7 天。快照每月一次，首次为 2027 年 1 月 30 日。每轮上限 2,500,000，每钱包每轮上限 1,000。在分配合约于第二阶段上线前，由运营方手动发放并公布链上记录。运营方在 7 天内审核任务证明。高于 100,000 $AETHR 的建设者奖励在 6 个月内线性归属。运营方为所有者钱包。持有者奖励轮次在上线后开始。',
  },
};
