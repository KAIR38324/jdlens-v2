/* ==========================================================================
   JDLens V2 · Resume Studio 原型标准简历数据（匿名虚构，禁止含真实信息）
   - 数据结构对齐冻结契约 ResumeContent（packages/contracts/schemas/v2/）
   - 同一份「standard」数据用于全部 15 套模板效果图，保证版式可比
   - 数据集：standard / short / long / english / mixed / stress / empty
   ========================================================================== */

(function () {
  'use strict';

  /* ——— 章节标签（按数据语言切换） ——— */
  var LABELS = {
    'zh-CN': {
      summary: '个人总结', work: '工作经历', projects: '项目经历',
      education: '教育经历', skills: '专业技能', certifications: '证书资质',
      awards: '获奖荣誉', languages: '语言', links: '相关链接',
      present: '至今', months: ['01','02','03','04','05','06','07','08','09','10','11','12'],
      dateJoin: '–'
    },
    'en-US': {
      summary: 'Summary', work: 'Experience', projects: 'Projects',
      education: 'Education', skills: 'Skills', certifications: 'Certifications',
      awards: 'Honors & Awards', languages: 'Languages', links: 'Links',
      present: 'Present',
      months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      dateJoin: '–'
    }
  };

  /* ——— 工具 ——— */
  function d(y, m) { return m ? { year: y, month: m } : { year: y }; }

  function item(o) {
    return Object.assign({
      itemId: o.itemId, title: o.title || '', subtitle: o.subtitle || '',
      startDate: o.startDate || null, endDate: o.endDate || null,
      current: !!o.current, bullets: o.bullets || [],
      keywords: o.keywords || [], details: o.details || null
    }, o.extra || {});
  }

  /* ——— 标准中文数据（模板目录统一效果图数据源） ——— */
  var standard = {
    meta: { lang: 'zh-CN', label: '标准一页 · 中文' },
    basics: {
      fullName: '林知远',
      headline: '高级前端工程师 · 前端架构方向',
      email: 'zhiyuan.lin@example.com',
      phone: '+86 138 **** 0000',
      location: '上海 · 浦东',
      summary: '9 年前端开发与架构经验，主导过 3 个从 0 到 1 的 Web 平台建设，专注高性能渲染、设计系统与工程效能。',
      links: [
        { label: 'GitHub', url: 'https://github.com/zhiyuanlin-dev/frontend-notes' },
        { label: '技术博客', url: 'https://zhiyuanlin.dev' },
        { label: 'LinkedIn', url: 'https://www.linkedin.com/in/zhiyuan-lin' }
      ]
    },
    targetRoles: ['高级前端工程师', '前端架构师'],
    work: [
      item({
        itemId: '3f2a1c8e-5b7d-4e9a-9c0d-2e6b8a4d1f01',
        title: '高级前端工程师', subtitle: '杭州星衡网络科技有限公司',
        startDate: d(2021, 4), current: true,
        bullets: [
          '主导电商中台前端架构升级，将首屏 LCP 从 4.2s 降至 1.8s，大促转化率提升 6.3%',
          '设计并落地跨 5 条业务线的设计系统「星衡 UI」，组件复用率达 78%，需求交付周期缩短 30%',
          '带领 6 人小组建立渲染性能基线与回归门禁，线上性能类告警下降 65%'
        ],
        keywords: ['React', 'TypeScript', 'Next.js', '性能优化', '设计系统', '团队带领']
      }),
      item({
        itemId: '8c4d2e6a-1f0b-4a3c-8d5e-7a9c2b4e6f02',
        title: '前端工程师', subtitle: '上海云脉信息技术有限公司',
        startDate: d(2018, 7), endDate: d(2021, 3),
        bullets: [
          '负责 SaaS 数据可视化平台核心模块，支撑日均 200 万 PV 的看板稳定访问',
          '实现基于 Canvas 的图表渲染引擎，万级数据点交互帧率保持 55 FPS 以上'
        ],
        keywords: ['Vue', 'ECharts', 'Canvas', '单元测试']
      }),
      item({
        itemId: '5e7b9d1c-3a2f-4e6b-9c8d-1f4a6b8c0d03',
        title: '前端开发工程师', subtitle: '苏州启迪数字科技有限公司',
        startDate: d(2016, 6), endDate: d(2018, 6),
        bullets: [
          '参与政务服务平台建设，完成 12 个办事事项的在线流程表单与电子材料上传模块'
        ],
        keywords: []
      })
    ],
    projects: [
      item({
        itemId: '2d4f6a8c-0b1e-4c3a-9d7f-5e2a4c6b8d04',
        title: '「研墨」开源富文本编辑器', subtitle: '个人开源项目',
        startDate: d(2022, 3), current: true,
        bullets: [
          'GitHub 4.2k stars，支持协同编辑、公式与插件化代码块，月下载量 18k'
        ],
        keywords: ['ProseMirror', '协同编辑', '开源治理']
      }),
      item({
        itemId: '9a1c3e5f-7b8d-4a6c-2e0f-4d6b8a2c1e05',
        title: '星衡数据可视化平台', subtitle: '公司核心项目',
        startDate: d(2019, 5), endDate: d(2021, 3),
        bullets: [
          '低代码报表搭建器，沉淀 60+ 可配置图表与布局组件，服务 400+ 运营同学'
        ]
      })
    ],
    education: [
      item({
        itemId: '4c6e8a0b-2d4f-4a6c-8b0d-2f4a6c8e1a06',
        title: '浙江大学', subtitle: '软件工程 · 硕士',
        startDate: d(2013, 9), endDate: d(2016, 6),
        bullets: []
      }),
      item({
        itemId: '7f1a3c5e-9b0d-4e2a-6c8f-3a5c7e9b1d07',
        title: '苏州大学', subtitle: '计算机科学与技术 · 本科',
        startDate: d(2009, 9), endDate: d(2013, 6),
        bullets: []
      })
    ],
    skills: [
      item({
        itemId: '1e3a5c7f-9b0d-4a2c-6e8f-0d2b4a6c8e08',
        title: '前端工程',
        keywords: ['React', 'TypeScript', 'Next.js', 'Vue', 'Vite', 'Node.js']
      }),
      item({
        itemId: '6c8e0a2c-4d6f-4a8b-2c4e-8f0a2c4e6b09',
        title: '工程效能',
        keywords: ['CI/CD', '性能监控', '自动化测试', 'Monorepo']
      }),
      item({
        itemId: '0b2d4f6a-8c1e-4a3c-6e9b-1d3f5a7c9e10',
        title: '设计协作',
        keywords: ['Figma', '设计系统', '交互原型']
      })
    ],
    certifications: [],
    awards: [],
    languages: [
      item({ itemId: '4a6c8e0a-2d4f-4b6a-8c0e-2d4f6a8c0e15', title: '中文', subtitle: '母语' }),
      item({ itemId: '9c1e3b5d-7f9a-4c2e-6a8c-0e2d4f6a8c16', title: 'English', subtitle: '流利 · IELTS 7.5' })
    ],
    customSections: []
  };

  /* ——— 内容不足一页（校招/sparse） ——— */
  var short = {
    meta: { lang: 'zh-CN', label: '内容不足一页' },
    basics: {
      fullName: '林知远',
      headline: '前端开发工程师（应届）',
      email: 'zhiyuan.lin@example.com',
      phone: '+86 138 **** 0000',
      location: '上海',
      summary: '浙江大学软件工程硕士应届，专注现代前端工程与数据可视化，寻求第一份前端开发工作。',
      links: [{ label: 'GitHub', url: 'https://github.com/zhiyuanlin-dev/frontend-notes' }]
    },
    targetRoles: ['前端开发工程师'],
    work: [
      item({
        itemId: 'w-short-01', title: '前端开发实习生', subtitle: '上海云脉信息技术有限公司',
        startDate: d(2020, 6), endDate: d(2020, 12),
        bullets: ['参与可视化看板组件库开发，独立交付 8 个图表组件']
      })
    ],
    projects: [
      item({
        itemId: 'p-short-01', title: '校园二手书交易平台', subtitle: '课程设计项目',
        startDate: d(2019, 3), endDate: d(2019, 6),
        bullets: ['全栈实现小程序端与 Node.js 后端，支撑 500+ 校园用户']
      })
    ],
    education: [standard.education[0]],
    skills: [standard.skills[0]],
    certifications: [],
    awards: [],
    languages: [standard.languages[1]],
    customSections: []
  };

  /* ——— 两页长内容（分页/跨页场景） ——— */
  var long = JSON.parse(JSON.stringify(standard));
  long.meta = { lang: 'zh-CN', label: '两页长内容' };
  long.work = long.work.concat([
    item({
      itemId: 'w-long-04', title: '前端开发工程师', subtitle: '南京云帆软件科技有限公司',
      startDate: d(2015, 3), endDate: d(2016, 5),
      bullets: [
        '负责企业官网与内部 OA 前端维护，完成 jQuery 老项目向 Vue 的渐进迁移',
        '建立首屏性能监控报表，推动 3 个核心页面加载时间下降 50%'
      ],
      keywords: ['Vue', '渐进迁移']
    }),
    item({
      itemId: 'w-long-05', title: '软件开发工程师', subtitle: '杭州临平经济技术开发区管委会信息中心',
      startDate: d(2014, 7), endDate: d(2015, 2),
      bullets: ['参与政务公开门户网站改版，负责无障碍访问适配'],
      keywords: ['无障碍']
    }),
    item({
      itemId: 'w-long-06', title: '前端实习生', subtitle: '苏州启迪数字科技有限公司',
      startDate: d(2013, 12), endDate: d(2014, 5),
      bullets: ['参与移动端 H5 活动页开发，独立完成 6 个大促页面'],
      keywords: ['H5']
    })
  ]);
  long.projects = long.projects.concat([
    item({
      itemId: 'p-long-03', title: '微前端基座「衡桥」', subtitle: '公司内部基础设施',
      startDate: d(2020, 4), endDate: d(2021, 2),
      bullets: [
        '实现基于 Module Federation 的微前端基座，支撑 8 个团队独立发布',
        '设计统一登录、路由与依赖治理方案，页面切换白屏率降至 0.1% 以下'
      ]
    }),
    item({
      itemId: 'p-long-04', title: '小程序组件库「星衡 Mini」', subtitle: '公司核心项目',
      startDate: d(2021, 7), endDate: d(2022, 4),
      bullets: ['沉淀 45 个小程序业务组件，覆盖电商核心交易链路']
    })
  ]);
  long.skills.push(item({
    itemId: 's-long-04', title: '服务端与云',
    keywords: ['Node.js', 'Fastify', 'PostgreSQL', 'Docker', 'AWS']
  }));
  long.certifications.push(item({
    itemId: 'c-long-03', title: '阿里云 ACA 认证', subtitle: '阿里巴巴云', startDate: d(2021, 8)
  }));
  long.awards.push(item({
    itemId: 'a-long-03', title: '优秀开源贡献者', subtitle: '掘金社区', startDate: d(2021, 5)
  }));
  long.customSections.push({
    sectionId: 'sec-talks',
    title: '分享与演讲',
    items: [
      item({
        itemId: 't-long-01', title: '《大促背后的前端稳定性实践》',
        subtitle: '集团前端技术峰会 · 2022', startDate: d(2022, 11),
        bullets: []
      }),
      item({
        itemId: 't-long-02', title: '《设计系统的度量与治理》',
        subtitle: 'QCon 上海 · 2023', startDate: d(2023, 10),
        bullets: []
      })
    ]
  });

  /* ——— 全英文（国际模板） ——— */
  var english = {
    meta: { lang: 'en-US', label: 'English full page' },
    basics: {
      fullName: 'Zhiyuan Lin',
      headline: 'Senior Frontend Engineer · Frontend Architecture',
      email: 'zhiyuan.lin@example.com',
      phone: '+86 138 **** 0000',
      location: 'Pudong, Shanghai, China',
      summary: 'Frontend engineer with 9 years of experience across e-commerce, SaaS analytics, and government platforms. Led three ground-up web platform builds with a focus on rendering performance, design systems, and engineering effectiveness. Comfortable owning architecture decisions and mentoring teams of up to six engineers.',
      links: [
        { label: 'GitHub', url: 'https://github.com/zhiyuanlin-dev/frontend-notes' },
        { label: 'Blog', url: 'https://zhiyuanlin.dev' },
        { label: 'LinkedIn', url: 'https://www.linkedin.com/in/zhiyuan-lin' }
      ]
    },
    targetRoles: ['Senior Frontend Engineer', 'Frontend Architect'],
    work: [
      item({
        itemId: 'ew-01', title: 'Senior Frontend Engineer', subtitle: 'Xingheng Network Technology, Hangzhou',
        startDate: d(2021, 4), current: true,
        bullets: [
          'Led the frontend architecture overhaul of an e-commerce middle platform, cutting LCP from 4.2s to 1.8s and lifting campaign conversion by 6.3%',
          'Designed and shipped “Xingheng UI”, a design system serving 5 business lines, reaching 78% component reuse and a 30% shorter delivery cycle',
          'Rebuilt the bundling pipeline on Vite and Rspack, reducing cold-start build time from 90s to 12s',
          'Managed a team of six, introduced rendering performance baselines and regression gates, cutting production performance alerts by 65%'
        ],
        keywords: ['React', 'TypeScript', 'Next.js', 'Performance', 'Design Systems', 'Leadership']
      }),
      item({
        itemId: 'ew-02', title: 'Frontend Engineer', subtitle: 'Yunmai Information Technology, Shanghai',
        startDate: d(2018, 7), endDate: d(2021, 3),
        bullets: [
          'Owned core modules of a SaaS data-visualization platform serving 2M daily page views',
          'Built a Canvas-based charting engine keeping interaction above 55 FPS with 10k+ data points',
          'Raised unit-test coverage from 12% to 70%, reducing release rollbacks by 45%'
        ],
        keywords: ['Vue', 'ECharts', 'Canvas', 'Testing']
      }),
      item({
        itemId: 'ew-03', title: 'Frontend Developer', subtitle: 'Qidi Digital Technology, Suzhou',
        startDate: d(2016, 6), endDate: d(2018, 6),
        bullets: [
          'Delivered 12 online service-form flows with document upload for a government service portal',
          'Published a form-validation and workflow SDK reused by 3 sibling projects, saving ~40% duplicated effort'
        ],
        keywords: ['React migration', 'Form engine']
      })
    ],
    projects: standard.projects.map(function (p, i) {
      var en = [
        {
          title: 'Yanmo, an open-source rich-text editor', subtitle: 'Personal open-source project',
          bullets: [
            '4.2k stars on GitHub; supports collaborative editing, math, and a plugin-based code block',
            'Designed the ProseMirror-based document model and plugin protocol; 18k monthly downloads'
          ]
        },
        {
          title: 'Xingheng Data Visualization Platform', subtitle: 'Core company project',
          bullets: ['A low-code report builder with 60+ configurable charts and layout components serving 400+ operators']
        }
      ][i];
      return item(Object.assign({}, p, en));
    }),
    education: [
      item(Object.assign({}, standard.education[0], {
        title: 'Zhejiang University', subtitle: 'M.S. in Software Engineering',
        bullets: ['Research on web performance optimization and HCI; one core-journal publication']
      })),
      item(Object.assign({}, standard.education[1], {
        title: 'Soochow University', subtitle: 'B.S. in Computer Science',
        bullets: ['First-class scholarship for 3 consecutive years; captain of the university ACM training team']
      }))
    ],
    skills: standard.skills.map(function (g, i) {
      var titles = ['Frontend Engineering', 'Engineering Effectiveness', 'Design Collaboration'];
      var kws = [
        ['React', 'TypeScript', 'Next.js', 'Vue', 'Vite', 'Node.js'],
        ['CI/CD', 'Performance monitoring', 'Automated testing', 'Monorepo', 'Build optimization'],
        ['Figma', 'Design systems', 'Interaction prototyping', 'Usability review']
      ];
      return item({ itemId: g.itemId, title: titles[i], keywords: kws[i] });
    }),
    certifications: [],
    awards: [],
    languages: [
      item({ itemId: 'el-01', title: 'Mandarin Chinese', subtitle: 'Native' }),
      item({ itemId: 'el-02', title: 'English', subtitle: 'Fluent · IELTS 7.5' })
    ],
    customSections: []
  };

  /* ——— 中英混排（同一事实双语混排） ——— */
  var mixed = JSON.parse(JSON.stringify(standard));
  mixed.meta = { lang: 'zh-CN', label: '中英混排' };
  mixed.basics.headline = '高级前端工程师 · Senior Frontend Engineer';
  mixed.basics.summary = '9 年前端经验，focus on 高性能渲染与 design system 建设；主导过 3 个从 0 到 1 平台，擅长在 rapid iteration 中保持技术债可控。Fluent in English (IELTS 7.5)，可支撑国际化团队协作。';
  mixed.work[0].title = '高级前端工程师 / Senior Frontend Engineer';
  mixed.work[0].bullets = [
    '主导电商中台前端架构升级，cut LCP from 4.2s to 1.8s，大促转化率提升 6.3%',
    '设计并落地跨 5 条业务线的设计系统「Xingheng UI」，组件复用率 78%，需求交付周期缩短 30%',
    'Led a team of 6，建立渲染性能基线与回归门禁，线上性能类告警下降 65%'
  ];
  mixed.work[1].subtitle = 'Shanghai Yunmai Information Technology Co., Ltd. 上海云脉信息技术有限公司';
  mixed.work[1].bullets = [
    '负责 SaaS 数据可视化平台核心模块，supporting 2M daily page views',
    '实现基于 Canvas 的图表渲染引擎，万级数据点交互帧率保持 55 FPS 以上'
  ];
  mixed.projects[0].title = '「Yanmo 研墨」开源富文本编辑器';
  mixed.projects[0].bullets = [
    'GitHub 4.2k stars，支持协同编辑、公式与插件化代码块；monthly downloads 18k'
  ];
  mixed.skills[0].keywords = ['React', 'TypeScript', 'Next.js', 'Vue', '性能优化 Performance', '设计系统 Design System'];

  /* ——— 压力数据（长公司名 / 长链接 / 超长行） ——— */
  var stress = JSON.parse(JSON.stringify(standard));
  stress.meta = { lang: 'zh-CN', label: '长名称与长链接压力' };
  stress.basics.fullName = '林知远（Alex Zhiyuan Lin）';
  stress.basics.location = '中国上海市浦东新区张江高科技园区博云路 2 号 606 室';
  stress.basics.links = [
    { label: 'GitHub', url: 'https://github.com/zhiyuanlin-dev/frontend-architecture-and-web-performance-optimization-notes' },
    { label: '技术博客', url: 'https://zhiyuanlin.dev/articles/understanding-rendering-pipeline-and-composite-layers-in-modern-browsers' },
    { label: '作品集', url: 'https://portfolio.zhiyuanlin.dev/cases/e-commerce-middle-platform-frontend-architecture-rebuild-2021' }
  ];
  stress.work[0].subtitle = '杭州星衡网络科技有限公司（星衡集团数字商业事业部大前端技术中心）';
  stress.work[0].title = '高级前端工程师 / 大前端技术委员会成员';
  stress.work[0].bullets[0] = '主导电商中台前端架构升级（详见 https://zhiyuanlin.dev/cases/lcp-from-4-2s-to-1-8s），将首屏 LCP 从 4.2s 降至 1.8s，大促转化率提升 6.3%';
  stress.work[1].subtitle = '上海云脉信息技术股份有限公司（云脉集团企业级服务事业群）';
  stress.skills[0].keywords = ['React', 'TypeScript', 'Next.js', 'Vite & Rspack 混合构建体系', 'WebGL 与 Canvas 高性能渲染'];

  /* ——— 空字段（可选字段缺失、空章节） ——— */
  var empty = JSON.parse(JSON.stringify(standard));
  empty.meta = { lang: 'zh-CN', label: '空字段与空章节' };
  empty.basics.phone = null;
  empty.basics.location = '';
  empty.basics.links = [];
  empty.basics.summary = '专注于把事情讲清楚、做扎实的工程师。';
  empty.work[0].keywords = [];
  empty.work[2].bullets = [];
  empty.skills = [empty.skills[0]];
  empty.skills[0].keywords = empty.skills[0].keywords.slice(0, 3);
  empty.certifications = [];
  empty.awards = [];
  empty.languages = [];
  empty.customSections = [];

  window.JD_DATASETS = { standard: standard, short: short, long: long, english: english, mixed: mixed, stress: stress, empty: empty };
  window.JD_LABELS = LABELS;
})();
