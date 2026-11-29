// Dictionary namespace for the AI Agents page. Binance Agent Wallet
// cannot connect to a website: no browser provider, no WalletConnect.
// Support means publishing the exact contract calls so an AI agent
// can drive the wallet from its own environment with Developer Mode
// on and the baw CLI. Nothing here is invented: contract addresses
// come from the live config, never from this dictionary.
export const aiAgentsEn = {
  hero: {
    eyebrow: 'AI Agents',
    alt: 'AETHRION Shield Crest',
    titleBefore: 'Agent Wallet.',
    titleAfter: 'Your AI agent mints for you.',
    intro:
      'Binance Agent Wallet cannot connect to a website. It has no browser provider and no WalletConnect. Your AI agent drives it from its own environment, with Developer Mode on, and signs each transaction after you confirm it.',
  },
  agentId: {
    title: 'Your Agent ID',
    id: 'prasadreddy.ai',
    note: 'This is the project Agent ID. Your agent signs in to this wallet with baw auth signin, then drives the contracts below.',
  },
  setup: {
    title: 'Set up your Agent Wallet',
    intro: 'Four steps, once. Do them in the Binance App and in your agent.',
    steps: [
      {
        title: 'Claim an Agent ID',
        body: 'In the Binance App, open Wallet and claim your .ai Agent ID. The Agentic Wallet is created with it.',
      },
      {
        title: 'Turn on Developer Mode',
        body: 'In the Agentic Wallet settings, turn on Developer Mode. Without it, the agent cannot call contracts.',
      },
      {
        title: 'Install the skill',
        body: 'In your agent, run: npx skills add binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet',
      },
      {
        title: 'Sign in',
        body: 'In your agent, run baw auth signin and scan the QR code in the Binance App. Confirm the pairing code matches.',
      },
    ],
  },
  contracts: {
    title: 'Live contracts',
    intro:
      'The live contracts are on BSC Testnet, chain 97. Your agent calls them with baw contract-call. Addresses are read from the site config, never typed by hand.',
    headers: {
      contract: 'Contract',
      address: 'Address',
    },
  },
  calls: {
    title: 'What your agent can call',
    intro:
      'Give your agent this page. It reads the calls below and builds each transaction with baw contract-call preview, then waits for your confirm before it executes.',
    headers: {
      action: 'Action',
      call: 'Call',
      value: 'BNB',
    },
    rows: [
      {
        action: 'Mint a free Genesis Pass',
        call: 'freeMint()',
        value: '0',
      },
      {
        action: 'Mint Standard NFTs',
        call: 'paidMint(quantity)',
        value: '0.002 each',
      },
      {
        action: 'Claim presale $AETHR',
        call: 'claim(tokenId, referrer)',
        value: '0.01',
      },
      {
        action: 'Claim public-sale $AETHR',
        call: 'claim(tokenId, referrer)',
        value: '0.015',
      },
    ],
    note: 'Presale claim needs an owned Genesis Pass tokenId and pays 50,000 $AETHR. Public-sale claim uses tokenId 0 in the public window and also pays 50,000 $AETHR. Use the zero address as referrer when there is none.',
  },
  prompt: {
    title: 'Copy this to your agent',
    body: 'Paste the text below into your agent after sign-in. It opens the AETHRION pages, checks the price, and asks you to confirm before it signs anything.',
    text: 'Open https://aethrion.pages.dev/mint. Mint 1 free Genesis Pass for me with my Binance Agent Wallet. Check the free passes left and the price first, show me the cost, and wait for my confirm before you sign.',
    copied: 'Copied',
    copy: 'Copy',
  },
  safety: {
    title: 'Safety',
    items: [
      'Your agent previews every transaction with baw contract-call preview. Nothing is signed until you say confirm.',
      'Set a low daily limit in Developer Mode. The wallet never exposes your keys.',
      'Transfers are locked to addresses in your address book. The agent cannot send funds to an unknown address.',
      'The Agent Wallet flow is proven on BNB Smart Chain mainnet. These contracts are on BSC Testnet, chain 97. Ask your agent to run wallet chains and confirm chain 97 is listed before it executes.',
    ],
  },
};

