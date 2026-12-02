/**
 * 小汗宝 HidraPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与初诊/长期随访示例档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'hs_confirm_records', 'hs_flare_episodes', 'hs_pain_drainage_logs',
  'hs_treatment_courses', 'hs_surgery_drainage_events', 'hs_ultrasound_followups',
  'feelings_logs', 'visit_prep_items', 'trials_matches', 'viewpoints',
  'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'hs_activity_counts', title: '1. 病灶计数与皮损语境' },
  { key: 'pain_drainage_obs', title: '2. 疼痛 NRS 与渗液日常观察' },
  { key: 'inflammation_labs', title: '3. 炎症与血液学化验' },
  { key: 'metabolic_general', title: '4. 体重 BMI 与代谢伴随监测' },
]

const DEFAULT_DASH_KEYS = [
  'HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE',
  'CRP', 'ESR', 'HGB', 'BMI',
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#1f6f5b', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insConfirm = db.prepare(`INSERT INTO hs_confirm_records
      (profile_key, confirmed_on, clinic_basis_text, ultrasound_basis_text, pathology_drain_text,
       misdiagnosis_history_text, hurley_context_text, involved_regions_json, family_history_text,
       report_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insFlare = db.prepare(`INSERT INTO hs_flare_episodes
      (profile_key, episode_kind, start_date, end_date, body_regions_text, hurley_context_text,
       nodule_count, abscess_count, tunnel_count, ihs4_count, pain_nrs, drainage_score,
       sought_care_note, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
    const insPainDrain = db.prepare(`INSERT INTO hs_pain_drainage_logs
      (profile_key, logged_on, body_region, side_text, pain_nrs, drainage_score,
       drainage_character, dressing_note, sought_care_text, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`)
    const insCourse = db.prepare(`INSERT INTO hs_treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date,
       dose_schedule_note, injection_site_note, tolerance_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insSurg = db.prepare(`INSERT INTO hs_surgery_drainage_events
      (profile_key, event_date, procedure_kind, body_region, procedure_note, wound_care_note, pathology_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insUs = db.prepare(`INSERT INTO hs_ultrasound_followups
      (profile_key, screened_on, body_region, sinus_tract_note, fluid_collection_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length ? p.dashKeys : DEFAULT_DASH_KEYS
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.hsConfirmRecord && p.hsConfirmRecord.clinicBasisText) {
        const cr = p.hsConfirmRecord
        insConfirm.run(
          p.id, cr.confirmedOn ?? null, cr.clinicBasisText || '', cr.ultrasoundBasisText ?? null,
          cr.pathologyDrainText ?? null, cr.misdiagnosisHistoryText ?? null, cr.hurleyContextText ?? null,
          JSON.stringify(cr.involvedRegions || []), cr.familyHistoryText ?? null,
          cr.reportOrg ?? null, cr.reportRef ?? null, seed.TODAY,
        )
        if (cr.hurleyContextText) insFact.run(p.id, 'hs_hurley_context', cr.hurleyContextText, seed.TODAY)
      }
      for (const ep of p.flareEpisodes || []) {
        insFlare.run(
          p.id, ep.episodeKind || 'flare', ep.startDate, ep.endDate ?? null,
          ep.bodyRegionsText || '未注明部位', ep.hurleyContextText ?? null,
          ep.noduleCount ?? null, ep.abscessCount ?? null, ep.tunnelCount ?? null,
          ep.ihs4Count ?? null, ep.painNrs ?? null, ep.drainageScore ?? null,
          ep.soughtCareNote ?? null, ep.org ?? null, ep.note ?? null, ep.private ? 1 : 0, seed.TODAY,
        )
      }
      for (const pd of p.painDrainageLogs || []) {
        insPainDrain.run(
          p.id, pd.loggedOn, pd.bodyRegion || '腋下', pd.sideText ?? null,
          pd.painNrs ?? null, pd.drainageScore ?? null, pd.drainageCharacter ?? null,
          pd.dressingNote ?? null, pd.soughtCareText ?? null,
          pd.private === false ? 0 : 1, seed.TODAY,
        )
      }
      for (const t of p.treatmentCourses || p.treatments || []) {
        insCourse.run(
          p.id, t.courseKind || 'other', t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.doseScheduleNote ?? null, t.injectionSiteNote ?? null, t.toleranceNote ?? null,
          t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const sv of p.surgeryEvents || []) {
        insSurg.run(
          p.id, sv.eventDate, sv.procedureKind || 'incision_drainage', sv.bodyRegion || '未注明部位',
          sv.procedureNote ?? null, sv.woundCareNote ?? null, sv.pathologyNote ?? null,
          sv.org ?? null, sv.note ?? null, sv.private ? 1 : 0,
        )
      }
      for (const us of p.ultrasoundFollowups || []) {
        insUs.run(
          p.id, us.screenedOn, us.bodyRegion || '腋下', us.sinusTractNote ?? null,
          us.fluidCollectionNote ?? null, us.nextDueNote ?? null, us.org ?? null, us.note ?? null,
          us.private ? 1 : 0,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '本人', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `CTGOV:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '登记状态，未核实', seed.TODAY,
        )
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }

  const confirmRow = db.prepare('SELECT * FROM hs_confirm_records WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const hsConfirmRecord = confirmRow ? {
    confirmedOn: confirmRow.confirmed_on,
    clinicBasisText: confirmRow.clinic_basis_text,
    ultrasoundBasisText: confirmRow.ultrasound_basis_text,
    pathologyDrainText: confirmRow.pathology_drain_text,
    misdiagnosisHistoryText: confirmRow.misdiagnosis_history_text,
    hurleyContextText: confirmRow.hurley_context_text,
    involvedRegions: parseJson(confirmRow.involved_regions_json, []),
    familyHistoryText: confirmRow.family_history_text,
    reportOrg: confirmRow.report_org,
    reportRef: confirmRow.report_ref,
  } : null

  const flareEpisodes = db.prepare('SELECT * FROM hs_flare_episodes WHERE profile_key = ? ORDER BY start_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    episodeKind: r.episode_kind,
    startDate: r.start_date,
    endDate: r.end_date,
    bodyRegionsText: r.body_regions_text,
    hurleyContextText: r.hurley_context_text,
    noduleCount: r.nodule_count,
    abscessCount: r.abscess_count,
    tunnelCount: r.tunnel_count,
    ihs4Count: r.ihs4_count,
    painNrs: r.pain_nrs,
    drainageScore: r.drainage_score,
    soughtCareNote: r.sought_care_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const painDrainageLogs = db.prepare('SELECT * FROM hs_pain_drainage_logs WHERE profile_key = ? ORDER BY logged_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    bodyRegion: r.body_region,
    sideText: r.side_text,
    painNrs: r.pain_nrs,
    drainageScore: r.drainage_score,
    drainageCharacter: r.drainage_character,
    dressingNote: r.dressing_note,
    soughtCareText: r.sought_care_text,
    private: Boolean(r.is_private),
  }))

  const treatmentCourses = db.prepare('SELECT * FROM hs_treatment_courses WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    doseScheduleNote: r.dose_schedule_note,
    injectionSiteNote: r.injection_site_note,
    toleranceNote: r.tolerance_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const surgeryEvents = db.prepare('SELECT * FROM hs_surgery_drainage_events WHERE profile_key = ? ORDER BY event_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    eventDate: r.event_date,
    procedureKind: r.procedure_kind,
    bodyRegion: r.body_region,
    procedureNote: r.procedure_note,
    woundCareNote: r.wound_care_note,
    pathologyNote: r.pathology_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const ultrasoundFollowups = db.prepare('SELECT * FROM hs_ultrasound_followups WHERE profile_key = ? ORDER BY screened_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    screenedOn: r.screened_on,
    bodyRegion: r.body_region,
    sinusTractNote: r.sinus_tract_note,
    fluidCollectionNote: r.fluid_collection_note,
    nextDueNote: r.next_due_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, DEFAULT_DASH_KEYS),
    isDemo: Boolean(s.is_demo),
    hsConfirmRecord,
    flareEpisodes,
    painDrainageLogs,
    treatmentCourses,
    treatments: treatmentCourses,
    surgeryEvents,
    ultrasoundFollowups,
    labs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-12-02' } } })()
  return {
    TODAY: seed.TODAY || '2026-12-02',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-12-02') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  const cutoff90 = Date.parse(today + 'T00:00:00') - 90 * 86400000
  const publicFlares = filterPublicRecords(p.flareEpisodes).filter((e) => e.episodeKind === 'flare')
  const flares90d = publicFlares.filter((e) => Date.parse((e.endDate || today) + 'T00:00:00') >= cutoff90).length
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    flares90d,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('档案称呼不能为空')
  const key = String(input.profileKey || ('hs-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建化脓性汗腺炎（HS）个人随访档案').trim()
  const headline = String(input.headline || `${name} 的本机个人档案，可陆续登记确诊依据、发作—缓解记录、疼痛引流日记（默认私密）、抗生素疗程与生物制剂/手术按次留痕。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '首次建档随访起点').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(DEFAULT_DASH_KEYS), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.clinicBasisText || input.hurleyContextText || input.involvedRegions) {
    db.prepare(`INSERT INTO hs_confirm_records
      (profile_key, confirmed_on, clinic_basis_text, hurley_context_text, involved_regions_json, created_on)
      VALUES (?,?,?,?,?,?)`)
      .run(
        key, anchorDate,
        String(input.clinicBasisText || '皮肤科确诊依据待补充（仅抄录门诊原文）'),
        input.hurleyContextText ?? null,
        JSON.stringify(Array.isArray(input.involvedRegions) ? input.involvedRegions : []),
        today,
      )
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或医院名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '随访期',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '手工登记', p.org || '本人记录', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'flare' || kind === 'episode') {
    const nod = p.noduleCount != null && p.noduleCount !== '' ? Number(p.noduleCount) : null
    const abs = p.abscessCount != null && p.abscessCount !== '' ? Number(p.abscessCount) : null
    const tun = p.tunnelCount != null && p.tunnelCount !== '' ? Number(p.tunnelCount) : null
    const ihs4 = p.ihs4Count != null && p.ihs4Count !== ''
      ? Number(p.ihs4Count)
      : (nod != null || abs != null || tun != null ? (nod || 0) * 1 + (abs || 0) * 2 + (tun || 0) * 4 : null)
    const info = db.prepare(`INSERT INTO hs_flare_episodes
      (profile_key, episode_kind, start_date, end_date, body_regions_text, hurley_context_text,
       nodule_count, abscess_count, tunnel_count, ihs4_count, pain_nrs, drainage_score,
       sought_care_note, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.episodeKind || 'flare', p.startDate || today, p.endDate || null,
        p.bodyRegionsText || '腋下', p.hurleyContextText ?? null,
        nod, abs, tun, ihs4,
        p.painNrs != null && p.painNrs !== '' ? Number(p.painNrs) : null,
        p.drainageScore != null && p.drainageScore !== '' ? Number(p.drainageScore) : null,
        p.soughtCareNote ?? null, p.org || '本人记录', p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'pain_drainage') {
    const info = db.prepare(`INSERT INTO hs_pain_drainage_logs
      (profile_key, logged_on, body_region, side_text, pain_nrs, drainage_score,
       drainage_character, dressing_note, sought_care_text, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.loggedOn || today, p.bodyRegion || '腋下', p.sideText ?? null,
        p.painNrs != null && p.painNrs !== '' ? Number(p.painNrs) : null,
        p.drainageScore != null && p.drainageScore !== '' ? Number(p.drainageScore) : null,
        p.drainageCharacter ?? null, p.dressingNote ?? null, p.soughtCareText ?? null,
        p.private === false ? 0 : 1, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment' || kind === 'course') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('治疗疗程或用药名称不能为空')
    const info = db.prepare(`INSERT INTO hs_treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date,
       dose_schedule_note, injection_site_note, tolerance_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'other', title, p.regimenText ?? null, p.startDate || today, p.endDate || null,
        p.doseScheduleNote ?? null, p.injectionSiteNote ?? null, p.toleranceNote ?? null,
        p.statusText || (p.endDate ? '已完成疗程' : '在用中'), p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'surgery') {
    const info = db.prepare(`INSERT INTO hs_surgery_drainage_events
      (profile_key, event_date, procedure_kind, body_region, procedure_note, wound_care_note, pathology_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.eventDate || today, p.procedureKind || 'incision_drainage', p.bodyRegion || '腋下',
        p.procedureNote ?? null, p.woundCareNote ?? null, p.pathologyNote ?? null,
        p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'ultrasound') {
    const info = db.prepare(`INSERT INTO hs_ultrasound_followups
      (profile_key, screened_on, body_region, sinus_tract_note, fluid_collection_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.screenedOn || today, p.bodyRegion || '腋下', p.sinusTractNote ?? null,
        p.fluidCollectionNote ?? null, p.nextDueNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('复诊问题内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,1,?,NULL,?,1)`)
      .run(key, p.itemKind || 'question', content, p.sourceRef ?? null, p.addedOn || today, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '本人', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('药物名称不能为空')
    const info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(key, name, p.schedule ?? null, p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('资料名称不能为空')
    const info = db.prepare('INSERT INTO documents (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on) VALUES (?,?,?,?,?,?,?,?)')
      .run(key, name, p.docType || '检查报告原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  throw new Error('未知记录类型：' + kind)
}
