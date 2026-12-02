/* 化脓性汗腺炎（Hidradenitis Suppurativa，HS · 小汗宝 HidraPal）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者个人随记与科普视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 化脓性汗腺炎（HS）数据层红线（0 主观判断列）：
 *   A. 全库不设任何主观判断类、综合评分推算类或入选资格类列名；
 *   B. Hurley 轻重描述与皮肤科确诊依据、高频超声、切开引流/手术记录仅原话照录，工作台绝不自动分级；
 *   C. 4 大分组 12 项核心指标（含 HURLEY_STAGE_CONTEXT / ACTIVE_LESION_REGIONS / DRAINAGE_SCORE 离散散点）仅存客观测量值与报告自带参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（hs_pain_drainage_logs 与 feelings_logs 缺省为 1），
 *      看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 26岁 · 初诊建档示例 / 33岁 · 长期随访示例）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- HS 确诊或随访起点日期（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「皮肤科确诊随访起点」「长期随访锚点」
  action_plan   TEXT,            -- 医生随访与应急就医计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 4大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联标准术语，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 初诊基线 / 发作期 / 缓解期 / 生物制剂随访 / 年度复查
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 检验方法/患者日常观察/门诊测定
  org           TEXT,            -- 检验/影像机构或「本人记录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、化脓性汗腺炎（HS）专属临床实体（6） ---------- */

/* 1. 确诊依据、误诊留痕与受累部位背景原话照录 */
CREATE TABLE IF NOT EXISTS hs_confirm_records (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  confirmed_on             TEXT,            -- 皮肤科确诊或基线归档日期
  clinic_basis_text        TEXT NOT NULL,   -- 皮肤科门诊确诊记录与典型皮损描述原话
  ultrasound_basis_text    TEXT,            -- 高频皮肤超声基线原话
  pathology_drain_text     TEXT,            -- 既往切开引流/病理/细菌培养原话照录
  misdiagnosis_history_text TEXT,           -- 确诊前曾被当作普通疖肿/囊肿等的经过留痕
  hurley_context_text      TEXT,            -- 医生病历标注 Hurley 语境原话（仅对照，不自动判定）
  involved_regions_json    TEXT,            -- JSON 数组：受累部位分区（腋下/腹股沟/臀部/乳房下/会阴）
  family_history_text      TEXT,            -- 家族类似皮肤病史原话
  report_org               TEXT,
  report_ref               TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER,
  created_on               TEXT
);

/* 2. 发作—缓解区间与病灶客观计数记录 */
CREATE TABLE IF NOT EXISTS hs_flare_episodes (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  episode_kind        TEXT NOT NULL,     -- flare（发作期） / remission（缓解期）
  start_date          TEXT NOT NULL,
  end_date            TEXT,              -- NULL 表示仍在持续中
  body_regions_text   TEXT NOT NULL,     -- 受累部位及左右侧（如 双侧腋下、左腹股沟）
  hurley_context_text TEXT,              -- 医生本次门诊所写 Hurley 语境原文（可选）
  nodule_count        INTEGER,           -- 炎性结节个数（×1）
  abscess_count       INTEGER,           -- 脓肿个数（×2）
  tunnel_count        INTEGER,           -- 引流窦道个数（×4）
  ihs4_count          INTEGER,           -- IHS4 客观加权计数（结节×1+脓肿×2+窦道×4）
  pain_nrs            REAL,              -- 疼痛 NRS（0–10）
  drainage_score      INTEGER,           -- 渗液评分（0–3）
  sought_care_note    TEXT,              -- 是否就医与处理原话
  org                 TEXT,
  note                TEXT,
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER,
  created_on          TEXT
);

