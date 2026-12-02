# Schema 冻结契约（小汗宝 HidraPal · 化脓性汗腺炎 HS）

- 冻结迁移文件：`schema/0001_initial.sql`
- 全量镜像文件：`schema/schema.sql`
- SHA-256：`3e76c609df53ef7bb6ad22734a64a4867beba2842d3413fbf8132b1ada90d993`
- 冻结日期：`2026-12-02`

## 不可变契约

1. `0001_initial.sql` 冻结后禁止原地修改，后续变更只能新增 `0002_*.sql` 增量迁移。
2. `schema/schema.sql` 必须与 `schema/0001_initial.sql` 保持逐字节一致。
3. 全库 24 张表严禁出现任何主观判断类、综合评分推算类或入选资格类列名；皮肤科诊断原文、Hurley 轻重语境、切开引流/手术记录与高频超声报告仅原话照录。
4. 所有私密敏感表均带 `is_private` 字段（`hs_pain_drainage_logs` 与 `feelings_logs` 缺省为 `1`），看板摘要 / 复诊导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制隔离。
