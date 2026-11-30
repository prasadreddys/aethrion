// Dictionary namespace for the Free Mint Tasks page (/free-mint-tasks).
// The four tasks are Follow, Like, Repost and Reply on X. Follow targets
// the @AethrionHQ profile; Like, Repost and Reply target the campaign
// post. The campaign post URL lives as a single constant in the page
// component (CAMPAIGN_POST_URL); it is currently the coming-soon post
// from 28 Nov 2026 (status 2126439455510962303) — confirm it is the
// right campaign post before sharing this page widely.
// The checklist is a local record only: it is stored in the visitor's
// own browser (localStorage) and is NOT verified on-chain or by the
// project. Claiming itself still happens on the Mint page, through the
// existing free-claim workflow.
export const freeMintTasksEn = {
  hero: {
    eyebrow: 'Free Mint Tasks',
    titleBefore: 'Four tasks.',
    titleAfter: 'One free Genesis Pass.',
    intro:
      'Complete the four tasks on X, then claim your free Genesis Pass on the Mint page. The checklist below is your own record, kept only in your browser. It is not verified on-chain or by the project.',
    postNote:
      'The Like, Repost and Reply tasks all target the campaign post linked below. Check that it is the right post before you start.',
  },
  tasks: {
    title: 'The four tasks',
    campaignPostLabel: 'Campaign post',
    markDone: 'Mark done',
    done: 'Done',
    follow: {
      title: 'Follow',
      body: 'Follow @AethrionHQ on X so you see launch announcements.',
      button: 'Open @AethrionHQ',
    },
    like: {
      title: 'Like',
      body: 'Like the campaign post on X.',
      button: 'Open the post',
    },
    repost: {
      title: 'Repost',
      body: 'Repost the campaign post on X.',
      button: 'Open the post',
    },
    reply: {
      title: 'Reply',
      body: 'Reply to the campaign post on X.',
      button: 'Open the post',
    },
  },
  eligibility: {
    title: 'Your free-mint eligibility',
    connect: 'Connect a wallet to check your free-mint eligibility.',
    loading: 'Reading your eligibility from the chain…',
    error: 'Your eligibility could not be read. The chain may be unreachable.',
    alreadyClaimed: 'This wallet has already claimed its free Genesis Pass.',
    available: 'This wallet has not claimed its free Genesis Pass yet.',
    remainingLabel: 'Genesis Passes remaining',
    totalLabel: 'Genesis Passes total',
    claimButton: 'Claim your free Genesis Pass',
    claimNote: 'Claiming happens on the Mint page, through the existing claim workflow.',
    soldOut: 'All 333 Genesis Passes have been claimed.',
  },
};

export const freeMintTasksZh: typeof freeMintTasksEn = {
  hero: {
    eyebrow: '免费铸造任务',
    titleBefore: '四项任务。',
    titleAfter: '一张免费创世通行证。',
    intro:
      '完成 X 上的四项任务，然后前往铸造页面领取免费创世通行证。下方的清单只是你自己的记录，仅保存在你的浏览器中，不会在链上或由项目方验证。',
    postNote: '点赞、转发和回复三项任务都指向下方链接的活动帖子。开始之前请确认这是正确的帖子。',
  },
  tasks: {
    title: '四项任务',
    campaignPostLabel: '活动帖子',
    markDone: '标记完成',
    done: '已完成',
    follow: {
      title: '关注',
      body: '在 X 上关注 @AethrionHQ，及时收到上线公告。',
      button: '打开 @AethrionHQ',
    },
    like: {
      title: '点赞',
      body: '为活动帖子点赞。',
      button: '打开帖子',
    },
    repost: {
      title: '转发',
      body: '转发活动帖子。',
      button: '打开帖子',
    },
    reply: {
      title: '回复',
      body: '回复活动帖子。',
      button: '打开帖子',
    },
  },
  eligibility: {
    title: '你的免费铸造资格',
    connect: '连接钱包以查看你的免费铸造资格。',
    loading: '正在从链上读取你的资格…',
    error: '无法读取你的资格。链可能暂时无法访问。',
    alreadyClaimed: '此钱包已领取过免费创世通行证。',
    available: '此钱包尚未领取免费创世通行证。',
    remainingLabel: '剩余创世通行证',
    totalLabel: '创世通行证总数',
    claimButton: '领取你的免费创世通行证',
    claimNote: '领取在铸造页面进行，走现有的领取流程。',
    soldOut: '333 张创世通行证已全部被领取。',
  },
};
