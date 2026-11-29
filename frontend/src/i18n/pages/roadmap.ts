// Dictionary namespace for the Roadmap page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
export const roadmapEn = {
  hero: {
    eyebrow: 'Civilization Timeline',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'The road from',
    titleAccent: 'origin',
    titleAfter: 'to the city',
    intro:
      'Five chapters, thirteen milestones. Each milestone carries a verified completion status. Completed means built and checked, not promised. Pending means not started. Locked means it needs the user\u2019s explicit approval at the time.',
  },
  stats: {
    originLabel: 'Origin',
    originValue: 'Time 0',
    originSub: 'The first sketch',
    milestonesLabel: 'Milestones complete',
    milestonesValue: '{done} of {total}',
    milestonesSub: '{pending} pending \u00b7 {locked} locked',
    chaptersLabel: 'Chapters',
    chaptersValue: 'Five',
    chaptersSub: 'Genesis to Civilization',
    destinationLabel: 'Destination',
    destinationValue: 'The city',
    destinationSub: 'Mainnet, open economy',
  },
  progress: {
    origin: 'Origin \u2014 Time 0',
    text: '{done} of {total} milestones complete',
    destination: 'Destination \u2014 The city',
  },
  chapters: {
    genesis: {
      name: 'Genesis',
      tagline: 'From the first sketch to the finished collection.',
    },
    foundation: {
      name: 'Foundation',
      tagline: 'The contracts, the website, and the content layer.',
    },
    genesisBuild: {
      name: 'Genesis build',
      tagline: 'The new collection, the claim presale, and the referral system.',
    },
    launch: {
      name: 'Launch',
      tagline: 'Testnet first, then the mint and presale open.',
    },
    civilization: {
      name: 'Civilization',
      tagline: 'Mainnet, the open marketplace, and the economy in the open.',
    },
  },
  chapterLabel: 'Chapter {numeral}',
  chapterComplete: '{done}/{total} complete',
  lockedNeedsApproval: 'Locked — needs approval',
  disclaimer:
    'A full functional audit was completed on 26 Nov 2026. No independent external audit exists yet, and nothing on this site is marketed as audited. No exchange listing or partnership is claimed. This site uses an animated canvas hero instead of a video, and claims no video. No launch dates are shown because none are set.',
};

export const roadmapZh: typeof roadmapEn = {
  hero: {
    eyebrow: '文明时间线',
    alt: 'AETHRION 盾徽',
    titleBefore: '从',
    titleAccent: '起源',
    titleAfter: '通往城市之路',
    intro:
      '共五章，十三个里程碑。每个里程碑都有经过验证的完成状态。“已完成”表示已建成并核查，而非仅是承诺。“待处理”表示尚未开始。“未解锁”表示届时需要用户明确批准。',
  },
  stats: {
    originLabel: '起点',
    originValue: '时间 0',
    originSub: '最初的草图',
    milestonesLabel: '已完成里程碑',
    milestonesValue: '{done} / {total}',
    milestonesSub: '{pending} 个待处理 \u00b7 {locked} 个未解锁',
    chaptersLabel: '章节',
    chaptersValue: '五',
    chaptersSub: '从创世到文明',
    destinationLabel: '终点',
    destinationValue: '城市',
    destinationSub: '主网，开放经济',
  },
  progress: {
    origin: '起点 \u2014 时间 0',
    text: '{done} / {total} 个里程碑已完成',
    destination: '终点 \u2014 城市',
  },
  chapters: {
    genesis: {
      name: '创世',
      tagline: '从最初的草图，到完整的收藏系列。',
    },
    foundation: {
      name: '奠基',
      tagline: '合约、网站与内容层。',
    },
    genesisBuild: {
      name: '创世建设',
      tagline: '新收藏系列、申领预售与推荐系统。',
    },
    launch: {
      name: '启动',
      tagline: '先上测试网，随后开放铸造与预售。',
    },
    civilization: {
      name: '文明',
      tagline: '主网、开放市场与公开经济。',
    },
  },
  chapterLabel: '第 {numeral} 章',
  chapterComplete: '{done}/{total} 已完成',
  lockedNeedsApproval: '未解锁，需批准',
  disclaimer:
    '完整功能审计已于 2026 年 11 月 26 日完成。目前尚无独立外部审计，本网站未将任何内容宣传为已审计，也未宣称有任何交易所上线或合作关系。本网站改用动画画布主视觉，而非视频，且未宣称拥有视频。未显示上线日期，因为尚未确定任何日期。',
};
