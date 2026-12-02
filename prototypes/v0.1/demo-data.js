/* 小汗宝 HidraPal · 化脓性汗腺炎（Hidradenitis Suppurativa，HS）演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双患者档案均为贴合 HS 临床公开随访维度的虚构合成示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-12-02'

  var METRIC_GROUPS = [
    { key: 'hs_activity_counts', title: '1. 病灶计数与皮损语境' },
    { key: 'pain_drainage_obs', title: '2. 疼痛 NRS 与渗液日常观察' },
    { key: 'inflammation_labs', title: '3. 炎症与血液学化验' },
    { key: 'metabolic_general', title: '4. 体重 BMI 与代谢伴随监测' }
  ]

  var METRIC_DEFS = [
    /* 组 1：病灶计数与皮损语境 */
    {
      key: 'HURLEY_STAGE_CONTEXT',
      title: 'Hurley 分期语境（医生病历原文照录）',
      shortTitle: 'Hurley分期',
      category: 'hs_activity_counts',
      unit: '期',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#1f6f5b',
      ctcaeTerm: null,
      note: '离散节点（Ⅰ–Ⅲ）：仅照录皮肤科门诊病历所记 Hurley 轻重语境（1=Ⅰ期，2=Ⅱ期，3=Ⅲ期），本台不做自动分级。'
    },
    {
      key: 'IHS4_COUNT',
      title: 'IHS4 病灶加权计数（结节×1 + 脓肿×2 + 窦道×4）',
      shortTitle: 'IHS4计数',
      category: 'hs_activity_counts',
      unit: '分',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: null,
      note: '按国际 HS 客观计数公式（炎性结节×1 + 脓肿×2 + 引流窦道×4）汇总记录，供复诊时向医生展示病灶数量变化。'
    },
    {
      key: 'ACTIVE_LESION_REGIONS',
      title: '活跃受累部位分区数（腋下/腹股沟/臀部等）',
      shortTitle: '受累部位数',
      category: 'hs_activity_counts',
      unit: '区',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: null,
      note: '离散节点：记录当次发作或门诊体查涉及的独立解剖分区数（双侧腋下/腹股沟/臀部/乳房下/会阴）。'
    },

    /* 组 2：疼痛 NRS 与渗液日常观察 */
    {
      key: 'PAIN_NRS',
      title: '痛觉 NRS 数字评分（0–10 分）',
      shortTitle: '痛觉NRS',
      category: 'pain_drainage_obs',
      unit: '分',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b95023',
      ctcaeTerm: 'Pain',
      note: '0=无痛，10=剧烈难以忍受的疼痛；记录每日最痛时段或活动牵拉时痛感，详细日记默认私密隔离。'
    },
    {
      key: 'DRAINAGE_SCORE',
      title: '渗液评分（0–3 级日常观察）',
      shortTitle: '渗液评分',
      category: 'pain_drainage_obs',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: 'Wound discharge',
      note: '离散节点（0–3）：0=干燥无渗出 · 1=偶见少量沾染 · 2=每日需更换敷料 · 3=大量渗液浸透敷料。'
    },
    {
      key: 'FLARE_DAYS_90D',
      title: '近 90 天累计发作天数（区间统计）',
      shortTitle: '90天发作天数',
      category: 'pain_drainage_obs',
      unit: '天',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: null,
      note: '根据本人记录的「发作—缓解」起止日期客观累计近 90 天处于发作期的天数。'
    },

    /* 组 3：炎症与血液学化验 */
    {
      key: 'CRP',
      title: 'C 反应蛋白（CRP / hs-CRP）',
      shortTitle: 'CRP',
      category: 'inflammation_labs',
      unit: 'mg/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#1e5a8a',
      ctcaeTerm: 'C-reactive protein',
      note: '常规参考区间 0–5 mg/L（不同医院方法与单位以化验单原文为准）。'
    },
    {
      key: 'ESR',
      title: '红细胞沉降率（血沉 ESR）',
      shortTitle: 'ESR血沉',
      category: 'inflammation_labs',
      unit: 'mm/h',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#6d5aa6',
      ctcaeTerm: 'ESR',
      note: '常规参考区间 0–20 mm/h（按性别/实验室参考值为准），与 CRP 同次化验并列回顾。'
    },
    {
      key: 'HGB',
      title: '血红蛋白（HGB）',
      shortTitle: '血红蛋白',
      category: 'inflammation_labs',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#2f855a',
      ctcaeTerm: 'Hemoglobin',
      note: '常规成人参考区间约 115–175 g/L；慢性反复化脓性炎症随访中常同步留存血常规血红蛋白。'
    },

    /* 组 4：体重 BMI 与代谢伴随监测 */
    {
      key: 'BMI',
      title: '体重指数（BMI）',
      shortTitle: 'BMI',
      category: 'metabolic_general',
      unit: 'kg/m²',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: 'Body mass index',
      note: '体重(kg) ÷ 身高(m)²；门诊营养与生活管理随访常见记录项。'
    },
    {
      key: 'WBC',
      title: '白细胞计数（WBC）',
      shortTitle: '白细胞WBC',
      category: 'metabolic_general',
      unit: '×10⁹/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#4f6b82',
      ctcaeTerm: 'White blood cell count',
      note: '常规参考区间约 3.5–9.5 ×10⁹/L；急性脓肿或感染排查时血常规记录项。'
    },
    {
      key: 'FASTING_GLUCOSE',
      title: '空腹血糖（GLU）',
      shortTitle: '空腹血糖',
      category: 'metabolic_general',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#9b4d6e',
      ctcaeTerm: 'Glucose',
      note: '常规空腹参考区间 3.9–6.1 mmol/L；HS 伴随代谢筛查随访留档项。'
    }
  ]

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT06956235',
      recordId: 'CTGOV:NCT06956235',
      title: 'Study to Evaluate Tulisokibart for Hidradenitis Suppurativa (MK-7240-012)',
      fullTitle: 'A Phase 2b, Randomized, Double-Blind, Placebo-Controlled Study to Evaluate the Efficacy and Safety of Tulisokibart in Participants With Moderate to Severe Hidradenitis Suppurativa',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['Tulisokibart (DRUG)', 'Placebo (DRUG)'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      phases: ['PHASE2'],
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      rawStatus: 'ACTIVE_NOT_RECRUITING',
      hasChinaSite: true,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT06956235',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT06956235'
    },
    {
      nctId: 'NCT05889182',
      recordId: 'CTGOV:NCT05889182',
      title: 'A Phase 3 Study to Evaluate the Efficacy and Safety of Povorcitinib in Patients With Moderate to Severe Hidradenitis Suppurativa (STOP-HS2)',
      fullTitle: 'A Phase 3, Randomized, Double-Blind, Placebo-Controlled, Multicenter Study to Evaluate the Efficacy and Safety of Povorcitinib (INCB054707) in Participants With Moderate to Severe Hidradenitis Suppurativa (STOP-HS2)',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['Povorcitinib (DRUG)', 'Placebo (DRUG)'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      phases: ['PHASE3'],
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      rawStatus: 'ACTIVE_NOT_RECRUITING',
      hasChinaSite: true,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05889182',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05889182'
    },
    {
      nctId: 'NCT07263230',
      recordId: 'CTGOV:NCT07263230',
      title: 'The Safety and Efficacy of Roflumilast Foam in HS',
      fullTitle: 'Open-Label Study Evaluating the Safety and Efficacy of Topical Roflumilast Foam 0.3% in Hidradenitis Suppurativa',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['Roflumilast Foam 0.3% (DRUG)'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      phases: ['PHASE2'],
      overallStatus: 'RECRUITING（登记状态，未核实）',
      rawStatus: 'RECRUITING',
      hasChinaSite: false,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT07263230',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT07263230'
    },
    {
      nctId: 'NCT03099980',
      recordId: 'CTGOV:NCT03099980',
      title: 'Exploratory Trial Evaluating Cosentyx (Secukinumab) for Patients With Moderate-to-Severe Hidradenitis Suppurativa',
      fullTitle: 'An Exploratory, Open-Label Study Evaluating Secukinumab in Moderate-to-Severe Hidradenitis Suppurativa',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['Secukinumab (BIOLOGICAL)'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      phases: ['PHASE2'],
      overallStatus: 'COMPLETED（登记状态，未核实）',
      rawStatus: 'COMPLETED',
      hasChinaSite: false,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03099980',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT03099980'
    },
    {
      nctId: 'NCT03001115',
      recordId: 'CTGOV:NCT03001115',
      title: 'Post-Marketing Surveillance of Adalimumab in Korean Hidradenitis Suppurativa Subjects',
      fullTitle: 'A Multicenter, Observational Post-Marketing Surveillance Study of Adalimumab in Korean Subjects With Hidradenitis Suppurativa',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['Adalimumab (BIOLOGICAL)'],
      studyType: 'OBSERVATIONAL',
      rawStudyType: 'OBSERVATIONAL',
      phase: 'OBSERVATIONAL',
      phases: ['OBSERVATIONAL'],
      overallStatus: 'COMPLETED（登记状态，未核实）',
      rawStatus: 'COMPLETED',
      hasChinaSite: false,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03001115',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT03001115'
    },
    {
      nctId: 'NCT03054155',
      recordId: 'CTGOV:NCT03054155',
      title: 'Treatment of Hidradenitis Suppurativa With Eth 755nm Alexandrite Laser',
      fullTitle: 'Clinical Trial of 755nm Alexandrite Laser Therapy for Mild-to-Moderate Hidradenitis Suppurativa',
      conditions: ['Hidradenitis Suppurativa'],
      interventions: ['755nm Alexandrite Laser (DEVICE)'],
      studyType: 'INTERVENTIONAL',
      rawStudyType: 'INTERVENTIONAL',
      phase: 'NA',
      phases: ['NA'],
      overallStatus: 'COMPLETED（登记状态，未核实）',
      rawStatus: 'COMPLETED',
      hasChinaSite: false,
      healthyVolunteers: false,
      isHsSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03054155',
      sourceUrl: 'https://clinicaltrials.gov/study/NCT03054155'
    }
  ]

  var profiles = [
    {
      id: 'profile-a',
      name: '陈默（初诊示例）',
      ageYears: 26,
      isDemo: true,
      tag: '26岁 · 腋下/腹股沟初诊建档示例 · 合成数据',
      headline: '初诊档案示例：既往曾 2 次被当作普通疖肿切开引流，2026-09 于三甲皮肤科确诊化脓性汗腺炎（Hurley Ⅰ→Ⅱ语境），目前口服多西环素疗程中。',
      anchorDate: '2026-09-12',
      anchorLabel: '皮肤科确诊随访起点',
      actionPlan: '皮肤科门诊嘱咐原话照录：「口服多西环素期间注意防晒与餐后整片吞服；若腋下或腹股沟出现剧痛搏动性大脓肿、高热寒战或 48 小时内迅速肿大，请及时前往皮肤科或急诊外科评估，不要自行挤压。」',
      dashKeys: ['HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE', 'CRP', 'ESR', 'HGB', 'BMI'],

      hsConfirmRecord: {
        confirmedOn: '2026-09-12',
        clinicBasisText: '皮肤科门诊记录原话：「双侧腋窝及左腹股沟反复深在性痛性结节伴局部破溃流脓 14 个月，查体见左侧腋下 1 处波动性脓肿、右侧腋下 2 处暗红色结节及 1 条短窦道瘢痕，符合化脓性汗腺炎（反常性痤疮）临床特征。」',
        ultrasoundBasisText: '高频皮肤超声（2026-09-14）：左侧腋下真皮深层及皮下见低回声炎性结节（12×7 mm），伴条状无回声窦道雏形（长约 9 mm），周边血流信号较丰富。',
        pathologyDrainText: '2025-11 外院普外科门诊急诊切开引流 1 次（当时按「腋下疖肿」处理，未送病理，细菌培养示凝固酶阴性葡萄球菌）。',
        misdiagnosisHistoryText: '2025-07 至 2026-06 期间曾先后在社区医院与普外科当作「毛囊炎」「皮脂腺囊肿伴感染」反复换药及 1 次切开引流。',
        hurleyContextText: '门诊病历标注：左侧腋下局部符合 Hurley Ⅱ 期语境，腹股沟呈 Hurley Ⅰ 期散在结节（仅照录医生语境，本台不做自动分级）。',
        involvedRegions: ['左侧腋下', '右侧腋下', '左侧腹股沟'],
        familyHistoryText: '否认明确直系亲属同类皮肤病史。',
        reportOrg: '示例医院皮肤科 / 超声科',
        reportRef: 'HS-DEMO-A-01'
      },

      flareEpisodes: [
        {
          id: 1,
          episodeKind: 'flare',
          startDate: '2026-11-18',
          endDate: null,
          bodyRegionsText: '左侧腋下、左侧腹股沟',
          hurleyContextText: '病历标注 Hurley Ⅱ 期语境',
          noduleCount: 2,
          abscessCount: 1,
          tunnelCount: 1,
          ihs4Count: 8,
          painNrs: 6.0,
          drainageScore: 2,
          soughtCareNote: '11-20 皮肤科门诊复诊换药，继续当前多西环素疗程。',
          org: '本人记录 + 门诊核对',
          note: '加班出差后左侧腋下再次肿痛破溃，需每日更换无菌敷料。'
        },
        {
          id: 2,
          episodeKind: 'remission',
          startDate: '2026-10-08',
          endDate: '2026-11-17',
          bodyRegionsText: '双侧腋下（稳定无新发脓肿）',
          hurleyContextText: '缓解期回顾',
          noduleCount: 1,
          abscessCount: 0,
          tunnelCount: 1,
          ihs4Count: 5,
          painNrs: 2.0,
          drainageScore: 1,
          soughtCareNote: '居家温和清洗与透气敷料护理，未额外急诊。',
          org: '本人记录',
          note: '持续多西环素第 4 周后压痛明显回落。'
        },
        {
          id: 3,
          episodeKind: 'flare',
          startDate: '2026-09-08',
          endDate: '2026-10-07',
          bodyRegionsText: '双侧腋下、左侧腹股沟',
          hurleyContextText: '初诊基线 Hurley Ⅱ 期语境',
          noduleCount: 3,
          abscessCount: 2,
          tunnelCount: 1,
          ihs4Count: 11,
          painNrs: 7.5,
          drainageScore: 2,
          soughtCareNote: '2026-09-12 皮肤科初诊确诊，行高频超声与血常规/CRP 检查。',
          org: '示例医院皮肤科',
          note: '初诊建档起点发作期。'
        }
      ],

      painDrainageLogs: [
        {
          id: 1,
          loggedOn: '2026-11-28',
          bodyRegion: '腋下',
          sideText: '左侧',
          painNrs: 6,
          drainageScore: 2,
          drainageCharacter: '淡黄白色脓血性渗出，微有异味',
          dressingNote: '早晚各更换 1 次硅胶泡沫敷料',
          soughtCareText: '未急诊，按原计划下周皮肤科复诊',
          private: true
        },
        {
          id: 2,
          loggedOn: '2026-11-20',
          bodyRegion: '腹股沟',
          sideText: '左侧',
          painNrs: 5,
          drainageScore: 1,
          drainageCharacter: '少量浆液血性渗液',
          dressingNote: '穿宽松纯棉内衣减少摩擦，局部外用莫匹罗星软膏',
          soughtCareText: '皮肤科门诊复查并留存超声申请',
          private: true
        }
      ],

      treatmentCourses: [
        {
          id: 1,
          courseKind: 'antibiotic_course',
          title: '抗生素疗程① 多西环素 12 周',
          regimenText: '盐酸多西环素肠溶胶囊 100 mg 口服 每日 2 次（照处方抄录，餐后半小时温水送服，避免平躺）。',
          startDate: '2026-09-14',
          endDate: null,
          doseScheduleNote: '第 11 周（计划 12 周评估）',
          injectionSiteNote: '口服疗程',
          toleranceNote: '前 2 周偶有轻度胃部不适，改随正餐后好转；未见光敏皮疹。',
          statusText: '在用中',
          org: '示例医院皮肤科',
          note: '以「一次疗程」为折叠记录单元'
        },
        {
          id: 2,
          courseKind: 'topical_care',
          title: '外用洗剂与克林霉素凝胶',
          regimenText: '过氧苯甲酰洗液外洗受累褶皱区 + 1% 磷酸克林霉素凝胶外涂（照处方抄录）。',
          startDate: '2026-09-14',
          endDate: null,
          doseScheduleNote: '每日早晚外用',
          injectionSiteNote: '双侧腋下、左腹股沟',
          toleranceNote: '局部轻度干燥，停洗剂 2 天后缓解。',
          statusText: '在用中',
          org: '示例医院皮肤科',
          note: '日常基础配合'
        }
      ],

      surgeryEvents: [
        {
          id: 1,
          eventDate: '2025-11-04',
          procedureKind: 'incision_drainage',
          bodyRegion: '左侧腋下',
          procedureNote: '外院门诊局麻下行左腋下脓肿切开引流术，排出脓液约 5 mL，留置油纱条引流（当时按普通疖肿处置）。',
          woundCareNote: '隔日门诊换药共 4 次，第 10 天创面闭合，3 个月后原位再次肿痛。',
          pathologyNote: '未送组织病理；分泌物培养凝固酶阴性葡萄球菌。',
          org: '外院普外科急诊',
          note: '确诊前按次记录'
        }
      ],

      ultrasoundFollowups: [
        {
          id: 1,
          screenedOn: '2026-09-14',
          bodyRegion: '双侧腋下及左侧腹股沟',
          sinusTractNote: '左腋下皮下见长约 9 mm 条状无回声窦道影，深达皮下脂肪浅层；右腋下仅见孤立结节。',
          fluidCollectionNote: '左腋下结节中央可见少量液化低回声，CDFI 周边可见点状血流信号。',
          nextDueNote: '医生建议口服疗程满 12 周复查高频超声对比。',
          org: '示例医院超声医学科',
          note: '初诊基线超声'
        }
      ],

      labs: [
        { metricKey: 'HURLEY_STAGE_CONTEXT', date: '2026-09-12', value: 2, unit: '期', carePhase: '初诊基线', method: '皮肤科病历原话', org: '示例医院皮肤科', note: '左侧腋下 Hurley Ⅱ 期语境' },
        { metricKey: 'HURLEY_STAGE_CONTEXT', date: '2026-11-20', value: 2, unit: '期', carePhase: '第10周复查', method: '皮肤科病历原话', org: '示例医院皮肤科', note: '维持 Hurley Ⅱ 期语境' },

        { metricKey: 'IHS4_COUNT', date: '2026-09-12', value: 11, unit: '分', carePhase: '初诊基线', method: '结节3×1+脓肿2×2+窦道1×4', org: '示例医院皮肤科', note: '初诊高峰' },
        { metricKey: 'IHS4_COUNT', date: '2026-10-15', value: 5, unit: '分', carePhase: '缓解期', method: '结节1×1+脓肿0+窦道1×4', org: '本人记录', note: '疼痛回落期' },
        { metricKey: 'IHS4_COUNT', date: '2026-11-20', value: 8, unit: '分', carePhase: '近期发作', method: '结节2×1+脓肿1×2+窦道1×4', org: '示例医院皮肤科', note: '左腋下再发' },

        { metricKey: 'ACTIVE_LESION_REGIONS', date: '2026-09-12', value: 3, unit: '区', carePhase: '初诊基线', method: '分区计数', org: '示例医院皮肤科', note: '双侧腋下+左腹股沟' },
        { metricKey: 'ACTIVE_LESION_REGIONS', date: '2026-11-20', value: 2, unit: '区', carePhase: '复诊', method: '分区计数', org: '示例医院皮肤科', note: '左腋下+左腹股沟' },

        { metricKey: 'PAIN_NRS', date: '2026-09-12', value: 7.5, unit: '分', carePhase: '初诊基线', method: 'NRS 0-10', org: '本人记录', note: '抬臂牵拉明显' },
        { metricKey: 'PAIN_NRS', date: '2026-10-15', value: 2.0, unit: '分', carePhase: '缓解期', method: 'NRS 0-10', org: '本人记录', note: '静息无痛' },
        { metricKey: 'PAIN_NRS', date: '2026-11-20', value: 6.0, unit: '分', carePhase: '近期发作', method: 'NRS 0-10', org: '本人记录', note: '左腋下胀痛' },

        { metricKey: 'DRAINAGE_SCORE', date: '2026-09-12', value: 2, unit: '级', carePhase: '初诊基线', method: '日常观察', org: '本人记录', note: '每日换敷料2次' },
        { metricKey: 'DRAINAGE_SCORE', date: '2026-10-15', value: 1, unit: '级', carePhase: '缓解期', method: '日常观察', org: '本人记录', note: '偶见少量渗出' },
        { metricKey: 'DRAINAGE_SCORE', date: '2026-11-20', value: 2, unit: '级', carePhase: '近期发作', method: '日常观察', org: '本人记录', note: '脓血性渗出' },

        { metricKey: 'FLARE_DAYS_90D', date: '2026-09-12', value: 38, unit: '天', carePhase: '初诊基线', method: '区间汇总', org: '本人记录', note: '近90天估算' },
        { metricKey: 'FLARE_DAYS_90D', date: '2026-11-20', value: 44, unit: '天', carePhase: '复诊', method: '区间汇总', org: '本人记录', note: '含9月与11月两次发作' },

        { metricKey: 'CRP', date: '2026-09-12', value: 18.4, unit: 'mg/L', carePhase: '初诊基线', method: '免疫比浊法', org: '示例医院检验科', note: '偏高于常规0-5参考' },
        { metricKey: 'CRP', date: '2026-11-20', value: 11.2, unit: 'mg/L', carePhase: '复诊', method: '免疫比浊法', org: '示例医院检验科', note: '同机构可比' },

        { metricKey: 'ESR', date: '2026-09-12', value: 26, unit: 'mm/h', carePhase: '初诊基线', method: '魏氏法', org: '示例医院检验科', note: '' },
        { metricKey: 'ESR', date: '2026-11-20', value: 19, unit: 'mm/h', carePhase: '复诊', method: '魏氏法', org: '示例医院检验科', note: '' },

        { metricKey: 'HGB', date: '2026-09-12', value: 138, unit: 'g/L', carePhase: '初诊基线', method: '血常规', org: '示例医院检验科', note: '' },
        { metricKey: 'HGB', date: '2026-11-20', value: 141, unit: 'g/L', carePhase: '复诊', method: '血常规', org: '示例医院检验科', note: '' },

        { metricKey: 'BMI', date: '2026-09-12', value: 25.8, unit: 'kg/m²', carePhase: '初诊基线', method: '门诊测量', org: '示例医院皮肤科', note: '身高175cm 体重79kg' },
        { metricKey: 'BMI', date: '2026-11-20', value: 25.2, unit: 'kg/m²', carePhase: '复诊', method: '居家测量', org: '本人记录', note: '体重77.2kg' },

        { metricKey: 'WBC', date: '2026-09-12', value: 9.8, unit: '×10⁹/L', carePhase: '初诊基线', method: '血常规', org: '示例医院检验科', note: '' },
        { metricKey: 'WBC', date: '2026-11-20', value: 8.1, unit: '×10⁹/L', carePhase: '复诊', method: '血常规', org: '示例医院检验科', note: '' },

        { metricKey: 'FASTING_GLUCOSE', date: '2026-09-12', value: 5.24, unit: 'mmol/L', carePhase: '初诊基线', method: '生化', org: '示例医院检验科', note: '' }
      ],

      meds: [
        { name: '盐酸多西环素肠溶胶囊', schedule: '100 mg 口服 每日2次（以处方为准）', since: '2026-09-14', note: '皮肤科初诊第1轮抗生素疗程（12周评估）' },
        { name: '1% 磷酸克林霉素凝胶', schedule: '每日早晚外涂受累褶皱区（以处方为准）', since: '2026-09-14', note: '配合过氧苯甲酰洗液' }
      ],

      hospitals: [
        { name: '示例大学附属医院（总院）', dept: '皮肤科 · 慢性炎症性皮肤病专病门诊', contact: '周二上午特需 / 周四下午专病' },
        { name: '示例大学附属医院（总院）', dept: '超声医学科（高频浅表超声）', contact: '门诊楼 3 层预约' }
      ],

      reports: [
        { title: '皮肤科初诊病历与皮损部位记录', kind: '皮肤科诊断病历', reportedOn: '2026-09-12', sourceState: '原件已登记', keyFinding: '双侧腋下及左腹股沟反复疼痛性结节、脓肿，病程 >14 个月，临床符合 HS 表现，门诊标注 Hurley Ⅱ 期语境。' },
        { title: '双侧腋下及腹股沟高频皮肤超声报告', kind: '高频皮肤超声', reportedOn: '2026-09-14', sourceState: '原件已登记', keyFinding: '左腋下皮下见 12×7 mm 低回声结节并 9 mm 条状无回声窦道雏形。' }
      ],

      docs: [
        { name: '2026-09-12_皮肤科初诊门诊病历.pdf', docType: '门诊病历原件', docDate: '2026-09-12', state: '已登记' },
        { name: '2026-09-14_浅表高频超声报告.pdf', docType: '影像报告原件', docDate: '2026-09-14', state: '已核对' },
        { name: '2026-11-20_血常规与CRP血沉化验单.txt', docType: '化验文本', docDate: '2026-11-20', state: '已核对' }
      ],

      visitPrep: [
        { kind: 'question', content: '多西环素满 12 周后若左侧腋下仍有渗液窦道，下一步评估是否需要更换方案或加做超声？', sourceRef: '疗程①第11周 + 11-20复发', addedOn: '2026-11-22', answeredOn: null },
        { kind: 'question', content: '使用生物制剂或维A酸前通常需要预先排查哪些感染和血象/肝功项目？', sourceRef: '复诊决策材料准备', addedOn: '2026-11-25', answeredOn: null }
      ],

      feelings: [
        { kind: 'flare_anxiety', notedOn: '2026-11-21', topic: '出差穿衬衫渗液顾虑', body: '刚确诊两个月还在摸索怎么贴敷料，出差穿浅色衬衫一直担心腋下渗液透出来，总要多带两件深色备用衣。', author: '陈默（本人私密）', private: true }
      ],

      savedTrials: [
        { nctId: 'NCT06956235', recordId: 'CTGOV:NCT06956235', snapshotDate: '2026-12-02', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    },

    {
      id: 'profile-b',
      name: '林夏（长期随访示例）',
      ageYears: 33,
      isDemo: true,
      tag: '33岁 · 4年长期随访 · 生物制剂按次 + 手术留痕 · 合成数据',
      headline: '长期随访示例：2022 年确诊 HS，历经多轮口服抗生素、切开引流及局部去顶术，2024 年起序贯使用生物制剂按次注射与高频超声追踪，近 90 天保持缓解。',
      anchorDate: '2026-09-18',
      anchorLabel: '最近一次缓解期起算',
      actionPlan: '皮肤科与外科联合随访原话照录：「每 2 周皮下注射司库奇尤单抗前核对体温与局部皮肤有无新发急性化脓性蜂窝织炎；若原有去顶术创面红肿加剧或伴发热 >38.0℃，暂停本次自行注射并联系主诊团队。」',
      dashKeys: ['HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE', 'CRP', 'ESR', 'HGB', 'BMI'],

      hsConfirmRecord: {
        confirmedOn: '2022-05-18',
        clinicBasisText: '皮肤科住院/专病病历原话：「双侧腋窝、双侧腹股沟及左臀部反复多发结节、脓肿伴互连窦道及条索状瘢痕 5 年余，既往误诊疖肿及肛周脓肿多次，临床确诊重度化脓性汗腺炎（反常性痤疮）。」',
        ultrasoundBasisText: '高频皮肤超声（2026-10-12 复查）：右腋下既往去顶术后区瘢痕稳定，未见新发活动性积液脓腔；左腹股沟残留 1 条短窦道（4 mm），周围血流信号较 2025 年明显减少。',
        pathologyDrainText: '2023-08 右腋下窦道去顶术病理原话：「真皮及皮下慢性化脓性肉芽肿性炎伴角质囊肿及窦道形成，符合化脓性汗腺炎改变，未见恶性肿瘤细胞。」',
        misdiagnosisHistoryText: '2017–2021 年多次于外科行切开引流（累计 4 次），直到 2022-05 转入皮肤科专病门诊才明确 HS 诊断。',
        hurleyContextText: '基线病历标注 Hurley Ⅲ 期（右腋下）/ Ⅱ 期（左腹股沟、左臀部）；经去顶术与生物制剂长期随访后，2026-10 门诊记录「右侧腋下术后瘢痕期，整体活跃病灶明显减少」。',
        involvedRegions: ['右侧腋下', '左侧腋下', '左侧腹股沟', '右侧腹股沟', '左臀部'],
        familyHistoryText: '母亲年轻时偶有腋下痛性结节自愈史（未正式就诊）。',
        reportOrg: '示例皮肤病专科医院',
        reportRef: 'HS-DEMO-B-04'
      },

      flareEpisodes: [
        {
          id: 1,
          episodeKind: 'remission',
          startDate: '2026-09-18',
          endDate: null,
          bodyRegionsText: '全部受累区目前无新发脓肿',
          hurleyContextText: '稳定随访期',
          noduleCount: 1,
          abscessCount: 0,
          tunnelCount: 0,
          ihs4Count: 1,
          painNrs: 1.0,
          drainageScore: 0,
          soughtCareNote: '2026-10-12 常规高频超声与血常规复查。',
          org: '示例皮肤病专科医院',
          note: '维持司库奇尤单抗按次注射，无渗液。'
        },
        {
          id: 2,
          episodeKind: 'flare',
          startDate: '2026-08-22',
          endDate: '2026-09-17',
          bodyRegionsText: '左侧腹股沟',
          hurleyContextText: '局部 Hurley Ⅱ 期语境',
          noduleCount: 2,
          abscessCount: 1,
          tunnelCount: 1,
          ihs4Count: 8,
          painNrs: 5.5,
          drainageScore: 2,
          soughtCareNote: '2026-08-25 门诊予病灶内曲安奈德注射 1 次 + 短期莫匹罗星护理，未切开。',
          org: '示例皮肤病专科医院',
          note: '夏季高温潮湿后左腹股沟短暂发作 26 天后消退。'
        },
        {
          id: 3,
          episodeKind: 'flare',
          startDate: '2025-11-02',
          endDate: '2025-12-10',
          bodyRegionsText: '左侧腋下、左臀部',
          hurleyContextText: '转换生物制剂前 Hurley Ⅱ–Ⅲ 期语境',
          noduleCount: 4,
          abscessCount: 2,
          tunnelCount: 2,
          ihs4Count: 16,
          painNrs: 7.0,
          drainageScore: 3,
          soughtCareNote: '阿达木单抗维持期出现反复发作，2025-12 医生评估调整为司库奇尤单抗（前置完成结核 T-SPOT 与乙肝筛查）。',
          org: '示例皮肤病专科医院',
          note: '2025 年底方案切换节点。'
        }
      ],

      painDrainageLogs: [
        {
          id: 1,
          loggedOn: '2026-11-26',
          bodyRegion: '腹股沟',
          sideText: '左侧',
          painNrs: 1,
          drainageScore: 0,
          drainageCharacter: '干燥无渗液',
          dressingNote: '日常透气衣物，无需贴敷料',
          soughtCareText: '正常随访',
          private: true
        },
        {
          id: 2,
          loggedOn: '2026-08-26',
          bodyRegion: '腹股沟',
          sideText: '左侧',
          painNrs: 6,
          drainageScore: 2,
          drainageCharacter: '少量脓性渗出',
          dressingNote: '高吸水性薄型泡沫贴，每日更换 2 次',
          soughtCareText: '门诊行局部病灶内激素注射 1 次',
          private: true
        }
      ],

      treatmentCourses: [
        {
          id: 1,
          courseKind: 'biologic_secukinumab',
          title: '司库奇尤单抗按次注射',
          regimenText: '司库奇尤单抗注射液 300 mg 皮下注射，负荷期第 0/1/2/3/4 周后每 4 周（按处方调整为每 2 周）维持（以处方为准）。',
          startDate: '2025-12-18',
          endDate: null,
          doseScheduleNote: '累计已按次留痕 24 针（最近一次 2026-11-24 左上臂皮下）',
          injectionSiteNote: '腹部脐周左右与上臂外侧轮换注射',
          toleranceNote: '注射部位偶有 10 分钟轻微刺痛；每半年复查血常规与肝肾功平稳。',
          statusText: '在用中',
          org: '示例皮肤病专科医院',
          note: '生物制剂注射按次留痕'
        },
        {
          id: 2,
          courseKind: 'biologic_adalimumab',
          title: '阿达木单抗按次注射历程',
          regimenText: '阿达木单抗注射液（第 0 周 160 mg，第 2 周 80 mg，第 4 周起 40 mg 每周一次皮下注射，以处方为准）。',
          startDate: '2024-03-10',
          endDate: '2025-12-10',
          doseScheduleNote: '维持约 21 个月后因 2025-11 复发由医生调整方案',
          injectionSiteNote: '大腿前外侧与腹部轮换',
          toleranceNote: '未发生严重感染；后期出现控制力度下降。',
          statusText: '已按医嘱停用',
          org: '示例皮肤病专科医院',
          note: '上一阶段生物制剂'
        },
        {
          id: 3,
          courseKind: 'antibiotic_course',
          title: '抗生素疗程② 克林霉素+利福平',
          regimenText: '盐酸克林霉素 + 利福平联合口服 10 周（照当时处方抄录，以处方为准）。',
          startDate: '2023-10-05',
          endDate: '2023-12-14',
          doseScheduleNote: '完整完成 10 周疗程',
          injectionSiteNote: '口服疗程',
          toleranceNote: '尿液呈橘红色（利福平已知现象，医生已提前告知）；第 6 周有轻度腹泻。',
          statusText: '已完成疗程',
          org: '示例皮肤病专科医院',
          note: '折叠疗程记录'
        },
        {
          id: 4,
          courseKind: 'antibiotic_course',
          title: '抗生素疗程① 多西环素 12 周',
          regimenText: '多西环素 100 mg 每日 2 次口服 12 周（照当时处方抄录）。',
          startDate: '2022-05-20',
          endDate: '2022-08-12',
          doseScheduleNote: '完整完成 12 周初治口服疗程',
          injectionSiteNote: '口服疗程',
          toleranceNote: '轻度反酸，随餐缓解。',
          statusText: '已完成疗程',
          org: '示例皮肤病专科医院',
          note: '折叠疗程记录'
        }
      ],

      surgeryEvents: [
        {
          id: 1,
          eventDate: '2023-08-15',
          procedureKind: 'deroofing',
          bodyRegion: '右侧腋下',
          procedureNote: '局麻下行右腋下主窦道去顶术（Deroofing），敞开窦道顶壁并刮除凝胶样肉芽组织，创面二期愈合。',
          woundCareNote: '凡士林纱布+藻酸盐敷料每日换药 2 周，第 5 周基本完全上皮化，至今右腋下无原位复发。',
          pathologyNote: '病理见慢性化脓性肉芽肿性炎及窦道衬里上皮。',
          org: '示例皮肤病专科医院皮肤外科',
          note: '外科去顶术按次留痕'
        },
        {
          id: 2,
          eventDate: '2022-11-08',
          procedureKind: 'incision_drainage',
          bodyRegion: '左臀部',
          procedureNote: '急性臀部脓肿切开引流 1 次，缓解局部张力与剧痛。',
          woundCareNote: '生理盐水冲洗+引流条更换 5 次，12 天愈合。',
          pathologyNote: '未送病理。',
          org: '示例综合医院急诊外科',
          note: '急性期 I&D 按次记录'
        }
      ],

      ultrasoundFollowups: [
        {
          id: 1,
          screenedOn: '2026-10-12',
          bodyRegion: '双侧腋下、左腹股沟',
          sinusTractNote: '右腋下术后瘢痕条索，无活动性窦道；左腹股沟残余 4 mm 短窦道，较 2025-11（11 mm）明显缩小。',
          fluidCollectionNote: '各区均未见明显液化脓腔，CDFI 无明显异常血流信号。',
          nextDueNote: '医生嘱 6 个月后常规复查浅表高频超声。',
          org: '示例皮肤病专科医院超声科',
          note: '年度超声对比'
        },
        {
          id: 2,
          screenedOn: '2025-11-18',
          bodyRegion: '双侧腋下、左腹股沟、左臀部',
          sinusTractNote: '左腋下见 14 mm 互连窦道，左腹股沟见 11 mm 窦道。',
          fluidCollectionNote: '左腋下伴 15×8 mm 低回声积液，周边血流信号Ⅱ级。',
          nextDueNote: '作为调整生物制剂方案前影像基线。',
          org: '示例皮肤病专科医院超声科',
          note: '换药前超声基线'
        }
      ],

      labs: [
        { metricKey: 'HURLEY_STAGE_CONTEXT', date: '2025-11-18', value: 3, unit: '期', carePhase: '复发换药前', method: '病历原文', org: '示例皮肤病专科医院', note: 'Hurley Ⅱ-Ⅲ 期语境' },
        { metricKey: 'HURLEY_STAGE_CONTEXT', date: '2026-08-25', value: 2, unit: '期', carePhase: '夏季小发作', method: '病历原文', org: '示例皮肤病专科医院', note: 'Hurley Ⅱ 期语境' },
        { metricKey: 'HURLEY_STAGE_CONTEXT', date: '2026-10-12', value: 2, unit: '期', carePhase: '稳定随访', method: '病历原文', org: '示例皮肤病专科医院', note: '瘢痕稳定期' },

        { metricKey: 'IHS4_COUNT', date: '2025-11-18', value: 16, unit: '分', carePhase: '方案切换前', method: '结节4+脓肿2+窦道2', org: '示例皮肤病专科医院', note: '高活动期' },
        { metricKey: 'IHS4_COUNT', date: '2026-03-15', value: 7, unit: '分', carePhase: '司库第12周', method: '结节3+脓肿0+窦道1', org: '示例皮肤病专科医院', note: '明显下降' },
        { metricKey: 'IHS4_COUNT', date: '2026-08-25', value: 8, unit: '分', carePhase: '夏季发作', method: '结节2+脓肿1+窦道1', org: '示例皮肤病专科医院', note: '左腹股沟短暂波动' },
        { metricKey: 'IHS4_COUNT', date: '2026-10-12', value: 1, unit: '分', carePhase: '稳定随访', method: '结节1+脓肿0+窦道0', org: '示例皮肤病专科医院', note: '维持极低活动度' },

        { metricKey: 'ACTIVE_LESION_REGIONS', date: '2025-11-18', value: 3, unit: '区', carePhase: '方案切换前', method: '分区计数', org: '示例皮肤病专科医院', note: '左腋+左腹股沟+臀' },
        { metricKey: 'ACTIVE_LESION_REGIONS', date: '2026-03-15', value: 1, unit: '区', carePhase: '司库第12周', method: '分区计数', org: '示例皮肤病专科医院', note: '左腹股沟' },
        { metricKey: 'ACTIVE_LESION_REGIONS', date: '2026-10-12', value: 1, unit: '区', carePhase: '稳定随访', method: '分区计数', org: '本人记录', note: '单发小结节' },

        { metricKey: 'PAIN_NRS', date: '2025-11-18', value: 7.0, unit: '分', carePhase: '方案切换前', method: 'NRS 0-10', org: '本人记录', note: '夜间影响翻身' },
        { metricKey: 'PAIN_NRS', date: '2026-03-15', value: 2.0, unit: '分', carePhase: '司库第12周', method: 'NRS 0-10', org: '本人记录', note: '' },
        { metricKey: 'PAIN_NRS', date: '2026-08-25', value: 5.5, unit: '分', carePhase: '夏季发作', method: 'NRS 0-10', org: '本人记录', note: '' },
        { metricKey: 'PAIN_NRS', date: '2026-10-12', value: 1.0, unit: '分', carePhase: '稳定随访', method: 'NRS 0-10', org: '本人记录', note: '日常无明显痛感' },

        { metricKey: 'DRAINAGE_SCORE', date: '2025-11-18', value: 3, unit: '级', carePhase: '方案切换前', method: '日常观察', org: '本人记录', note: '大量渗液' },
        { metricKey: 'DRAINAGE_SCORE', date: '2026-03-15', value: 1, unit: '级', carePhase: '司库第12周', method: '日常观察', org: '本人记录', note: '微量沾染' },
        { metricKey: 'DRAINAGE_SCORE', date: '2026-08-25', value: 2, unit: '级', carePhase: '夏季发作', method: '日常观察', org: '本人记录', note: '敷料每日2换' },
        { metricKey: 'DRAINAGE_SCORE', date: '2026-10-12', value: 0, unit: '级', carePhase: '稳定随访', method: '日常观察', org: '本人记录', note: '无渗液' },

        { metricKey: 'FLARE_DAYS_90D', date: '2025-11-18', value: 62, unit: '天', carePhase: '方案切换前', method: '区间汇总', org: '本人记录', note: '' },
        { metricKey: 'FLARE_DAYS_90D', date: '2026-03-15', value: 18, unit: '天', carePhase: '司库第12周', method: '区间汇总', org: '本人记录', note: '' },
        { metricKey: 'FLARE_DAYS_90D', date: '2026-10-12', value: 26, unit: '天', carePhase: '稳定随访', method: '区间汇总', org: '本人记录', note: '含8-9月发作' },
        { metricKey: 'FLARE_DAYS_90D', date: '2026-12-02', value: 15, unit: '天', carePhase: '最新统计', method: '区间汇总', org: '本人记录', note: '近75天稳定' },

        { metricKey: 'CRP', date: '2025-11-18', value: 29.5, unit: 'mg/L', carePhase: '方案切换前', method: '免疫比浊法', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'CRP', date: '2026-03-15', value: 8.6, unit: 'mg/L', carePhase: '司库第12周', method: '免疫比浊法', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'CRP', date: '2026-08-25', value: 14.0, unit: 'mg/L', carePhase: '夏季发作', method: '免疫比浊法', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'CRP', date: '2026-10-12', value: 4.1, unit: 'mg/L', carePhase: '稳定随访', method: '免疫比浊法', org: '示例皮肤病专科医院', note: '回落至参考区间内' },

        { metricKey: 'ESR', date: '2025-11-18', value: 42, unit: 'mm/h', carePhase: '方案切换前', method: '魏氏法', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'ESR', date: '2026-03-15', value: 22, unit: 'mm/h', carePhase: '司库第12周', method: '魏氏法', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'ESR', date: '2026-10-12', value: 14, unit: 'mm/h', carePhase: '稳定随访', method: '魏氏法', org: '示例皮肤病专科医院', note: '' },

        { metricKey: 'HGB', date: '2025-11-18', value: 112, unit: 'g/L', carePhase: '方案切换前', method: '血常规', org: '示例皮肤病专科医院', note: '略低于参考下限' },
        { metricKey: 'HGB', date: '2026-03-15', value: 121, unit: 'g/L', carePhase: '司库第12周', method: '血常规', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'HGB', date: '2026-10-12', value: 129, unit: 'g/L', carePhase: '稳定随访', method: '血常规', org: '示例皮肤病专科医院', note: '' },

        { metricKey: 'BMI', date: '2025-11-18', value: 26.8, unit: 'kg/m²', carePhase: '方案切换前', method: '门诊测量', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'BMI', date: '2026-03-15', value: 25.9, unit: 'kg/m²', carePhase: '司库第12周', method: '居家测量', org: '本人记录', note: '' },
        { metricKey: 'BMI', date: '2026-10-12', value: 24.9, unit: 'kg/m²', carePhase: '稳定随访', method: '门诊测量', org: '示例皮肤病专科医院', note: '已戒烟并调整饮食' },

        { metricKey: 'WBC', date: '2025-11-18', value: 11.4, unit: '×10⁹/L', carePhase: '方案切换前', method: '血常规', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'WBC', date: '2026-10-12', value: 6.9, unit: '×10⁹/L', carePhase: '稳定随访', method: '血常规', org: '示例皮肤病专科医院', note: '' },

        { metricKey: 'FASTING_GLUCOSE', date: '2025-11-18', value: 5.58, unit: 'mmol/L', carePhase: '方案切换前', method: '生化', org: '示例皮肤病专科医院', note: '' },
        { metricKey: 'FASTING_GLUCOSE', date: '2026-10-12', value: 5.12, unit: 'mmol/L', carePhase: '稳定随访', method: '生化', org: '示例皮肤病专科医院', note: '' }
      ],

      meds: [
        { name: '司库奇尤单抗注射液', schedule: '300 mg 每 2 周皮下注射 1 次（以处方为准）', since: '2025-12-18', note: '需冷链 2–8℃ 保存，注射前核对体温与皮肤感染情况' },
        { name: '温和抗菌皮肤清洁洗液', schedule: '每日沐浴时局部温和清洗（以处方为准）', since: '2022-05-20', note: '避免用力搓洗' }
      ],

      hospitals: [
        { name: '示例皮肤病专科医院', dept: '慢性炎症性皮肤病 / 生物制剂专病门诊', contact: '每周三全天复诊' },
        { name: '示例皮肤病专科医院', dept: '皮肤外科（去顶术与创面换药中心）', contact: '门诊楼 2 层' }
      ],

      reports: [
        { title: '右腋下窦道去顶术病理检查报告', kind: '手术与病理记录', reportedOn: '2023-08-19', sourceState: '原件已登记', keyFinding: '真皮及皮下慢性化脓性肉芽肿性炎伴角质囊肿及窦道形成，符合 HS 改变。' },
        { title: '2026-10 年度高频皮肤超声对比报告', kind: '高频皮肤超声', reportedOn: '2026-10-12', sourceState: '原件已登记', keyFinding: '右腋下术后瘢痕稳定；左腹股沟短窦道缩至 4 mm，无新发积液脓腔。' }
      ],

      docs: [
        { name: '2023-08-19_右腋下窦道去顶术病理报告.pdf', docType: '病理报告原件', docDate: '2023-08-19', state: '已核对' },
        { name: '2025-11-18_T-SPOT与乙肝生物制剂前筛查.pdf', docType: '筛查报告原件', docDate: '2025-11-18', state: '已核对' },
        { name: '2026-10-12_高频皮肤超声与血常规CRP报告.pdf', docType: '复查报告原件', docDate: '2026-10-12', state: '已核对' }
      ],

      visitPrep: [
        { kind: 'question', content: '司库奇尤单抗维持稳定满 1 年后，注射频次是维持每 2 周还是由医生评估调整间隔？', sourceRef: '2026-10 超声及 CRP 回落至 4.1 mg/L', addedOn: '2026-11-26', answeredOn: null },
        { kind: 'checklist', content: '携带 2025-11 与 2026-10 两次浅表高频超声对照报告原件供医生对比窦道厚度', sourceRef: '超声随访记录', addedOn: '2026-11-28', answeredOn: null }
      ],

      feelings: [
        { kind: 'sleep_pain', notedOn: '2026-08-27', topic: '夏季复发时的挫败感', body: '稳定了半年多一到八月闷热又肿起来，那几天心里突然很慌，怕生物制剂又失效了；好在这次很快消下去了。', author: '林夏（本人私密）', private: true }
      ],

      savedTrials: [
        { nctId: 'NCT05889182', recordId: 'CTGOV:NCT05889182', snapshotDate: '2026-12-02', tierLabel: '字段都对得上', matchedCount: 3, checkedCount: 3, unknownCount: 1, statusNote: '登记状态，未核实' }
      ]
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
