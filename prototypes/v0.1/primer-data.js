/* 36 号 · 化脓性汗腺炎（Hidradenitis Suppurativa，HS · 小汗宝 HidraPal）疾病概要数据（window.DISEASE_PRIMER）
 * 三层信息边界（第 ② 层解释，不针对个人作判断）：
 *   - 治疗全景按「受累轻重与管理方式」排列手段类别，不写具体剂量、疗程推荐或疗效排序；
 *   - 发展趋势仅登记已发生事实（含日期或版本号），无预测/展望词汇。
 */
window.DISEASE_PRIMER = {
  brand: '小汗宝 HidraPal（品牌占位名）',
  name: '化脓性汗腺炎（反常性痤疮）',
  en: 'Hidradenitis Suppurativa（HS / Acne Inversa）',
  updated: '2026-12-02',

  sections: [
    /* ---------- ① 定义 ---------- */
    {
      id: 'definition',
      title: '定义',
      intro:
        '化脓性汗腺炎（Hidradenitis Suppurativa，HS），在国内皮肤科文献中也常称反常性痤疮（Acne Inversa），'
        + '是一种以毛囊闭锁为核心始动环节的慢性、反复发作性炎症性皮肤病。病变主要累及皮肤褶皱等富含顶泌汗腺/毛囊皮脂腺单位的区域，'
        + '表现为深在性疼痛性结节、脓肿，反复破溃后可形成皮下窦道与纤维化瘢痕。',
      points: [
        '典型受累部位：最常见于双侧或单侧腋窝、腹股沟、会阴/肛周、臀部以及女性乳房下皱褶等皮肤摩擦部位。',
        '临床诊断要素（文献描述，不作本台自动判定）：① 典型皮损形态（疼痛性结节、脓肿、窦道或双头粉刺/瘢痕）；② 典型好发部位（间擦皱褶区）；③ 慢性与复发性病程（文献常以 6 个月内复发 ≥2 次作为临床描述背景）。',
        '常见轻重语境工具（仅供核对病历原文）：Hurley 分期（Ⅰ 期为孤立或散在脓肿无窦道瘢痕；Ⅱ 期为反复发作的脓肿伴局限性窦道及瘢痕；Ⅲ 期为区域性弥漫累及与相互连通的窦道和广泛瘢痕）以及国际 HS 严重度评分系统 IHS4（结节×1 + 脓肿×2 + 引流窦道×4）。本台仅照录医生评估原话或客观计数，不作自动分级。',
        '病程与合并情况：多在青春期后至 20–30 岁起病，部分患者长期被误当作普通毛囊炎、疖肿或皮脂腺囊肿而出现延迟确诊；常与吸烟、体重偏高、代谢异常或炎症性肠病等伴随情况共现。'
      ],
      sources: [
        {
          org: 'NCBI Bookshelf · StatPearls',
          doc: 'Hidradenitis Suppurativa（NBK534867）',
          version: '持续更新全文页',
          original: true,
          kind: 'fulltext',
          url: 'https://www.ncbi.nlm.nih.gov/books/NBK534867/',
          page: '全文页'
        },
        {
          org: '中华皮肤科杂志（专家共识制订小组）',
          doc: '中国反常性痤疮/化脓性汗腺炎诊疗专家共识（2021 版）· 中华皮肤科杂志 2021;54(2):97-104',
          version: '2021-02',
          nolink: true,
          note: '期刊检索入口需机构订阅；本台按文献题录核对定义与分级语境'
        }
      ]
    },

    /* ---------- ② 医学资料规范和指南情况 ---------- */
    {
      id: 'evidence',
      title: '医学资料规范和指南情况',
      intro:
        '本台记录的病灶计数、疼痛与渗液日记、抗生素疗程、生物制剂与切开引流/手术事件，均按公开医学指南与学术全文的客观术语对齐；'
        + '受限期刊条目如实标明「仅题录/待订阅」，不冒充已取得原件。',
      table: {
        head: ['机构 / 出处', '文件', '版本 / 年份', '原件', '本台的用途'],
        rows: [
          [
            'NCBI Bookshelf · StatPearls',
            'Hidradenitis Suppurativa（NBK534867）',
            '持续更新全文页',
            { text: '原件已取得 · 打开全文 ↗', kind: 'fulltext', url: 'https://www.ncbi.nlm.nih.gov/books/NBK534867/' },
            '毛囊闭锁机制、常见受累部位、Hurley 语境与综合管理框架的英文全文来源'
          ],
          [
            'JEADV（Kimball AB 等）',
            'Secukinumab efficacy in patients with HS assessed by IHS4: post hoc analysis of SUNSHINE and SUNRISE',
            '2025-08（PMC12291009）',
            { text: '原件已取得 · 打开全文 ↗', kind: 'fulltext', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12291009/' },
            'IHS4 结节/脓肿/引流窦道加权计数定义与生物制剂随访时间点参考'
          ],
          [
            'Dermatology（van Straalen KR 等）',
            'External Validation of the IHS4-55 in a European Antibiotic-Treated HS Cohort',
            '2023（PMC10332479）',
            { text: '原件已取得 · 打开全文 ↗', kind: 'fulltext', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10332479/' },
            '抗生素疗程随访与 IHS4 客观测算的欧洲队列旁证'
          ],
          [
            'JEADV（BE HEARD I & II）',
            'Bimekizumab efficacy using IHS4 outcomes in hidradenitis suppurativa（PMC13802555）',
            '2026（PMC13802555）',
            { text: '原件已取得 · 打开全文 ↗', kind: 'fulltext', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13802555/' },
            '新型 IL-17A/F 双靶点生物制剂 III 期研究随访维度对照'
          ],
          [
            'ClinicalTrials.gov',
            'Hidradenitis Suppurativa 临床试验实时检索数据库',
            '2026-12-02 实时快照（292 条）',
            { text: '官方登记库 · 打开检索 ↗', kind: 'registry', url: 'https://clinicaltrials.gov/search?cond=Hidradenitis%20Suppurativa' },
            '本台临床试验粗筛模块 30 条真实样本（NCT 编号）的数据源'
          ],
          [
            '中国反常性痤疮/化脓性汗腺炎诊疗专家共识制订小组',
            '中国反常性痤疮/化脓性汗腺炎诊疗专家共识（2021 版）',
            '2021-02（中华皮肤科杂志 54 卷 2 期）',
            { nolink: true, text: '仅题录（需期刊订阅获取全文）', note: '中华皮肤科杂志 2021;54(2):97-104' },
            '中文疾病命名（反常性痤疮/化脓性汗腺炎）与国内分层管理语境参考'
          ]
        ]
      },
      sources: [
        {
          org: 'NCBI Bookshelf · StatPearls',
          doc: 'Hidradenitis Suppurativa（NBK534867）',
          version: '持续更新',
          original: true,
          kind: 'fulltext',
          url: 'https://www.ncbi.nlm.nih.gov/books/NBK534867/'
        },
        {
          org: 'PMC 开放获取全文库',
          doc: 'PMC12291009 / PMC10332479 / PMC13802555',
          version: '2023–2026',
          original: true,
          kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12291009/'
        },
        {
          org: 'ClinicalTrials.gov',
          doc: 'Hidradenitis Suppurativa 条件检索',
          version: '2026-12-02 快照',
          original: true,
          kind: 'registry',
          url: 'https://clinicaltrials.gov/search?cond=Hidradenitis%20Suppurativa'
        }
      ]
    },

    /* ---------- ③ 目前治疗全景概要 ---------- */
    {
      id: 'landscape',
      title: '目前治疗全景概要',
      intro:
        '按「日常基础护理、局部用药、系统药物与外科处置」类别整理临床常见手段（不涉及具体药名剂量推荐或疗效排序）：',
      groups: [
        {
          label: '1. 日常皮肤护理与诱因管理（类别）',
          points: [
            '局部温和清洁、抗菌洗剂与透气温软敷料管理（减少摩擦与浸渍）；',
            '疼痛记录（0–10 分）与渗液量观察日记（默认私密留存，复诊按需整理）；',
            '戒烟支持、体重管理与减少紧身衣物摩擦等生活方式配合。'
          ]
        },
        {
          label: '2. 局部与系统药物干预（类别）',
          points: [
            '局部外用抗菌制剂及病灶内糖皮质激素注射（急性孤立痛性结节对症控制）；',
            '口服抗生素单次疗程（如四环素类或联合方案，按「一次疗程」独立留档）；',
            '系统抗炎与靶向生物制剂（TNF-α 抑制剂、IL-17 抑制剂等，按注射时间与部位逐次登记）；',
            '部分患者在医生评估下使用的维 A 酸类或内分泌调节药物（按医嘱原文抄录）。'
          ]
        },
        {
          label: '3. 外科操作、光电与多学科评估（类别）',
          points: [
            '急性脓肿切开引流术（I&D，以缓解急性张力与疼痛为主，按次记录）；',
            '窦道去顶术（Deroofing）、病灶局部扩大切除及光电/激光等外科处置；',
            '高频皮肤超声用于评估皮下窦道走行与深度（辅助术前与随访记录）。'
          ]
        }
      ],
      exit: '以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。',
      points: [
        '以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'
      ],
      sources: [
        {
          org: 'NCBI Bookshelf · StatPearls',
          doc: 'Hidradenitis Suppurativa（NBK534867）· Management',
          version: '持续更新',
          original: true,
          kind: 'fulltext',
          url: 'https://www.ncbi.nlm.nih.gov/books/NBK534867/'
        }
      ]
    },

    /* ---------- ④ 发展趋势 ---------- */
    {
      id: 'trend',
      title: '发展趋势',
      intro: '以下仅登记客观已发生的医学文献、指南分类与试验登记数量事实（每条均带日期或期刊号）：',
      points: [
        '2021-02：《中华皮肤科杂志》发表《中国反常性痤疮/化脓性汗腺炎诊疗专家共识（2021 版）》，明确将反常性痤疮与化脓性汗腺炎并列命名并提出分层随访框架。',
        '2023：欧洲多中心队列研究（Dermatology 2023，PMC10332479）完成对 IHS4-55 客观变化指标在口服抗生素治疗队列中的外部验证。',
        '2023–2024：针对 IL-17A（Secukinumab，SUNSHINE/SUNRISE III 期）与 IL-17A/F（Bimekizumab，BE HEARD I/II III 期）的生物制剂陆续完成中重度 HS III 期随访并在多国获批相关适应证（中国适应证与医保范围以 NMPA 及官方目录原文为准）。',
        '2025-08：JEADV 发表 SUNSHINE/SUNRISE 事后分析（PMC12291009），展示以 IHS4 结节/脓肿/窦道计数追踪长期变化的方法学。',
        '2026-12-02：ClinicalTrials.gov 以「Hidradenitis Suppurativa」条件实测检索共登记 292 项研究（含靶向 TL1A、JAK 抑制剂、外用 PDE4 泡沫剂及真实世界观察队列等）。'
      ],
      sources: [
        {
          org: 'PMC 开放获取全文库',
          doc: 'PMC12291009 / PMC10332479 / PMC13802555',
          version: '2023–2026',
          original: true,
          kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13802555/'
        },
        {
          org: 'ClinicalTrials.gov',
          doc: 'Hidradenitis Suppurativa 登记快照（totalCount=292）',
          version: '2026-12-02',
          original: true,
          kind: 'registry',
          url: 'https://clinicaltrials.gov/search?cond=Hidradenitis%20Suppurativa'
        }
      ]
    }
  ]
}
