// Dictionary namespace for the Home page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Gallery token names, museum numbers, URLs, chain names/IDs and code
// identifiers stay in English by design and are not in this file.
export const homeEn = {
  hero: {
    crestAlt: 'AETHRION Shield Crest',
    subtitle: 'One digital civilization. A new economic ecosystem.',
    description:
      '50,000 Genesis NFTs on BNB Smart Chain. A fixed supply of 1,000,000,000 AETHRION tokens. 333 free Genesis Passes, one per wallet. Each Pass unlocks the exclusive token presale.',
    closing: 'One identity. One ecosystem. One Genesis.',
    stats: {
      identities: { label: 'Genesis NFTs', sub: 'Fixed supply' },
      supply: { label: '$AETHR supply', sub: 'Fixed, 18 decimals' },
      freeMints: { label: 'Genesis Passes', sub: 'Free, 1 per wallet' },
      milestones: {
        label: 'Milestones complete',
        value: '{done} of {total}',
        sub: 'Live on BSC Testnet',
      },
    },
    launchStatus:
      'Launch status: contracts deployed and verified on BSC Testnet. Testnet first; mainnet needs separate approval.',
  },
  principles: {
    title: 'Six principles',
    intro:
      'The protocol is built on six principles. They are the design of the system, not a report of its current state. Ownership verification and the open marketplace activate after the mint and presale close.',
  },
  activity: {
    eyebrow: 'On-chain activity',
    title: 'The latest from the chain',
    intro:
      'Mints, presale purchases and marketplace trades will stream here as they happen.',
    emptyTitle: 'Activity feed not built yet',
    emptyBody:
      'The feed that lists mints, presale purchases and marketplace trades is not built yet. Until then, the Transparency page shows live contract state and transaction links.',
    openFeed: 'Open the full activity feed →',
  },
  collection: {
    eyebrow: 'Collection overview',
    title: '50,000 Genesis NFTs',
    intro:
      'One collection, two ways in. The first 333 NFTs are free Genesis Passes, one per wallet. The remaining 49,667 are Standard NFTs at 0.002 BNB each. Free and paid count toward the same 25-per-wallet cap.',
    stats: {
      totalSupply: {
        label: 'Total supply',
        sub: 'Fixed. No more can be minted.',
      },
      freeAllocation: { label: 'Genesis Passes', sub: 'Free, 1 per wallet' },
      paidAllocation: {
        label: 'Standard NFTs',
        sub: '0.002 BNB each',
      },
      walletCap: {
        label: 'Per wallet',
        sub: 'Max 25 NFTs, free and paid combined',
      },
    },
    notDeployedBody:
      'Minting is live on BSC Testnet. The figures above are the Genesis plan: 50,000 NFTs in total. Live supply reads are on the Mint and Transparency pages.',
  },
  token: {
    eyebrow: 'Token',
    title: '$AETHR token',
    intro:
      'Fixed supply. No owner mint beyond the allocation. The presale reserve holds 50,000,000 $AETHR. At most 16,650,000 go to the 333 claims, and the remaining 33,350,000 are the public sale at 0.015 BNB per 50,000 $AETHR.',
    stats: {
      totalSupply: { label: 'Total supply', sub: 'Fixed, 18 decimals' },
      presaleReserve: { label: 'Presale reserve', sub: 'Set aside for the presale' },
      maxAllocation: {
        label: 'Max presale allocation',
        sub: '16,650,000 across 333 claims',
      },
      referral: {
        label: 'Referral commission',
        sub: '10% in BNB, on successful presale purchases',
      },
    },
    readTokenomics: 'Read the full tokenomics →',
  },
  launch: {
    eyebrow: 'Launch status',
    title: 'Where the project stands',
    intro:
      '{done} of {total} milestones are complete. Contracts are live on BSC Testnet, and mainnet stays locked behind the user\u2019s explicit approval.',
    fullRoadmap: 'Full roadmap →',
  },
};

export const homeZh: typeof homeEn = {
  hero: {
    crestAlt: 'AETHRION 盾徽',
    subtitle: '一个数字文明，一个全新经济生态系统。',
    description:
      '50,000 个创世 NFT，基于 BNB 智能链。1,000,000,000 枚 AETHRION 代币，固定供应。333 个免费创世通行证，每个钱包 1 个，每个通行证解锁专属代币预售。',
    closing: '一个身份。一个生态系统。一个创世。',
    stats: {
      identities: { label: '创世 NFT', sub: '总量固定' },
      supply: { label: '$AETHR 总量', sub: '固定总量，18 位小数' },
      freeMints: { label: '创世通行证', sub: '免费，每个钱包 1 个' },
      milestones: {
        label: '已完成里程碑',
        value: '{done} / {total}',
        sub: '已在 BSC 测试网运行',
      },
    },
    launchStatus:
      '上线状态：合约已部署至 BSC 测试网并完成验证。测试网优先；主网需另行批准。',
  },
  principles: {
    title: '六大原则',
    intro:
      '协议建立在六大原则之上。它们是系统的设计，而非现状报告——所有权验证与开放市场将在铸造与预售结束后启用。',
  },
  activity: {
    eyebrow: '链上活动',
    title: '链上最新动态',
    intro: '铸造、预售购买与市场交易发生时，将实时显示于此。',
    emptyTitle: '活动动态尚未搭建',
    emptyBody:
      '列出铸造、预售购买与市场交易的动态尚未搭建。在此之前，透明度页面展示实时合约状态与交易链接。',
    openFeed: '打开完整活动动态 →',
  },
  collection: {
    eyebrow: '系列概览',
    title: '50,000 个创世 NFT',
    intro:
      '一个系列，两种参与方式。前 333 个 NFT 为免费创世通行证，每个钱包 1 个。其余 49,667 个为标准 NFT，每个 0.002 BNB。免费与付费合计，每个钱包最多 25 个。',
    stats: {
      totalSupply: {
        label: '总供应量',
        sub: '固定总量，无法增发。',
      },
      freeAllocation: { label: '创世通行证', sub: '免费，每个钱包 1 个' },
      paidAllocation: {
        label: '标准 NFT',
        sub: '每个 0.002 BNB',
      },
      walletCap: {
        label: '每钱包上限',
        sub: '免费与付费合计，最多 25 个',
      },
    },
    notDeployedBody:
      '铸造已在 BSC 测试网上线。上述数据为创世计划：总计 50,000 个 NFT。实时供应数据见铸造与透明度页面。',
  },
  token: {
    eyebrow: '代币',
    title: '$AETHR 代币',
    intro:
      '总量固定。除分配额度外，合约所有者无法增发。预售储备为 50,000,000 枚 $AETHR。333 次申领最多分配 16,650,000 枚，其余 33,350,000 枚为公开销售，每次 0.015 BNB 兑换 50,000 枚 $AETHR。',
    stats: {
      totalSupply: { label: '总供应量', sub: '固定总量，18 位小数' },
      presaleReserve: { label: '预售储备', sub: '为预售预留' },
      maxAllocation: {
        label: '预售最高分配',
        sub: '333 次申领合计 16,650,000 枚',
      },
      referral: {
        label: '推荐佣金',
        sub: '成功预售购买的 10%，以 BNB 支付',
      },
    },
    readTokenomics: '阅读完整代币经济学 →',
  },
  launch: {
    eyebrow: '上线状态',
    title: '项目进展',
    intro:
      '已完成 {done}/{total} 个里程碑。合约已在 BSC 测试网运行，主网仍需用户明确批准后方可解锁。',
    fullRoadmap: '完整路线图 →',
  },
};
