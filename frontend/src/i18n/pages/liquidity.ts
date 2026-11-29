// Dictionary namespace for the Liquidity dashboard. No pool exists
// in Phase 2: every pool figure is an explicit "not deployed" state,
// never a fabricated reserve.
export const liquidityEn = {
  hero: {
    eyebrow: 'Liquidity Dashboard',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Liquidity.',
    titleAfter: '100,000,000 $AETHR, deployed with discipline.',
    intro:
      'The liquidity allocation is 100,000,000 $AETHR. The initial planning budget is up to 20,000,000; 80,000,000 stays in reserve. No pool exists yet.',
  },
  state: {
    title: 'Pool state',
    noPool: 'No liquidity pool is deployed.',
    body: 'No DEX pool, no LP position and no starting price exist. The decided plan (28 November 2026): PancakeSwap V2, AETHR/WBNB, 20,000,000 $AETHR + 6 BNB at 0.0000003 BNB per AETHR, the public sale price, created at launch from the BNB actually collected. If less than 6 BNB was collected, the token side scales down at the same price. Further releases need owner approval, and LP positions are locked for 12 months with public unlock information. At that size a 0.1 BNB buy moves the price about 1.6%, a 0.5 BNB buy about 7.7%, a 1 BNB buy about 14.3%.',
  },
  allocation: {
    title: 'Allocation',
    rows: [
      { label: 'Total liquidity allocation', value: '100,000,000 $AETHR' },
      { label: 'Initial planning budget', value: 'Up to 20,000,000 $AETHR' },
      { label: 'Reserve', value: '80,000,000 $AETHR' },
    ],
  },
  rules: {
    title: 'Rules',
    items: [
      'No fabricated starting price.',
      'No artificial volume.',
      'No guaranteed returns.',
      'Transparent DEX pool information once a pool exists.',
      'LP locking with public unlock information.',
      'Owner approval for additional liquidity releases.',
    ],
  },
};

export const liquidityZh: typeof liquidityEn = {
  hero: {
    eyebrow: '流动性仪表盘',
    alt: 'AETHRION 盾徽',
    titleBefore: '流动性。',
    titleAfter: '100,000,000 枚 $AETHR，审慎部署。',
    intro:
      '流动性分配为 100,000,000 枚 $AETHR。初始计划预算最多 20,000,000 枚，80,000,000 枚作为储备。目前尚无流动性池。',
  },
  state: {
    title: '池状态',
    noPool: '尚未部署流动性池。',
    body: '不存在 DEX 池、LP 头寸与起始价格。已定计划（2026 年 11 月 28 日）：PancakeSwap V2，AETHR/WBNB，20,000,000 枚 $AETHR + 6 枚 BNB，价格为公开销售价 0.0000003 BNB / 枚，于上线时以实际募集的 BNB 创建。若募集不足 6 枚 BNB，代币数量按同价相应减少。进一步释放需所有者批准，LP 头寸锁定 12 个月并公开解锁信息。按此规模，0.1 枚 BNB 的买入约推动价格 1.6%，0.5 枚约 7.7%，1 枚约 14.3%。',
  },
  allocation: {
    title: '分配',
    rows: [
      { label: '流动性总分配', value: '100,000,000 $AETHR' },
      { label: '初始计划预算', value: '最多 20,000,000 $AETHR' },
      { label: '储备', value: '80,000,000 $AETHR' },
    ],
  },
  rules: {
    title: '规则',
    items: [
      '不伪造起始价格。',
      '不制造虚假交易量。',
      '不承诺任何回报。',
      '流动性池一旦存在，即公开其 DEX 池信息。',
      'LP 锁定并公开解锁信息。',
      '追加流动性释放需所有者批准。',
    ],
  },
};
