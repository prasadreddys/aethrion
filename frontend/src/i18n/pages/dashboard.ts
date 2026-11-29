// Dictionary namespace for the Dashboard page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Brand name AETHRION, all numbers, chain names/IDs, URLs and code
// identifiers stay unchanged in both languages. Arabic numerals are kept
// in Chinese too.
export const dashboardEn = {
  hero: {
    eyebrow: 'Genesis Identity Control',
    deckLabel: 'COMMAND DECK',
    titlePrefix: 'Your',
    titleAccent: 'control center',
    intro:
      'Your identity, your wallet, your NFTs and your history, all read from the chain. Nothing here is estimated or filled in.',
  },
  crestAlt: 'AETHRION Shield Crest',
  notDeployedBody:
    'The contracts are deployed on BSC Testnet. Portfolio, balances and history appear here once you hold something on-chain. Values this page does not read live show as unavailable, never as estimates.',
  unavailable: 'Data unavailable',
  deck: {
    title: 'AETHRION Command Deck',
    network: 'BSC Testnet · Chain 97',
    awaitingDeployment: 'Contracts live on BSC Testnet',
  },
  progress: {
    title: 'Civilization progress',
    ariaLabel: '{unlocked} of {total} achievements unlocked',
    unlockedLabel: 'Unlocked',
    empty:
      'No achievement earned yet. Each unlocks only when its event is verified on-chain — nothing here is awarded in advance.',
  },
  identity: {
    title: 'Identity credential',
    genesisHolder: 'Genesis holder',
    noIdentity: 'No identity linked',
    connectPrompt: 'Connect a wallet to open your control center.',
    identityNote:
      'Your identity is your wallet address. No account, no password, no off-chain profile — the chain is the record.',
    networkLabel: 'Network',
    networkValue: 'BSC Testnet · Chain 97',
    statusLabel: 'Identity status',
    statusValue: 'Ownership not verified on-chain yet',
    statusVerified: 'Ownership verified on-chain',
    statusNone: 'No NFTs held by this wallet',
    statusNote:
      'Ownership is read from the NFT contract. No ownership is claimed until the chain confirms it.',
    freeMintLabel: 'Free Genesis Pass claimed',
    paidMintsLabel: 'NFTs minted by this wallet',
  },
  wallet: {
    title: 'Integrated wallet',
    bnbLabel: 'BNB balance',
    aethrionLabel: '$AETHR balance',
    presaleReservedLabel: 'Presale tokens reserved',
    presaleReleasedLabel: 'Presale tokens released',
    networkLabel: 'Network',
    networkValue: 'BSC Testnet · Chain 97',
    balanceError: 'Error — balance read failed',
    loading: 'Loading…',
    liveReadNote: 'Live read from BSC Testnet.',
    tokenNotDeployed: 'Balance is not read live on this page yet.',
    targetNetwork: 'Target network.',
    notConnected:
      'No wallet connected. Connect a wallet from the header to see your address and balances. Balances are read from the chain, never assumed.',
  },
  referrals: {
    title: 'Referrals',
    intro:
      'Your referral link, how many wallets claimed through it, and what you have earned. Commissions are 10% of the claim price in BNB, paid only when a referred claim succeeds. Withdraw and see the full history on the Referrals page.',
    viewAll: 'View all referrals',
  },
  holdings: {
    title: 'Holdings // NFTs',
    body: 'Your holdings are listed in the Genesis holdings section below. Ownership is read from the NFT contract. No ownership is shown until the chain says so.',
  },
  history: {
    title: 'Living record // History',
    body: 'Transfer history reads live Transfer events from the Genesis NFT contract on BSC Testnet, with hashes and BscScan links. Nothing is shown as successful until the blockchain confirms it.',
  },
  achievements: {
    eyebrow: 'Civilization Achievements',
    title: 'The achievement wall',
    intro:
      'Eight milestones of the civilization, each tied to one real on-chain event. No achievement is earned yet, and no holder or date is shown until the chain records it.',
    filterLabel: 'Filter achievements',
    filters: {
      All: 'All',
      Minting: 'Minting',
      Holding: 'Holding',
      Presale: 'Presale',
      Trading: 'Trading',
    },
    unlocksWhen: 'Unlocks when verified on-chain',
    showing: 'Showing {shown} of {total} achievements.',
    list: [
      {
        name: 'First Genesis',
        condition: 'Hold token #1, the first Genesis identity.',
        group: 'Holding',
      },
      {
        name: 'Genesis Holder',
        condition: 'Hold any Genesis Pass (1 of 333).',
        group: 'Holding',
      },
      {
        name: 'First Mint',
        condition: 'Be the first wallet to mint any Genesis NFT.',
        group: 'Minting',
      },
      {
        name: 'Free Claim',
        condition: 'Claim one of the 333 free Genesis Passes (1 per wallet).',
        group: 'Minting',
      },
      {
        name: 'Paid Minter',
        condition: 'Mint a paid NFT at 0.002 BNB.',
        group: 'Minting',
      },
      {
        name: 'Presale Participant',
        condition: 'Claim $AETHR in the Genesis presale with a Genesis Pass.',
        group: 'Presale',
      },
      {
        name: 'First Sale',
        condition: 'Be the seller in the first completed marketplace sale.',
        group: 'Trading',
      },
      {
        name: 'Genesis Collector',
        condition: 'Hold 10 or more Genesis NFTs at once.',
        group: 'Holding',
      },
    ],
  },
  publicProfile: {
    title: 'Public profile',
    body: 'Your public profile is empty until you hold a Genesis NFT. Once you do, it will show your address, your tokens and their rarities, all read from the chain. Nothing is published about you that the chain does not already record.',
  },
  genesis: {
    title: 'Genesis holdings',
    subtitle: 'The Genesis plan · live on BSC Testnet',
    intro:
      'Your Genesis Passes and Standard NFTs from the new 50,000 collection, with the claim state of each Genesis Pass. All values come from the Genesis contracts. Values that have not loaded yet show as “—”.',
    notDeployed: {
      title: 'Genesis contracts not deployed yet',
      body: 'The Genesis NFT contract is written and tested locally. Your Genesis holdings will appear here once it is deployed.',
    },
    notConnected: 'Connect a wallet to see your Genesis holdings.',
    loading: 'Reading your Genesis NFTs from the chain.',
    none: 'This wallet owns no Genesis NFTs yet.',
    genesisPassesLabel: 'Genesis Passes',
    standardLabel: 'Standard NFTs',
    unusedClaimsLabel: 'Unused claims',
    usedClaimsLabel: 'Used claims',
    eligible: 'Eligible for the Genesis presale',
    notEligible: 'No unused Genesis Pass — no presale claim available',
    tokenUnused: 'Claim unused',
    tokenUsed: 'Claimed',
    tokenReleased: 'Claimed · released',
    transfers: {
      title: 'Transfer history',
      empty: 'No transfers yet for this wallet.',
      loading: 'Reading transfer events from BSC Testnet.',
      token: 'Token',
      from: 'From',
      to: 'To',
      block: 'Block',
      transaction: 'Transaction',
    },
  },
};

