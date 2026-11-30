// Shared chrome strings: nav, footer, wallet, status words, principles,
// roadmap phases, rarity and trait labels. Brand name AETHRION, all numbers,
// contract addresses, URLs, chain names/IDs and code identifiers stay
// unchanged in both languages. Arabic numerals are kept in Chinese too.

export const commonEn = {
  tagline: 'The Genesis Protocol',
  brandAlt: 'AETHRION Shield Crest',
  a11y: {
    skipToContent: 'Skip to main content',
  },
  nav: {
    home: 'Home',
    mint: 'Mint',
    genesisMint: 'Genesis Mint',
    presale: 'Presale',
    tokenPresale: 'Token Presale',
    referrals: 'Referrals',
    dashboard: 'Dashboard',
    tokenomics: 'Tokenomics',
    roadmap: 'Roadmap',
    transparency: 'Transparency',
    docs: 'Docs',
    documentation: 'Documentation',
    admin: 'Admin',
    adminPanel: 'Admin Panel',
    publicSale: 'Public Sale',
    vesting: 'Vesting',
    community: 'Community',
    treasury: 'Treasury',
    liquidity: 'Liquidity',
    governance: 'Governance',
    aiAgents: 'AI Agents',
    marketplace: 'Marketplace',
    freeMintTasks: 'Free Mint Tasks',
    more: 'More',
    menu: 'Menu',
    close: 'Close',
    toggleMenu: 'Toggle navigation menu',
    mainNav: 'Main',
    mobileNav: 'Mobile',
    groups: {
      explore: 'Explore',
      finance: 'Finance and Transparency',
      resources: 'Resources',
      administration: 'Administration',
    },
  },
  footer: {
    intro:
      'One digital civilization, 50,000 Genesis NFTs. A fixed 1 billion token supply. Transparent ownership and distribution.',
    principlesTitle: 'Principles',
    principles: [
      'On-chain verified ownership',
      'Fixed token supply',
      'Transparent token distribution',
      'Unique digital identities',
      'Open marketplace',
      'Verifiable project information',
    ],
    exploreTitle: 'Explore',
    exploreMint: 'NFT Mint',
    explorePresale: 'Token Presale',
    explorePublicSale: 'Public Sale',
    exploreTokenomics: 'Tokenomics',
    exploreTransparency: 'Transparency',
    exploreDocs: 'Documentation',
    legalPrivacy: 'Privacy Policy',
    legalTerms: 'Terms & Conditions',
    statusTitle: 'Network Status',
    statusContracts: 'Contracts: Deployed on BSC Testnet',
    statusNetwork: 'Current network: BNB Testnet',
    statusMainnet: 'Mainnet: Pending approval',
    statusAudit: 'Security audit: Functional audit complete',
    statusToken: 'Token: $AETHR',
    copyright: '© 2026 AETHRION Protocol. All rights reserved.',
  },
  wallet: {
    connect: 'Connect wallet',
    connecting: 'Connecting…',
    chooseWallet: 'Choose a wallet',
    connectAction: 'Connect',
    connectionFailed: 'Connection failed: ',
    walletConnectNotConfigured: 'WalletConnect not configured',
    connected: 'Connected',
    disconnect: 'Disconnect',
    wrongNetwork: 'Wrong network. AETHRION targets BSC Testnet (chain 97).',
    switchToTestnet: 'Switch to BSC Testnet',
    switching: 'Switching…',
    switchFailed:
      'Network switch failed. Please switch to BSC Testnet (chain 97) in your wallet.',
    notInstalled: 'Not installed',
    testnetLabel: 'BSC Testnet · chain 97',
  },
  status: {
    done: 'Complete',
    locked: 'Locked',
    pending: 'Pending',
  },
  // Shown when the live chain reads fail on every RPC endpoint.
  // The pages keep "—" only while a read is genuinely loading.
  liveError: {
    message:
      'Could not read BSC Testnet right now. Check your connection and try again.',
    retry: 'Retry',
  },
  tx: {
    waitingWallet: 'Waiting for your wallet to confirm the transaction.',
    sent: 'Transaction sent. Waiting for confirmation on BSC Testnet.',
    confirmed: 'Confirmed on BSC Testnet.',
    viewTransaction: 'View transaction on BscScan',
    failed: 'Transaction failed.',
    reverted: 'Transaction reverted on-chain.',
  },
  principles: [
    'Ownership verified on-chain.',
    'Fixed token supply.',
    'Transparent distribution.',
    'Unique digital identities.',
    'Open marketplace.',
    'Verifiable project information.',
  ],
  principlesNote:
    'The principles of the protocol. Ownership is verified on-chain and the marketplace opens once the mint and presale have closed. The contracts are deployed on BSC Testnet; the marketplace still waits for the mint and presale to close.',
  deployedTitle: 'Deployed on BSC Testnet',
  notDeployed: {
    title: 'Not deployed yet',
    body: 'The contracts are written and tested locally, but nothing is deployed on-chain yet. This feature goes live after the BSC Testnet deployment. No numbers here are live chain data.',
  },
  notFound: {
    eyebrow: '404',
    title: 'Page not found',
    body: 'That address does not exist in the AETHRION site.',
  },
  rarity: {
    Common: 'Common',
    Rare: 'Rare',
    Epic: 'Epic',
    Legendary: 'Legendary',
    Mythic: 'Mythic',
    Genesis: 'Genesis',
  },
  roadmap: {
    'Phase 1': {
      title: 'Architecture and brand',
      detail:
        'Technical specification verified by computation. Shield Crest insignia chosen. Black, platinum, violet and icy blue design system set. Superseded by the black-and-gold 2.0 design system.',
    },
    'Phase 2': {
      title: 'Genesis artwork',
      detail:
        'Artwork published: all 50,000 artwork images and metadata published to Cloudflare R2; tokenURI base URI set on BSC Testnet 28 Nov 2026. The collection is defined: 50,000 NFTs, 333 free Genesis Passes, 49,667 Standard NFTs.',
    },
    'Phase 3': {
      title: 'Smart contracts',
      detail:
        'Seven v5 Genesis contracts with 252 Foundry tests, all passing (30 November 2026). Deployed to BSC Testnet (chain 97) on 28 Nov 2026 and verified on Sourcify. Marketplace redeployed for the Genesis NFT on 30 November 2026.',
    },
    'Phase 4': {
      title: 'Website',
      detail:
        'This site: 19 routes, wallet integration, live chain state from the deployed Genesis testnet contracts.',
    },
    'Phase 5': {
      title: 'Token and vesting',
      detail:
        'A 1 billion Genesis token with a 9-way split, and a VestingTreasury with seven vesting schedules. All 7 schedules were created on-chain on 30 November 2026 (decision D4), starting 30 December 2026. Deployed to BSC Testnet (chain 97) on 28 Nov 2026 and verified on Sourcify.',
    },
    'Phase 6': {
      title: 'Genesis presale and referrals',
      detail:
        'Claim-based presale: 0.01 BNB per Genesis Pass for 50,000 tokens, 100% release at launch. Referral system: 10% commission in BNB, withdrawable by the referrer. Contracts deployed on BSC Testnet on 28 Nov 2026; claim, launch and release proven in smoke tests. Public launch needs approval.',
    },
    'Phase 7': {
      title: 'Genesis frontend',
      detail:
        'Genesis eligibility checker, claim UI, referral dashboard and holder dashboard built and wired to the deployed testnet contracts.',
    },
    'Phase 8': {
      title: 'Genesis documentation',
      detail:
        'Genesis tokenomics, eligibility rules, referral economics, release policy and deployment instructions documented. Full functional audit complete 26 Nov 2026; no independent external audit exists yet.',
    },
    'Phase 9': {
      title: 'Genesis metadata',
      detail:
        'TokenURI base URI set on BSC Testnet 28 Nov 2026; all 50,000 artwork images and metadata published to Cloudflare R2 and serving publicly.',
    },
    'Phase 10': {
      title: 'Security review',
      detail:
        'Full functional audit complete 26 Nov 2026: 252 Foundry tests passing (30 November 2026), Slither triaged, economics verified. No independent external audit exists yet. Redeployed contracts need a fresh audit before mainnet.',
    },
    'Phase 11': {
      title: 'Genesis testnet deployment',
      detail:
        'Deployed to BSC Testnet (chain 97) on 28 Nov 2026, source verified on Sourcify, every user flow exercised end to end in smoke tests. The owner wallet is the sole owner of the contracts (decision D3, 28 November 2026); no multisig is planned.',
    },
    'Phase 12': {
      title: 'Mainnet and launch',
      detail:
        'Mainnet deployment and the mint and presale launch need the user’s explicit approval at the time. Locked until then.',
    },
    'Phase 13': {
      title: 'Marketplace activation',
      detail:
        'The marketplace activates only after the NFT mint and the token presale have both closed and settlement is verified.',
    },
  },
};

