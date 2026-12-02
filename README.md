# 小汗宝 HidraPal · 化脓性汗腺炎（HS）个人工作台

> `API_PREFIX = 'hs'` ｜ `PLUGIN_ID = 'hs-main'` ｜ `DB_FILE = 'hs_workbench.sqlite'`

本机优先的化脓性汗腺炎（Hidradenitis Suppurativa，HS / 反常性痤疮）个人健康工作台，坚持**患者记录事实、诊疗决策归医生**的三层信息边界：
- **确诊依据与误诊留痕**：原样抄录皮肤科门诊诊断依据、高频超声、既往切开引流/病理与确诊前弯路经历；
- **发作—缓解与受累部位分区**：按日期区间记录发作与缓解天数、受累解剖分区（腋下/腹股沟/臀部/乳房下/会阴）与 IHS4 客观病灶计数（Hurley 轻重仅作病历语境照录，不做自动分级）；
- **疼痛与引流日记（默认私密隔离）**：`is_private=1` 缺省标记，看板公开摘要 / 复诊导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制过滤；
- **抗生素疗程折叠、生物制剂与手术按次留痕**：抗生素以单次疗程折叠展示，生物制剂注射与切开引流/去顶术按次留痕，高频皮肤超声随访对比；
- **临床试验真实快照粗筛**：落盘 ClinicalTrials.gov 30 条真实 HS 研究快照（`data/trials-2026.json`，库内检索共 292 条），登记状态一律标注「未核实」。

## 疾病概要

> 与看板顶栏的「?」同源：数据在 `prototypes/v0.1/primer-data.js`（`window.DISEASE_PRIMER`），四段顺序固定。
> 概要整体属第 ② 层（解释）：不生成任何针对个人的判断。

### 定义

化脓性汗腺炎（Hidradenitis Suppurativa，HS），在国内皮肤科文献中也常称反常性痤疮（Acne Inversa），是一种以毛囊闭锁为核心始动环节的慢性、反复发作性炎症性皮肤病，主要累及腋窝、腹股沟、会阴/肛周、臀部与乳房下皱褶等间擦部位，表现为深在性疼痛性结节、脓肿、引流窦道及纤维化瘢痕。

### 医学资料规范和指南情况

| 机构 / 出处 | 文件 | 版本 / 年份 | 原件 | 本台用途 |
|---|---|---|---|---|
| NCBI Bookshelf · StatPearls | Hidradenitis Suppurativa（NBK534867） | 持续更新全文页 | 原件已取得（全文页） | 毛囊闭锁机制、受累部位、Hurley 语境与综合管理框架 |
| JEADV（Kimball AB 等） | Secukinumab efficacy in patients with HS assessed by IHS4（PMC12291009） | 2025-08 | 原件已取得（PMC 全文） | IHS4 结节/脓肿/窦道加权计数定义 |
| Dermatology（van Straalen KR 等） | External Validation of the IHS4-55 in a European Antibiotic-Treated HS Cohort（PMC10332479） | 2023 | 原件已取得（PMC 全文） | 抗生素疗程随访与 IHS4 客观测算旁证 |
| JEADV（BE HEARD I & II） | Bimekizumab efficacy using IHS4 outcomes in HS（PMC13802555） | 2026 | 原件已取得（PMC 全文） | 生物制剂 III 期研究随访维度对照 |
| ClinicalTrials.gov | Hidradenitis Suppurativa 临床试验数据库 | 2026-12-02 快照（292 条） | 官方登记库入口 | 临床试验粗筛模块 30 条真实 NCT 样本源 |
| 中华皮肤科杂志 | 中国反常性痤疮/化脓性汗腺炎诊疗专家共识（2021 版） | 2021-02 | 仅题录（需期刊订阅） | 中文疾病命名与国内分层管理语境参考 |

### 目前治疗全景概要

按「日常基础护理、局部用药、系统药物与外科处置」类别整理临床常见手段（不涉及具体药名剂量推荐或疗效排序）：
- **日常皮肤护理与诱因管理**：温和清洁、透气温软敷料、疼痛与渗液观察记录（默认私密）、戒烟与减少摩擦；
- **局部与系统药物干预**：局部外用抗菌制剂、病灶内激素注射、口服抗生素单次疗程、生物制剂靶向抗炎（按注射时间部位留痕）及内分泌/维 A 酸类医嘱抄录；
- **外科操作、光电与影像评估**：急性切开引流（I&D）、窦道去顶术（Deroofing）、局部扩大切除、光电治疗与高频皮肤超声评估。

> 以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。

### 发展趋势

1. **2021-02**：《中华皮肤科杂志》发表《中国反常性痤疮/化脓性汗腺炎诊疗专家共识（2021 版）》。
2. **2023**：Dermatology（PMC10332479）发表欧洲抗生素队列 IHS4-55 外部验证研究。
3. **2023–2024**：IL-17A 与 IL-17A/F 生物制剂完成中重度 HS III 期临床随访并在多国获批相关适应证。
4. **2025-08**：JEADV（PMC12291009）发表 SUNSHINE/SUNRISE 事后分析。
5. **2026-12-02**：ClinicalTrials.gov 以「Hidradenitis Suppurativa」条件实测共登记 292 项研究。

## 原型与生产架构

- **HTML 交互原型**：双击 `prototypes/v0.1/index.html` 即可打开（`file://` 下无 `import`、无 `fetch`），含 4 组 12 张 3D 翻转指标卡、一图秀、疾病概要「?」、资料抽取、临床试验粗筛与私密隔离区。
- **生产工作台**：24 张 SQLite 表（`schema/0001_initial.sql`，0 主观判断列）、双示例档案（陈默初诊 / 林夏长期随访）+ 新建真实档案（`is_demo=0`），`public/` 与 `prototypes/v0.1/` 保持 `ui-parity` 严格一致。

## 开发与本地验收

```bash
npm run build:version
npm run build
npm run check
npm test
npm run audit
```