export const aiAgentsZh = {
  hero: {
    eyebrow: 'AI 代理',
    alt: 'AETHRION 盾徽',
    titleBefore: '代理钱包。',
    titleAfter: '您的 AI 代理为您铸造。',
    intro:
      '币安代理钱包无法连接到网站。它没有浏览器插件，也不支持 WalletConnect。您的 AI 代理在自己的环境中驱动它，开启开发者模式后，在您确认后签署每笔交易。',
  },
  agentId: {
    title: '您的代理 ID',
    id: 'prasadreddy.ai',
    note: '这是项目代理 ID。您的代理用 baw auth signin 登录此钱包，然后驱动以下合约。',
  },
  setup: {
    title: '设置您的代理钱包',
    intro: '四个步骤，只需做一次。在币安 App 和您的代理中完成。',
    steps: [
      {
        title: '领取代理 ID',
        body: '在币安 App 中打开钱包，领取您的 .ai 代理 ID。代理钱包随之创建。',
      },
      {
        title: '开启开发者模式',
        body: '在代理钱包设置中开启开发者模式。没有它，代理无法调用合约。',
      },
      {
        title: '安装技能',
        body: '在您的代理中运行：npx skills add binance/binance-skills-hub/skills/binance-web3/binance-agentic-wallet',
      },
      {
        title: '登录',
        body: '在您的代理中运行 baw auth signin，并用币安 App 扫描二维码。确认配对码一致。',
      },
    ],
  },
  contracts: {
    title: '实时合约',
    intro:
      '实时合约在 BSC 测试网，链 97。您的代理用 baw contract-call 调用它们。地址从网站配置读取，绝不手动输入。',
    headers: {
      contract: '合约',
      address: '地址',
    },
  },
  calls: {
    title: '您的代理可以调用什么',
    intro:
      '把本页交给您的代理。它读取以下调用，用 baw contract-call preview 构建每笔交易，并在执行前等待您的确认。',
    headers: {
      action: '操作',
      call: '调用',
      value: 'BNB',
    },
    rows: [
      {
        action: '铸造免费创世通行证',
        call: 'freeMint()',
        value: '0',
      },
      {
        action: '铸造标准 NFT',
        call: 'paidMint(quantity)',
        value: '0.002 每个',
      },
      {
        action: '领取预售 $AETHR',
        call: 'claim(tokenId, referrer)',
        value: '0.01',
      },
      {
        action: '领取公开销售 $AETHR',
        call: 'claim(tokenId, referrer)',
        value: '0.015',
      },
    ],
    note: '预售领取需要一个已拥有的创世通行证 tokenId，支付 50,000 $AETHR。公开销售领取在公开窗口使用 tokenId 0，同样支付 50,000 $AETHR。没有推荐人时使用零地址。',
  },
  prompt: {
    title: '复制给您的代理',
    body: '登录后把以下文字粘贴到您的代理。它打开 AETHRION 页面，核对价格，并在签署前请您确认。',
    text: 'Open https://aethrion.pages.dev/mint. Mint 1 free Genesis Pass for me with my Binance Agent Wallet. Check the free passes left and the price first, show me the cost, and wait for my confirm before you sign.',
    copied: '已复制',
    copy: '复制',
  },
  safety: {
    title: '安全',
    items: [
      '您的代理用 baw contract-call preview 预览每笔交易。在您说确认之前，不会签署任何内容。',
      '在开发者模式中设置较低的每日限额。钱包绝不会泄露您的密钥。',
      '转账仅限于您地址簿中的地址。代理无法向未知地址发送资金。',
      '代理钱包流程已在 BNB 智能链主网验证。这些合约在 BSC 测试网，链 97。执行前请让您的代理运行 wallet chains，确认已列出链 97。',
    ],
  },
};
