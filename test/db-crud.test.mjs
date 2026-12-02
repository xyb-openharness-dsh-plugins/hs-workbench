import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种（陈默初诊/林夏长期随访）、建档、新增 HS 记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 4)
    assert.ok(boot.METRIC_DEFS.length >= 12)
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.match(boot.profiles[0].name, /陈默/)
    assert.match(boot.profiles[1].name, /林夏/)
    assert.ok(boot.profiles[0].hsConfirmRecord.clinicBasisText.includes('化脓性汗腺炎'))
    assert.ok(boot.profiles[1].treatmentCourses.length >= 4)

    const created = createSubject(db, { name: '林安', ageYears: 29, tag: '29岁 · 腋下随访', clinicBasisText: '皮肤科确诊 HS' })
    assert.equal(created.ok, true)
    assert.equal(created.profile.isDemo, false)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'CRP', value: 12.4, unit: 'mg/L' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'flare', profileKey: created.profileKey, payload: { episodeKind: 'flare', bodyRegionsText: '左侧腋下', noduleCount: 2, abscessCount: 1, painNrs: 6 } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'pain_drainage', profileKey: created.profileKey, payload: { bodyRegion: '腋下', painNrs: 6, drainageScore: 2, drainageCharacter: '少量脓性渗液' } })
    assert.equal(r3.ok, true)
    const r4 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'antibiotic_course', title: '多西环素疗程', startDate: '2026-12-01' } })
    assert.equal(r4.ok, true)
    const r5 = addRecord(db, { kind: 'surgery', profileKey: created.profileKey, payload: { procedureKind: 'incision_drainage', bodyRegion: '左侧腋下', procedureNote: '门诊切开引流 1 次' } })
    assert.equal(r5.ok, true)
    const r6 = saveHospital(db, { profileKey: created.profileKey, name: '示例医院', dept: '皮肤科' })
    assert.equal(r6.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