/* 3. 疼痛（0–10）与引流日记（默认 is_private=1 私密隔离） */
CREATE TABLE IF NOT EXISTS hs_pain_drainage_logs (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key        TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on          TEXT NOT NULL,
  body_region        TEXT NOT NULL,     -- 腋下 / 腹股沟 / 臀部 / 乳房下 / 会阴 / 其他
  side_text          TEXT,              -- 左侧 / 右侧 / 双侧 / 中线
  pain_nrs           REAL,              -- 疼痛数字评分（0–10）
  drainage_score     INTEGER,           -- 渗液量评分（0–3）
  drainage_character TEXT,              -- 渗液性状客观描述（浆液性/脓性/血性/无）
  dressing_note      TEXT,              -- 敷料更换频次与局部护理记录
  sought_care_text   TEXT,              -- 是否前往急诊/皮肤科处理
  is_private         INTEGER NOT NULL DEFAULT 1,
  ver                INTEGER NOT NULL DEFAULT 1,
  superseded_by      INTEGER,
  created_on         TEXT
);

/* 4. 抗生素疗程（按次折叠）与生物制剂注射按次历程（同步一图秀泳道） */
CREATE TABLE IF NOT EXISTS hs_treatment_courses (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind         TEXT NOT NULL,     -- antibiotic_course / biologic_adalimumab / biologic_secukinumab / biologic_bimekizumab / retinoid_hormone / topical_care / other
  title               TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text        TEXT,              -- 照处方抄录的完整医嘱原话（不换算剂量、不给加减量建议）
  start_date          TEXT NOT NULL,
  end_date            TEXT,              -- NULL 表示在用中
  dose_schedule_note  TEXT,              -- 疗程或注射频次记录原话
  injection_site_note TEXT,              -- 注射部位轮换或口服随餐方式原话
  tolerance_note      TEXT,              -- 胃肠道耐受/注射部位反应/伴随情况原话
  status_text         TEXT,              -- 在用中 / 已完成疗程 / 按医嘱停用
  org                 TEXT,
  note                TEXT,
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER,
  created_on          TEXT
);

/* 5. 手术、切开引流（I&D）、去顶术与换药按次记录 */
CREATE TABLE IF NOT EXISTS hs_surgery_drainage_events (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key     TEXT NOT NULL REFERENCES subjects(profile_key),
  event_date      TEXT NOT NULL,
  procedure_kind  TEXT NOT NULL,       -- incision_drainage（切开引流） / deroofing（去顶术） / excision（局部切除） / laser_procedure / dressing_clinic
  body_region     TEXT NOT NULL,       -- 手术/操作部位
  procedure_note  TEXT,                -- 手术或门诊操作记录原话
  wound_care_note TEXT,                -- 术后换药、填塞与愈合进程记录
  pathology_note  TEXT,                -- 术中培养或送检病理原文
  org             TEXT,
  note            TEXT,
  is_private      INTEGER NOT NULL DEFAULT 0,
  ver             INTEGER NOT NULL DEFAULT 1,
  superseded_by   INTEGER
);

/* 6. 高频皮肤超声与随访复查节律 */
CREATE TABLE IF NOT EXISTS hs_ultrasound_followups (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  screened_on           TEXT NOT NULL,
  body_region           TEXT NOT NULL, -- 检查部位
  sinus_tract_note      TEXT,          -- 超声报告窦道深度/分支原话照录
  fluid_collection_note TEXT,          -- 积液/脓腔大小与血供信号原话照录
  next_due_note         TEXT,          -- 下次超声复查安排原话
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / flare_anxiety / social_work / sleep_pain
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 发作期疼痛情绪 / 衣物渗液尴尬 / 手术前犹豫
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 皮肤科诊断病历 / 高频皮肤超声 / 血常规与炎症指标 / 手术与引流记录
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录（以处方为准）
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_hs_confirm_profile ON hs_confirm_records(profile_key, confirmed_on);
CREATE INDEX IF NOT EXISTS idx_hs_flare_profile ON hs_flare_episodes(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_hs_pain_drain_profile ON hs_pain_drainage_logs(profile_key, logged_on, is_private);
CREATE INDEX IF NOT EXISTS idx_hs_treatments_profile ON hs_treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_hs_surgery_profile ON hs_surgery_drainage_events(profile_key, event_date);
CREATE INDEX IF NOT EXISTS idx_hs_us_profile ON hs_ultrasound_followups(profile_key, screened_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
