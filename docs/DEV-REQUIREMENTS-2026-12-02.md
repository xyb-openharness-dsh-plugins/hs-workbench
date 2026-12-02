# DEV-REQUIREMENTS-2026-12-02 · hs-workbench（小汗宝 HidraPal）

1. **服务主体**：化脓性汗腺炎（HS）成人确诊患者及家属照护者；双示范档案（陈默初诊示例 / 林夏长期随访示例，`is_demo=1`）与用户新建真实档案（`is_demo=0`）并存。
2. **数据层无判读列**：`schema/0001_initial.sql` 与 `schema/schema.sql` 逐字节一致并在 `schema/freeze-contract.md` 登记 SHA-256；全库 24 张表零主观判断列（`check-schema-words.mjs` 通过）。
3. **三出口私密隔离**：`hs_pain_drainage_logs` 与 `feelings_logs` 缺省 `is_private=1`，看板公开摘要 / 复诊导出 / AI 对话上下文共享 `lib/privacy.mjs` 的 `filterPublicRecords()` 与 `stripPrivateFromBootstrap()` 强制隔离。
4. **临床试验真实快照**：依据 ClinicalTrials.gov API v2 拉取真实化脓性汗腺炎研究落盘 `data/trials-2026.json`（30 条实测样本，检索总数 292 条），登记状态一律标注「未核实」，匹配只在展示层计算 `pct`（`check-trial-matching.mjs` 与 `check-trial-chain.mjs` 通过）。
5. **UI 与门禁对齐**：`prototypes/v0.1/` 与 `public/` 经 `scripts/migrate-public.mjs` 定点移植保持 `ui-parity` 严格一致；`check-frontend-syntax.mjs` + `check-css-classes.mjs --max-missing 2` 通过（未定义 CSS 类 ≤ 2）；`cordis.patch.yml` 通过 `check-workbench-package.mjs` YAML 硬门禁。