export const dashboardZh: typeof dashboardEn = {
  hero: {
    eyebrow: '创世身份控制台',
    deckLabel: '指挥台',
    titlePrefix: '您的',
    titleAccent: '控制中心',
    intro:
      '您的身份、钱包、NFT 与历史，全部直接读取自链上数据。此处没有任何估算或填充内容。',
  },
  crestAlt: 'AETHRION 盾徽',
  notDeployedBody:
    '合约已部署至 BSC 测试网。在您于链上持有资产后，投资组合、余额与历史将显示于此。本页未实时读取的数值显示为不可用，绝不以估算填充。',
  unavailable: '数据不可用',
  deck: {
    title: 'AETHRION 指挥台',
    network: 'BSC 测试网 · 链 97',
    awaitingDeployment: '合约已在 BSC 测试网运行',
  },
  progress: {
    title: '文明进度',
    ariaLabel: '已解锁 {unlocked} / {total} 项成就',
    unlockedLabel: '已解锁',
    empty:
      '目前尚未获得任何成就。每项成就仅在其事件经链上验证后解锁，此处不会提前授予任何成就。',
  },
  identity: {
    title: '身份凭证',
    genesisHolder: '创世持有者',
    noIdentity: '未关联身份',
    connectPrompt: '连接钱包以打开您的控制中心。',
    identityNote:
      '您的身份就是您的钱包地址。没有账户，没有密码，没有链下档案，链上记录就是凭证。',
    networkLabel: '网络',
    networkValue: 'BSC 测试网 · 链 97',
    statusLabel: '身份状态',
    statusValue: '所有权尚未在链上验证',
    statusVerified: '所有权已在链上验证',
    statusNone: '此钱包未持有 NFT',
    statusNote:
      '所有权从 NFT 合约读取。在链上确认之前，不会宣称任何所有权。',
    freeMintLabel: '免费创世通行证已领取',
    paidMintsLabel: '该钱包铸造的 NFT',
  },
  wallet: {
    title: '集成钱包',
    bnbLabel: 'BNB 余额',
    aethrionLabel: '$AETHR 余额',
    presaleReservedLabel: '预售锁定代币',
    presaleReleasedLabel: '预售已释放代币',
    networkLabel: '网络',
    networkValue: 'BSC 测试网 · 链 97',
    balanceError: '错误：余额读取失败',
    loading: '加载中…',
    liveReadNote: '实时读取自 BSC 测试网。',
    tokenNotDeployed: '本页尚未实时读取余额。',
    targetNetwork: '目标网络。',
    notConnected:
      '未连接钱包。请从页眉连接钱包以查看您的地址与余额。余额读取自链上数据，绝不凭空假设。',
  },
  referrals: {
    title: '推荐',
    intro:
      '您的推荐链接、通过它领取的钱包数量，以及您已获得的收益。佣金为认购价格的 10%（BNB），仅在被推荐的认购成功时支付。在推荐页面提现并查看完整历史。',
    viewAll: '查看全部推荐',
  },
  holdings: {
    title: '持有资产 // NFT',
    body: '您的持有资产见下方创世持有部分。所有权从 NFT 合约读取。在链上确认之前，不会显示任何所有权。',
  },
  history: {
    title: '实时记录 // 历史',
    body: '转账历史实时读取创世 NFT 合约在 BSC Testnet 上的 Transfer 事件，附带哈希与 BscScan 链接。在区块链确认之前，不会将任何内容显示为成功。',
  },
  achievements: {
    eyebrow: '文明成就',
    title: '成就墙',
    intro:
      '文明的八座里程碑，每一座对应一个真实的链上事件。目前尚未获得任何成就，在链上记录之前，不会显示任何持有者或日期。',
    filterLabel: '筛选成就',
    filters: {
      All: '全部',
      Minting: '铸造',
      Holding: '持有',
      Presale: '预售',
      Trading: '交易',
    },
    unlocksWhen: '经链上验证后解锁',
    showing: '共 {total} 项成就，当前显示 {shown} 项。',
    list: [
      {
        name: '首个创世',
        condition: '持有 1 号代币，即首个创世身份。',
        group: 'Holding',
      },
      {
        name: '创世持有者',
        condition: '持有任意创世通行证（333 张之一）。',
        group: 'Holding',
      },
      {
        name: '首次铸造',
        condition: '成为首个铸造任意创世 NFT 的钱包。',
        group: 'Minting',
      },
      {
        name: '免费领取',
        condition: '领取 333 张免费创世通行证之一（每个钱包限 1 张）。',
        group: 'Minting',
      },
      {
        name: '付费铸造者',
        condition: '以 0.002 BNB 铸造一枚付费 NFT。',
        group: 'Minting',
      },
      {
        name: '预售参与者',
        condition: '凭创世通行证在创世预售中申领 $AETHR。',
        group: 'Presale',
      },
      {
        name: '首次售出',
        condition: '成为市场上首笔已完成交易中的卖方。',
        group: 'Trading',
      },
      {
        name: '创世收藏家',
        condition: '同时持有 10 枚或以上创世 NFT。',
        group: 'Holding',
      },
    ],
  },
  publicProfile: {
    title: '公开档案',
    body: '在您持有创世 NFT 之前，您的公开档案为空。此后，它将显示您的地址、您的代币及其稀有度，全部读取自链上数据。链上未记录的信息，不会向外界公开任何内容。',
  },
  genesis: {
    title: '创世持有',
    subtitle: '创世计划 · 已在 BSC 测试网运行',
    intro:
      '您在新 50,000 收藏系列中的创世通行证与标准 NFT，以及每张创世通行证的申领状态。所有数值均来自创世合约；尚未加载的数值显示为“—”。',
    notDeployed: {
      title: '创世合约尚未部署',
      body: '创世 NFT 合约已在本地编写并测试。部署后，您的创世持有将显示在此处。',
    },
    notConnected: '请连接钱包以查看您的创世持有。',
    loading: '正在从链上读取您的创世 NFT。',
    none: '该钱包尚未持有创世 NFT。',
    genesisPassesLabel: '创世通行证',
    standardLabel: '标准 NFT',
    unusedClaimsLabel: '未使用的申领',
    usedClaimsLabel: '已使用的申领',
    eligible: '符合创世预售资格',
    notEligible: '没有未使用的创世通行证 — 无法申领预售',
    tokenUnused: '申领未使用',
    tokenUsed: '已申领',
    tokenReleased: '已申领 · 已释放',
    transfers: {
      title: '转账记录',
      empty: '该钱包尚无转账记录。',
      loading: '正在从 BSC 测试网读取转账事件。',
      token: '代币',
      from: '转出方',
      to: '接收方',
      block: '区块',
      transaction: '交易',
    },
  },
};