export const commonZh: typeof commonEn = {
  tagline: '创世协议',
  brandAlt: 'AETHRION 盾徽',
  a11y: {
    skipToContent: '跳到主要内容',
  },
  nav: {
    home: '首页',
    mint: '铸造',
    genesisMint: '创世铸造',
    presale: '预售',
    tokenPresale: '代币预售',
    referrals: '推荐',
    dashboard: '仪表盘',
    tokenomics: '代币经济学',
    roadmap: '路线图',
    transparency: '透明度',
    docs: '文档',
    documentation: '文档',
    admin: '管理',
    adminPanel: '管理面板',
    publicSale: '公开销售',
    vesting: '归属',
    community: '社区',
    treasury: '金库',
    liquidity: '流动性',
    governance: '治理',
    aiAgents: 'AI 代理',
    marketplace: '交易市场',
    freeMintTasks: '免费铸造任务',
    more: '更多',
    menu: '菜单',
    close: '关闭',
    toggleMenu: '切换导航菜单',
    mainNav: '主导航',
    mobileNav: '移动端导航',
    groups: {
      explore: '探索',
      finance: '财务与透明度',
      resources: '资源',
      administration: '管理',
    },
  },
  footer: {
    intro:
      '一个数字文明，50,000 个创世 NFT。固定 10 亿枚代币供应。透明的所有权与分配。',
    principlesTitle: '原则',
    principles: [
      '链上验证的所有权',
      '固定代币供应',
      '透明的代币分配',
      '独一无二的数字身份',
      '开放市场',
      '可验证的项目信息',
    ],
    exploreTitle: '探索',
    exploreMint: 'NFT 铸造',
    explorePresale: '代币预售',
    explorePublicSale: '公开销售',
    exploreTokenomics: '代币经济学',
    exploreTransparency: '透明度',
    exploreDocs: '文档',
    legalPrivacy: '隐私政策',
    legalTerms: '服务条款',
    statusTitle: '网络状态',
    statusContracts: '合约：已部署至 BSC 测试网',
    statusNetwork: '当前网络：BNB 测试网',
    statusMainnet: '主网：待批准',
    statusAudit: '安全审计：功能审计已完成',
    statusToken: '代币：$AETHR',
    copyright: '© 2026 AETHRION Protocol. 版权所有。',
  },
  wallet: {
    connect: '连接钱包',
    connecting: '连接中…',
    chooseWallet: '选择钱包',
    connectAction: '连接',
    connectionFailed: '连接失败：',
    walletConnectNotConfigured: '未配置 WalletConnect',
    connected: '已连接',
    disconnect: '断开连接',
    wrongNetwork: '网络错误。AETHRION 面向 BSC 测试网（链 97）。',
    switchToTestnet: '切换至 BSC 测试网',
    switching: '切换中…',
    switchFailed: '网络切换失败。请在钱包中手动切换至 BSC 测试网（链 97）。',
    notInstalled: '未安装',
    testnetLabel: 'BSC 测试网 · 链 97',
  },
  status: {
    done: '已完成',
    locked: '未解锁',
    pending: '待处理',
  },
  // Shown when the live chain reads fail on every RPC endpoint.
  // The pages keep "—" only while a read is genuinely loading.
  liveError: {
    message: '目前无法读取 BSC 测试网。请检查网络连接，然后重试。',
    retry: '重试',
  },
  tx: {
    waitingWallet: '正在等待钱包确认交易。',
    sent: '交易已发送。正在等待 BSC 测试网确认。',
    confirmed: '已在 BSC 测试网确认。',
    viewTransaction: '在 BscScan 查看交易',
    failed: '交易失败。',
    reverted: '交易已在链上回滚。',
  },
  principles: [
    '所有权链上验证。',
    '代币总量固定。',
    '分配公开透明。',
    '独一无二的数字身份。',
    '开放市场。',
    '项目信息可验证。',
  ],
  principlesNote:
    '协议的原则。所有权在链上验证，市场在铸造与预售结束后开放。合约已部署至 BSC 测试网；市场仍在等待铸造与预售结束。',
  deployedTitle: '已部署至 BSC 测试网',
  notDeployed: {
    title: '尚未部署',
    body: '合约已在本地编写并测试，但尚未部署上链。此功能将在部署至 BSC 测试网后上线。此处的数字均非实时链上数据。',
  },
  notFound: {
    eyebrow: '404',
    title: '页面不存在',
    body: '该地址在 AETHRION 网站中不存在。',
  },
  rarity: {
    Common: '普通',
    Rare: '稀有',
    Epic: '史诗',
    Legendary: '传说',
    Mythic: '神话',
    Genesis: '创世',
  },
  roadmap: {
    'Phase 1': {
      title: '架构与品牌',
      detail:
        '技术规范已通过计算验证。选定盾徽标志，确立黑色、铂金、紫色与冰蓝设计体系。2.0 版改用黑金设计体系。',
    },
    'Phase 2': {
      title: '创世艺术品',
      detail:
        '艺术品已发布：全部 50,000 张艺术品图片与元数据已发布至 Cloudflare R2；tokenURI 基础 URI 已于 2026 年 11 月 28 日在 BSC 测试网上设置。收藏系列已确定：50,000 个 NFT、333 张免费创世通行证、49,667 个标准 NFT。',
    },
    'Phase 3': {
      title: '智能合约',
      detail:
        '七个 v5 创世合约，252 项 Foundry 测试全部通过（2026 年 11 月 30 日）。2026 年 11 月 28 日部署至 BSC 测试网（链 97），并在 Sourcify 上验证。市场合约已于 2026 年 11 月 30 日为创世 NFT 重新部署。',
    },
    'Phase 4': {
      title: '网站',
      detail:
        '本站：19 个路由、钱包集成，链上实时状态来自已部署的创世测试网合约。',
    },
    'Phase 5': {
      title: '代币与归属',
      detail:
        '10 亿枚创世代币，九向分配；归属金库已有七项归属计划。7 项计划已于 2026 年 11 月 30 日在链上创建（D4 决定），起始时间为 2026 年 12 月 30 日。2026 年 11 月 28 日部署至 BSC 测试网（链 97），并在 Sourcify 上验证。',
    },
    'Phase 6': {
      title: '创世预售与推荐',
      detail:
        '按申领预售：每张创世通行证 0.01 BNB 可申领 50,000 枚代币，上线时 100% 释放。推荐系统：10% BNB 佣金，由推荐人提取。合约已于 2026 年 11 月 28 日部署至 BSC 测试网；申领、上线与释放在冒烟测试中已验证。公开上线需批准。',
    },
    'Phase 7': {
      title: '创世前端',
      detail:
        '创世资格检查、申领界面、推荐仪表盘与持有者仪表盘已建成，并接入已部署的测试网合约。',
    },
    'Phase 8': {
      title: '创世文档',
      detail:
        '创世代币经济学、资格规则、推荐经济模型、释放政策与部署说明已编写成文档。功能审计已于 2026 年 11 月 26 日完成；尚无独立外部审计。',
    },
    'Phase 9': {
      title: '创世元数据',
      detail:
        'tokenURI 基础 URI 已于 2026 年 11 月 28 日在 BSC 测试网上设置；全部 50,000 张艺术品图片与元数据已发布至 Cloudflare R2 并可公开访问。',
    },
    'Phase 10': {
      title: '安全审查',
      detail:
        '功能审计已于 2026 年 11 月 26 日完成：252 项 Foundry 测试全部通过（2026 年 11 月 30 日）、Slither 已分类、经济模型已验证。尚无独立外部审计。重新部署的合约在主网之前需要新的审计。',
    },
    'Phase 11': {
      title: '创世测试网部署',
      detail:
        '已于 2026 年 11 月 28 日部署至 BSC 测试网（链 97），源码已在 Sourcify 上验证，全部用户流程已在冒烟测试中端到端演练。所有者钱包是合约的唯一所有者（D3 决定，2026 年 11 月 28 日）；无多签计划。',
    },
    'Phase 12': {
      title: '主网与上线',
      detail:
        '主网部署及铸造与预售上线届时需用户明确批准。在此之前保持锁定。',
    },
    'Phase 13': {
      title: '市场启用',
      detail:
        '市场仅在 NFT 铸造与代币预售均已结束且结算验证完成后启用。',
    },
  },
};
