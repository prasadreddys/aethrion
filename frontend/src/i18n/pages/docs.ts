// Dictionary namespace for the Docs page. Filled in by the i18n pass:
// every user-visible string on the page lives here in both languages.
// Code identifiers, contract names, file names, URLs, chain names/IDs and
// all numbers stay unchanged in both languages. Arabic numerals are kept
// in Chinese too. `status` values are keys ('repository' | 'onSite' |
// 'comingSoon'), rendered through the `status` labels below.
export const docsEn = {
  hero: {
    eyebrow: 'The Archive',
    titlePrefix: 'The AETHRION ',
    titleAccent: 'archive',
    leadIn: 'The complete knowledge library of the Genesis Protocol.',
    body: 'Explore the technical specification, smart contracts, token economics, documentation, user guides, and governance framework.',
    principles: [
      'Every document has a defined place. Every published detail follows the official project specification.',
      'No fabricated documentation. No undocumented claims. No information presented as verified without evidence.',
    ],
    closing: 'One protocol. One documented source of truth.',
    number: 'N° 09',
    alt: 'AETHRION Shield Crest',
  },
  stats: {
    wings: { label: 'Wings', sub: 'Sections of the archive' },
    entries: { label: 'Entries', sub: 'Documents and guides' },
    contracts: { label: 'Contracts', sub: 'Deployed on BNB Smart Chain Mainnet' },
    questions: { label: 'Questions', sub: 'Answered below' },
  },
  deployedTitle: 'Deployed on BNB Smart Chain Mainnet',
  notDeployedBody:
    'Seven Genesis contracts are deployed on BNB Smart Chain Mainnet (chain 56). All seven are verified on Sourcify, and 273 Foundry tests pass (2 December 2026). No independent audit exists, and none is claimed.',
  search: {
    label: 'Search the archive',
    placeholder:
      'Search the archive — try “presale”, “royalty” or “vesting”…',
  },
  sidebar: {
    index: 'Index',
    register: 'Contract register',
    questions: 'Questions',
    note: 'Repository documents live in the project repo; site entries open the page where the topic is covered. Anything not written yet is marked Coming soon, never filled in.',
  },
  wingLabel: 'Wing {numeral}',
  entryCountOne: '{count} entry',
  entryCountOther: '{count} entries',
  status: {
    repository: 'Repository document',
    onSite: 'On this site',
    comingSoon: 'Coming soon',
  },
  empty: 'Nothing in the archive matches “{query}”. Try another term.',
  wings: [
    {
      numeral: 'I',
      name: 'Architecture & Specification',
      tagline: 'The core document of the project.',
      entries: [
        {
          title: 'Architecture and Technical Specification',
          desc: 'System overview, tokenomics, NFT collection, the seven Genesis smart contracts, mint and presale flows, website plan, security model, test plan and deployment plan. Economics verified by computation.',
          status: 'repository',
        },
        {
          title: 'Whitepaper',
          desc: 'A standalone whitepaper has not been published yet. The architecture specification above is the project’s core document until then.',
          status: 'comingSoon',
        },
      ],
    },
    {
      numeral: 'II',
      name: 'Smart Contracts',
      tagline: 'Seven modules, deployed on BNB Smart Chain Mainnet.',
      entries: [
        {
          title: 'The seven Genesis contracts',
          desc: 'AethrionToken, AethrionGenesisNFT, GenesisPresale, PublicSale, ReferralManager, VestingTreasury, Marketplace. OpenZeppelin libraries, reentrancy guards, role-based access control. ABIs are compiled from the contract output, never hand-written.',
          status: 'onSite',
          to: '#register',
          linkLabel: 'See the contract register below',
        },
        {
          title: 'Tests — 273 Foundry tests, all passing',
          desc: 'Genesis mint limits, presale caps, referral rules, release accounting and vesting schedules. Static analysis ran during the 26 Nov 2026 review; findings were triaged. An independent audit is still to come; nothing is marketed as audited.',
          status: 'onSite',
          to: '/transparency',
          linkLabel: 'See security',
        },
      ],
    },
    {
      numeral: 'III',
      name: 'Artwork & Collection',
      tagline: 'No artwork published yet.',
      entries: [
        {
          title: 'Genesis artwork',
          desc: 'All 50,000 Genesis artwork images and metadata files are published to Cloudflare R2, with trait data in the metadata. The collection uses R2 for metadata, not IPFS.',
          status: 'comingSoon',
        },
      ],
    },
    {
      numeral: 'IV',
      name: 'Token Economics',
      tagline: 'Fixed supply, verified allocation, claim-based presale.',
      entries: [
        {
          title: 'Allocation mathematics',
          desc: '1,000,000,000 fixed supply across nine allocations: public sale 50,000,000; liquidity 100,000,000; ecosystem and builder grants 200,000,000; treasury and operations 120,000,000; team and contributors 100,000,000; marketing and partnerships 50,000,000; community and Genesis rewards 150,000,000; protocol utility and adoption 150,000,000; strategic reserve 80,000,000.',
          status: 'onSite',
          to: '/tokenomics',
          linkLabel: 'Open tokenomics',
        },
        {
          title: 'Presale terms',
          desc: 'One Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR. Maximum 333 claims, 16,650,000 tokens. The 33,350,000 remainder is the public sale: 667 claims at 0.015 BNB per 50,000 $AETHR, Standard holders first in a priority window.',
          status: 'onSite',
          to: '/presale',
          linkLabel: 'Open the presale page',
        },
      ],
    },
    {
      numeral: 'V',
      name: 'Getting Started',
      tagline: 'Three guides for using the site.',
      entries: [
        {
          title: 'Connect your wallet',
          desc: 'Use the Connect button in the header. MetaMask and Trust Wallet work through injected connection. WalletConnect needs a project ID configured by the site operator. After connecting, check you are on BNB Smart Chain Mainnet (chain 56) and switch networks if the site asks you to.',
          status: 'onSite',
        },
        {
          title: 'Claim a free Genesis Pass',
          desc: 'Open the Mint page, connect your wallet, and claim your free Genesis Pass. One free Pass per wallet. A Pass unlocks the presale; it pays no token reward. You only pay gas.',
          status: 'onSite',
        },
        {
          title: 'Claim in the presale',
          desc: 'Hold an unused Genesis Pass, then claim on the Presale page. One claim costs exactly 0.01 BNB and allocates 50,000 $AETHR. Claims are recorded on-chain.',
          status: 'onSite',
          to: '/presale',
          linkLabel: 'Open the presale page',
        },
      ],
    },
    {
      numeral: 'VI',
      name: 'Governance & Security',
      tagline: 'Who controls what, and what is not claimed.',
      entries: [
        {
          title: 'Treasury and owner wallet',
          desc: 'Treasury custody sits with the owner wallet, the sole owner of all contracts (decision D3, 28 November 2026); no multisig is planned. Team vesting: 12-month cliff, then 36-month linear release; all 7 schedules are defined (decision D4) and will be created on-chain by the admin wallet.',
          status: 'onSite',
          to: '/transparency',
          linkLabel: 'See vesting and treasury',
        },
        {
          title: 'Security model',
          desc: 'Checks-effects-interactions, safe arithmetic, input validation, supply and wallet-limit enforcement, duplicate claim protection, emergency pause. No private keys in frontend code; no secret admin password in frontend source.',
          status: 'onSite',
          to: '/transparency',
          linkLabel: 'See security',
        },
        {
          title: 'Independent audit',
          desc: 'No independent audit exists yet. Static analysis ran during the 26 Nov 2026 review and its findings were triaged. Nothing on this site is marketed as audited.',
          status: 'comingSoon',
        },
      ],
    },
  ],
  register: {
    title: 'Contract register',
    meta: '7 contracts · Deployed on BNB Smart Chain Mainnet',
    intro:
      'Every Genesis contract, with its role quoted from the source. All seven are deployed on BNB Smart Chain Mainnet (chain 56) and verified on Sourcify. Addresses link to BscScan.',
    tableContract: 'Contract',
    tableRole: 'Role',
    tableStatus: 'Status',
    deployed: 'Deployed on BNB Smart Chain Mainnet',
    sourceTitle: 'From the source',
    sourceBody:
      'The claim terms and collection limits, exactly as written in the contract code — not restated for the page.',
  },
  contracts: [
    {
      name: 'AethrionToken',
      file: 'AethrionToken.sol',
      address: '0x9648239F768B2A02495d5180E7733aAa0Fe33ffE',
      role: 'ERC-20, fixed 1,000,000,000 supply minted once at deployment. No owner mint function, no hidden minting.',
    },
    {
      name: 'AethrionGenesisNFT',
      file: 'AethrionGenesisNFT.sol',
      address: '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e',
      role: 'ERC-721 collection, maximum supply 50,000: 333 Genesis Passes (free, 1 per wallet) and 49,667 Standard NFTs at 0.002 BNB each. Combined cap 25 per wallet. EIP-2981 royalty, 5% by default.',
    },
    {
      name: 'GenesisPresale',
      file: 'GenesisPresale.sol',
      address: '0x73DE99AF92fA37e7f8f639d05F53bF9D9EDAcE85',
      role: 'Claim-based presale: only Genesis Pass holders qualify. One unused Genesis Pass equals one claim: exactly 0.01 BNB for 50,000 $AETHR. 100% release at launch. Maximum 333 claims, 16,650,000 tokens.',
    },
    {
      name: 'PublicSale',
      file: 'PublicSale.sol',
      address: '0x19b684E6Ff31DA3ade474C63489EffcBdB0a46D0',
      role: 'Claim-based public sale: 667 claims at 0.015 BNB per 50,000 $AETHR, one per wallet. Standard holders first in a priority window proven by an owned Standard token ID. 100% release at launch.',
    },
    {
      name: 'ReferralManager',
      file: 'ReferralManager.sol',
      address: '0xB3933a90e0500613d68e8513d3a1247E8dACCBD2',
      role: 'Referral commissions: 10% in BNB per successful claim on either sale. 0.001 BNB (presale) or 0.0015 BNB (public sale) to the referrer. Withdrawable by the referrer at any time.',
    },
    {
      name: 'VestingTreasury',
      file: 'VestingTreasury.sol',
      address: '0xBC8ac1c5b4d311A124B0889829FC554fFb183321',
      role: 'Vesting treasury: 7 schedules, 850,000,000 $AETHR (team 100M, ecosystem 200M, treasury 120M, marketing 50M, community 150M, protocol 150M, strategic 80M), all starting 2 Dec 2026.',
    },
    {
      name: 'Marketplace',
      file: 'Marketplace.sol',
      address: '0x78DC5f64763b349493D799e80fD7C40f864b5464',
      role: 'NFT marketplace: buy and sell Genesis NFTs for BNB. 2.5% marketplace fee plus the EIP-2981 royalty (5% by default). Activation gate: trading opens after the owner closes the mint and presale and activates it.',
    },
  ],
  faq: {
    title: 'Frequently asked questions',
    count: '{count} questions',
  },
  faqs: [
    {
      q: 'What is AETHRION?',
      a: 'A premium NFT and token ecosystem on BNB Smart Chain. 50,000 Genesis NFTs, a fixed 1,000,000,000 $AETHR token supply, and a claim-based presale for Genesis Pass holders. No automatic token rewards.',
    },
    {
      q: 'How many NFTs can I mint?',
      a: 'One free Genesis Pass per wallet, and up to 25 NFTs per wallet in total. Standard NFTs cost 0.002 BNB each. Free and paid count toward the same 25 cap.',
    },
    {
      q: 'Do mints pay token rewards?',
      a: 'No. Minting pays no token rewards. The only way to receive $AETHR is the presale: one Genesis Pass equals one claim of 50,000 $AETHR for 0.01 BNB.',
    },
    {
      q: 'When does the presale start?',
      a: 'The presale contract is deployed on BNB Smart Chain Mainnet and has launched. The terms are fixed: one Genesis Pass equals one claim, exactly 0.01 BNB for 50,000 $AETHR, maximum 333 claims and 16,650,000 tokens. Whether claims are open right now is shown live on the Presale page.',
    },
    {
      q: 'How do referrals work?',
      a: 'Referrers earn 10% in BNB on each successful claim on either sale: 0.001 BNB per presale claim (0.009 BNB to the project) and 0.0015 BNB per public sale claim (0.0135 BNB to the project). The referrer withdraws from the ReferralManager contract at any time.',
    },
    {
      q: 'Which network do I use?',
      a: 'BNB Smart Chain Mainnet (chain 56). Mainnet is live since 2 Dec 2026.',
    },
    {
      q: 'Is AETHRION audited?',
      a: 'No. The contract test suite has 273 Foundry tests, all passing, but no independent audit exists yet and none is claimed.',
    },
    {
      q: 'Where is the Genesis artwork?',
      a: 'No Genesis artwork has been published yet.',
    },
  ],
};

