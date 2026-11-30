// Dictionary namespace for the Admin page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Contract addresses, URLs, chain names/IDs, code identifiers and the
// VITE_ADMIN_ADDRESS variable name stay unchanged in both languages.

export const adminEn = {
  header: {
    eyebrow: 'Admin Panel',
    titlePrefix: 'Operations,',
    titleHighlight: 'not a backdoor',
    intro:
      'Live Genesis supply, presale accounting, referral commissions, wallet activity, contract and security status, vesting schedules and event logs. Admin controls exist in the contracts. None of them is exposed to ordinary users, and none of them runs on a password in this frontend.',
  },
  restricted: {
    title: 'Restricted area',
    body: 'This panel is for the project admin only. Sensitive treasury and ownership operations need the owner wallet’s approval. There is no admin password anywhere in this site. Access is by authorised wallet. The contracts are deployed on BSC Testnet.',
  },
  notConfigured: {
    title: 'Admin access is not configured yet',
    body: 'No admin wallet address is configured (VITE_ADMIN_ADDRESS is empty in the deployment environment). Until one is set, no wallet is treated as admin and every control on this page stays disabled.',
  },
  recognised: {
    title: 'Admin wallet recognised',
    body: 'The connected wallet matches the configured admin address. Genesis controls are live in the Genesis section below.',
  },
  notAdmin: {
    title: 'Not the configured admin wallet',
    bodyConnected:
      'The connected wallet does not match the configured admin address. Controls are hidden from non-admin wallets and stay disabled.',
    bodyNotConnected:
      'No admin wallet is connected. Connect the configured admin wallet to see the admin session.',
  },
  notDeployedBody:
    'The contracts are deployed on BSC Testnet. The live status panel below reads live figures from the chain; a value that has not loaded yet shows as "—". Vesting schedules and event logs are not read live on this page yet. Live state is on the Transparency page.',
  session: {
    title: 'Session',
    connectedWallet: 'Connected wallet:',
    roleNotConfigured:
      'Admin role: not configured — no admin address is set (VITE_ADMIN_ADDRESS).',
    roleRecognised:
      'Admin role: recognised admin wallet.',
    roleNotAdmin:
      'Admin role: this wallet is not the configured admin address.',
    noWallet:
      'No wallet connected. Admin functions need an authorised wallet connected on BSC Testnet.',
    contractsDeployed: 'Contracts deployed: {value}.',
    yes: 'Yes',
    no: 'No',
  },
  liveStatus: {
    title: 'Live status',
    minted: 'NFTs minted',
    presaleClaims: 'Presale claims',
    presaleAllocated: 'Presale allocated',
    presaleProceeds: 'Presale proceeds',
    presaleReserve: 'Presale reserve remaining',
  },
  events: {
    title: 'Event logs',
    body: 'No events are indexed on this page yet. Contract events happen on-chain now: mints, presale claims, referral commissions, vesting releases and admin actions. Indexing them here is still to come.',
  },
  genesis: {
    title: 'Genesis monitoring',
    intro:
      'Read-only monitoring for the Genesis NFT, presale and referral contracts. All values come from live chain reads. Values that have not loaded yet show as “—”.',
    notDeployed: 'Genesis contracts not deployed yet.',
    rows: {
      claimsOpen: 'Claims open',
      launched: 'Launched',
      nftPaused: 'Genesis NFT paused',
      presalePaused: 'Genesis presale paused',
      totalClaims: 'Total claims',
      totalAllocated: 'Total allocated',
      totalReleased: 'Total released',
      totalRaised: 'Total raised',
      totalReferrals: 'Total referrals',
      commissionsPaid: 'Commissions paid',
      schedules: 'Vesting schedules',
    },
    controls: {
      title: 'Genesis controls',
      intro:
        'Pause controls for the Genesis contracts. Owner-gated and rendered only when the contracts are deployed. The ReferralManager has no pause function by design: commissions must never be frozen.',
      pauseNft: 'Pause Genesis NFT',
      unpauseNft: 'Unpause Genesis NFT',
      pausePresale: 'Pause Genesis presale',
      unpausePresale: 'Unpause Genesis presale',
      multisigNote:
        'No multisig: the owner wallet is the sole owner of all contracts (decision D3, 28 November 2026). Contract ownership sits with the owner wallet.',
      hidden:
        'Only the owner wallet can pause the contracts (decision D3). Connect the owner wallet to see the Genesis controls. The admin wallet is the owner wallet (ADM-1, 30 November 2026), so connecting it shows the controls.',
      notDeployedNote: 'Genesis controls appear once the contracts are deployed.',
    },
  },
};

