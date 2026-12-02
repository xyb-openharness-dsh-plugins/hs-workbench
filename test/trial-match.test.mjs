import test from 'node:test'
import assert from 'node:assert/strict'
import '../prototypes/v0.1/trial-match.js'

const TM = globalThis.TRIAL_MATCH

test('临床试验粗筛纯函数（globalThis.TRIAL_MATCH）：HS 正常匹配 + 健康人群/非HS试验硬性排除（pct: 0）', () => {
  assert.ok(TM && typeof TM.score === 'function' && typeof TM.items === 'function')

  const hsTrial = {
    title: 'Study to Evaluate Tulisokibart for Hidradenitis Suppurativa (MK-7240-012)',
    conditions: ['Hidradenitis Suppurativa'],
    interventions: ['Tulisokibart (DRUG)'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
    hasChinaSite: true,
    healthyVolunteers: false,
    isHsSpecific: true,
  }
  const sc1 = TM.score(hsTrial, { type: 'interventional', region: 'china', subtype: 'hs_biologic' })
  assert.ok(sc1.pct >= 75)
  assert.equal(sc1.tier, '字段都对得上')

  const sc1b = TM.score(TM.items(hsTrial, { type: 'interventional', region: 'china', subtype: 'hs_biologic' }))
  assert.equal(sc1b.pct, sc1.pct)
  assert.equal(sc1b.tier, '字段都对得上')

  const healthyTrial = {
    title: 'Phase 1 Safety Study of Preventive Vaccine in Healthy Volunteers',
    conditions: ['Healthy Volunteers', 'Hidradenitis Suppurativa'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: true,
  }
  const sc2 = TM.score(healthyTrial, { type: 'interventional', region: 'china', subtype: 'all' })
  assert.equal(sc2.pct, 0)
  assert.equal(sc2.tier, '硬性条件不满足')

  const nonHs = {
    title: 'Study of Drug X in Unrelated Skin Psoriasis Patients',
    conditions: ['Psoriasis'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
  }
  const sc3 = TM.score(nonHs, { type: 'all', region: 'all', subtype: 'all' })
  assert.equal(sc3.pct, 0)
  assert.equal(sc3.tier, '硬性条件不满足')
})