export const docsZh: typeof docsEn = {
  hero: {
    eyebrow: '档案馆',
    titlePrefix: 'AETHRION ',
    titleAccent: '档案馆',
    leadIn: '创世协议的完整知识库。',
    body: '探索技术规范、智能合约、代币经济学、文档、用户指南与治理框架。',
    principles: [
      '每份文档都有其明确位置。每项已发布细节均遵循官方项目规范。',
      '没有伪造的文档。没有未记录的声明。没有未经证实却被呈现为已验证的信息。',
    ],
    closing: '一个协议。一份有记录的真相之源。',
    number: 'N° 09',
    alt: 'AETHRION 盾徽',
  },
  stats: {
    wings: { label: '分区', sub: '档案的分区' },
    entries: { label: '条目', sub: '文档与指南' },
    contracts: { label: '合约', sub: '已部署至 BNB 智能链主网' },
    questions: { label: '问题', sub: '见下方解答' },
  },
  deployedTitle: '已部署至 BNB 智能链主网',
  notDeployedBody:
    '七个创世合约已部署至 BNB 智能链主网（链 56）。全部七个合约均已在 Sourcify 上验证，273 项 Foundry 测试全部通过（2026 年 12 月 2 日）。目前尚无独立审计，也未宣称有审计。',
  search: {
    label: '搜索档案',
    placeholder: '搜索档案 — 试试“预售”、“版税”或“归属”…',
  },
  sidebar: {
    index: '索引',
    register: '合约登记',
    questions: '问题',
    note: '仓库文档位于项目仓库中；站内条目会打开涵盖该主题的页面。尚未撰写的内容标注为“即将推出”，绝不凭空填充。',
  },
  wingLabel: '第 {numeral} 翼',
  entryCountOne: '{count} 条目',
  entryCountOther: '{count} 条目',
  status: {
    repository: '仓库文档',
    onSite: '站内条目',
    comingSoon: '即将推出',
  },
  empty: '档案中没有与“{query}”匹配的内容。请尝试其他关键词。',
  wings: [
    {
      numeral: 'I',
      name: '架构与规范',
      tagline: '项目的核心文档。',
      entries: [
        {
          title: '架构与技术规范',
          desc: '系统概览、代币经济学、NFT 系列、七个创世智能合约、铸造与预售流程、网站规划、安全模型、测试计划与部署计划。经济模型已通过计算验证。',
          status: 'repository',
        },
        {
          title: '白皮书',
          desc: '独立白皮书尚未发布。在此之前，上述架构规范即为项目的核心文档。',
          status: 'comingSoon',
        },
      ],
    },
    {
      numeral: 'II',
      name: '智能合约',
      tagline: '七个模块，已部署至 BNB 智能链主网。',
      entries: [
        {
          title: '七个创世合约',
          desc: 'AethrionToken、AethrionGenesisNFT、GenesisPresale、PublicSale、ReferralManager、VestingTreasury、Marketplace。使用 OpenZeppelin 库、重入保护与基于角色的访问控制。ABI 由合约输出编译生成，绝非手写。',
          status: 'onSite',
          to: '#register',
          linkLabel: '见下方的合约登记',
        },
        {
          title: '测试 — 273 项 Foundry 测试，全部通过',
          desc: '创世铸造上限、预售上限、推荐规则、释放核算与归属计划。静态分析已在 2026 年 11 月 26 日审查期间进行，检查结果已分类。独立审计尚待进行；本站不以“已审计”进行宣传。',
          status: 'onSite',
          to: '/transparency',
          linkLabel: '查看安全信息',
        },
      ],
    },
    {
      numeral: 'III',
      name: '艺术品与系列',
      tagline: '尚未发布任何艺术品。',
      entries: [
        {
          title: '创世艺术品',
          desc: '创世系列全部 50,000 张艺术图片与元数据文件已发布至 Cloudflare R2，元数据中包含特征数据。该系列使用 R2 提供元数据，不使用 IPFS。',
          status: 'comingSoon',
        },
      ],
    },
    {
      numeral: 'IV',
      name: '代币经济',
      tagline: '总量固定、分配已验证、按申领预售。',
      entries: [
        {
          title: '分配计算',
          desc: '1,000,000,000 固定总量分布于九项分配：公开销售 50,000,000；流动性 100,000,000；生态与建设者资助 200,000,000；金库与运营 120,000,000；团队与贡献者 100,000,000；营销与合作 50,000,000；社区与创世奖励 150,000,000；协议效用与采用 150,000,000；战略储备 80,000,000。',
          status: 'onSite',
          to: '/tokenomics',
          linkLabel: '打开代币经济学',
        },
        {
          title: '预售条款',
          desc: '一张创世通行证对应一次申领：正好 0.01 BNB 兑换 50,000 枚 $AETHR。最多 333 次申领，共 16,650,000 枚代币。剩余的 33,350,000 枚为公开销售：667 次申领，每次 0.015 BNB 兑换 50,000 枚 $AETHR，标准 NFT 持有者优先（优先窗口）。',
          status: 'onSite',
          to: '/presale',
          linkLabel: '打开预售页面',
        },
      ],
    },
    {
      numeral: 'V',
      name: '快速上手',
      tagline: '三份网站使用指南。',
      entries: [
        {
          title: '连接钱包',
          desc: '点击页眉中的连接按钮。MetaMask 与 Trust Wallet 可通过注入式连接使用。WalletConnect 需由网站运营方配置项目 ID。连接后请确认您位于 BNB 智能链主网（链 56），如网站提示请切换网络。',
          status: 'onSite',
        },
        {
          title: '领取免费创世通行证',
          desc: '打开铸造页面，连接钱包，领取免费创世通行证。每个钱包限领 1 张。通行证可解锁预售，不发放代币奖励。您只需支付 Gas 费。',
          status: 'onSite',
        },
        {
          title: '参与预售',
          desc: '持有一张未使用的创世通行证，即可在预售页面申领。一次申领正好花费 0.01 BNB，分配 50,000 枚 $AETHR。申领记录在链上。',
          status: 'onSite',
          to: '/presale',
          linkLabel: '打开预售页面',
        },
      ],
    },
    {
      numeral: 'VI',
      name: '治理与安全',
      tagline: '谁控制什么，以及未宣称什么。',
      entries: [
        {
          title: '金库与所有者钱包',
          desc: '金库由所有者钱包持有，所有者钱包是所有合约的唯一所有者（D3 决定，2026 年 11 月 28 日）；无多签计划。团队归属：12 个月锁定期，之后 36 个月线性释放；7 项计划已定义（D4 决定），将由管理钱包在链上创建。',
          status: 'onSite',
          to: '/transparency',
          linkLabel: '查看归属与金库',
        },
        {
          title: '安全模型',
          desc: '检查-生效-交互模式、安全算术、输入验证、总量与钱包上限执行、重复领取保护、紧急暂停。前端代码中无私钥；前端源码中无秘密管理员密码。',
          status: 'onSite',
          to: '/transparency',
          linkLabel: '查看安全信息',
        },
        {
          title: '独立审计',
          desc: '目前尚无独立审计。静态分析已在 2026 年 11 月 26 日审查期间进行，检查结果已分类。本站不以“已审计”进行宣传。',
          status: 'comingSoon',
        },
      ],
    },
  ],
  register: {
    title: '合约登记',
    meta: '7 个合约 · 已部署至 BNB 智能链主网',
    intro:
      '每个创世合约及其源自源码的职责说明。全部七个合约均已部署至 BNB 智能链主网（链 56）并在 Sourcify 上验证。地址链接至 BscScan。',
    tableContract: '合约',
    tableRole: '职责',
    tableStatus: '状态',
    deployed: '已部署至 BNB 智能链主网',
    sourceTitle: '源码原文',
    sourceBody:
      '申领条款与系列上限，均按合约代码原文呈现，未为页面改写。',
  },
  contracts: [
    {
      name: 'AethrionToken',
      file: 'AethrionToken.sol',
      address: '0x9648239F768B2A02495d5180E7733aAa0Fe33ffE',
      role: 'ERC-20，总量固定为 1,000,000,000，部署时一次性铸造。无所有者铸造函数，无隐藏增发。',
    },
    {
      name: 'AethrionGenesisNFT',
      file: 'AethrionGenesisNFT.sol',
      address: '0x50120bCa517EcD39134A64156E2F7BdC0eD7d72e',
      role: 'ERC-721 系列，最大总量 50,000：333 张创世通行证（免费，每钱包 1 张）与 49,667 个标准 NFT（每个 0.002 BNB）。每钱包合计上限 25 个。EIP-2981 版税，默认为 5%。',
    },
    {
      name: 'GenesisPresale',
      file: 'GenesisPresale.sol',
      address: '0x73DE99AF92fA37e7f8f639d05F53bF9D9EDAcE85',
      role: '按申领预售：仅创世通行证持有者可参与。一个未使用的创世通行证对应一次申领：正好 0.01 BNB 兑换 50,000 枚 $AETHR。上线时 100% 释放。最多 333 次申领，共 16,650,000 枚代币。',
    },
    {
      name: 'PublicSale',
      file: 'PublicSale.sol',
      address: '0x19b684E6Ff31DA3ade474C63489EffcBdB0a46D0',
      role: '按申领进行的公开销售：667 次申领，每次 0.015 BNB 兑换 50,000 枚 $AETHR，每钱包一次。标准持有者在优先窗口期凭持有的标准 NFT 序号优先申领。上线时 100% 释放。',
    },
    {
      name: 'ReferralManager',
      file: 'ReferralManager.sol',
      address: '0xB3933a90e0500613d68e8513d3a1247E8dACCBD2',
      role: '推荐佣金：每次成功申领按 10% 以 BNB 支付。预售申领 0.001 BNB、公开销售申领 0.0015 BNB 归推荐人。推荐人可随时提取。',
    },
    {
      name: 'VestingTreasury',
      file: 'VestingTreasury.sol',
      address: '0xBC8ac1c5b4d311A124B0889829FC554fFb183321',
      role: '归属金库：7 项计划，共 850,000,000 枚 $AETHR（团队 1 亿、生态 2 亿、金库 1.2 亿、营销 5000 万、社区 1.5 亿、协议 1.5 亿、战略 8000 万），均自 2026 年 12 月 2 日起。',
    },
    {
      name: 'Marketplace',
      file: 'Marketplace.sol',
      address: '0x78DC5f64763b349493D799e80fD7C40f864b5464',
      role: 'NFT 交易市场：用 BNB 买卖创世 NFT。市场手续费 2.5%，另加 EIP-2981 版税（默认 5%）。激活门槛：所有者关闭铸造与预售并激活市场后交易开放。',
    },
  ],
  faq: {
    title: '常见问题',
    count: '{count} 个问题',
  },
  faqs: [
    {
      q: '什么是 AETHRION？',
      a: 'BNB 智能链上的高端 NFT 与代币生态系统。50,000 个创世 NFT，$AETHR 总量固定为 1,000,000,000，创世通行证持有者可参与按申领进行的预售。无自动代币奖励。',
    },
    {
      q: '我最多可以铸造多少个 NFT？',
      a: '每个钱包可免费领取 1 张创世通行证，每钱包总计最多 25 个 NFT。标准 NFT 每个 0.002 BNB。免费与付费计入同一 25 个上限。',
    },
    {
      q: '铸造会发放代币奖励吗？',
      a: '不会。铸造不发放代币奖励。获得 $AETHR 的唯一途径是预售：一张创世通行证对应一次申领，0.01 BNB 兑换 50,000 枚 $AETHR。',
    },
    {
      q: '预售何时开始？',
      a: '预售合约已部署至 BNB 智能链主网并已上线。条款固定：一张创世通行证对应一次申领，正好 0.01 BNB 兑换 50,000 枚 $AETHR，最多 333 次申领，共 16,650,000 枚代币。申领当前是否开放，请见预售页面的实时状态。',
    },
    {
      q: '推荐如何运作？',
      a: '推荐人每次成功申领可获得 10% 的 BNB 佣金：每次预售申领 0.001 BNB（0.009 BNB 归项目），每次公开销售申领 0.0015 BNB（0.0135 BNB 归项目）。推荐人可随时从 ReferralManager 合约提取。',
    },
    {
      q: '我应该使用哪个网络？',
      a: 'BNB 智能链主网（链 56）。主网部署需要用户的明确批准。',
    },
    {
      q: 'AETHRION 经过审计吗？',
      a: '没有。合约测试套件共有 273 项 Foundry 测试，全部通过，但目前尚无独立审计，也未宣称有审计。',
    },
    {
      q: '创世艺术品在哪里？',
      a: '创世艺术品尚未发布。',
    },
  ],
};