export const adminZh: typeof adminEn = {
  header: {
    eyebrow: '管理面板',
    titlePrefix: '运营管理，',
    titleHighlight: '而非后门',
    intro:
      '实时创世供应量、预售账目、推荐佣金、钱包活动、合约与安全状态、归属时间表及事件日志。管理控制已写入合约。普通用户无法使用其中任何一项，且本前端中没有任何一项依靠密码运行。',
  },
  restricted: {
    title: '受限区域',
    body: '本面板仅供项目管理员使用。敏感的资金库与所有权操作需要所有者钱包批准。本站任何地方都没有管理员密码，访问权限由授权钱包决定。合约已部署至 BSC 测试网。',
  },
  notConfigured: {
    title: '尚未配置管理员访问权限',
    body: '尚未配置管理员钱包地址（部署环境中的 VITE_ADMIN_ADDRESS 为空）。在设置之前，任何钱包都不会被视为管理员，本页所有控件保持禁用状态。',
  },
  recognised: {
    title: '已识别管理员钱包',
    body: '已连接钱包与配置的管理员地址一致。创世控件见下方创世部分。',
  },
  notAdmin: {
    title: '并非配置的管理员钱包',
    bodyConnected:
      '已连接钱包与配置的管理员地址不符。控件对非管理员钱包隐藏并保持禁用状态。',
    bodyNotConnected:
      '未连接管理员钱包。请连接配置的管理员钱包以查看管理会话。',
  },
  notDeployedBody:
    '合约已部署至 BSC 测试网。下方实时状态面板从链上读取实时数据；尚未加载的数值显示为“—”。归属时间表及事件日志本页尚未实时读取。实时状态见透明度页面。',
  session: {
    title: '会话',
    connectedWallet: '已连接钱包：',
    roleNotConfigured:
      '管理员角色：未配置，未设置管理员地址（VITE_ADMIN_ADDRESS）。',
    roleRecognised:
      '管理员角色：已识别的管理员钱包。',
    roleNotAdmin: '管理员角色：此钱包不是配置的管理员地址。',
    noWallet:
      '未连接钱包。管理功能需要连接授权钱包至 BSC 测试网。',
    contractsDeployed: '合约已部署：{value}。',
    yes: '是',
    no: '否',
  },
  liveStatus: {
    title: '实时状态',
    minted: '已铸造 NFT',
    presaleClaims: '预售申领',
    presaleAllocated: '预售已分配',
    presaleProceeds: '预售收入',
    presaleReserve: '预售剩余储备',
  },
  events: {
    title: '事件日志',
    body: '本页尚未索引任何事件。合约事件（铸造、预售申领、推荐佣金、归属释放及管理操作）已在链上发生；在此索引尚待完成。',
  },
  genesis: {
    title: '创世监控',
    intro: '创世 NFT、预售与推荐合约的只读监控。所有数值均来自链上实时读取；尚未加载的数值显示为“—”。',
    notDeployed: '创世合约尚未部署。',
    rows: {
      claimsOpen: '申领开放',
      launched: '已上线',
      nftPaused: '创世 NFT 已暂停',
      presalePaused: '创世预售已暂停',
      totalClaims: '申领总数',
      totalAllocated: '已分配总量',
      totalReleased: '已释放总量',
      totalRaised: '已筹集总量',
      totalReferrals: '推荐总数',
      commissionsPaid: '已支付佣金',
      schedules: '归属计划',
    },
    controls: {
      title: '创世控制',
      intro:
        '创世合约的暂停控制。仅限所有者使用，仅在合约部署后显示。ReferralManager 按设计没有暂停功能：佣金绝不能被冻结。',
      pauseNft: '暂停创世 NFT',
      unpauseNft: '恢复创世 NFT',
      pausePresale: '暂停创世预售',
      unpausePresale: '恢复创世预售',
      multisigNote: '无多签：所有者钱包是所有合约的唯一所有者（2026年11月28日 D3 决定）。合约所有权属于所有者钱包。',
      hidden:
        '仅所有者钱包可暂停合约（D3 决定）。请连接所有者钱包以查看创世控制。管理员钱包即所有者钱包（ADM-1，2026 年 11 月 30 日），因此连接它即可显示控制。',
      notDeployedNote: '创世控制将在合约部署后显示。',
    },
  },
};
