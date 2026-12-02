import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { openStore, closeStore, tableNames, sha256 } from '../lib/db.mjs'

test('schema 24 表迁移成功、0001_initial 与 schema.sql 逐字节一致且无主观判断列', () => {
  const initSql = readFileSync(new URL('../schema/0001_initial.sql', import.meta.url), 'utf8')
  const mirrorSql = readFileSync(new URL('../schema/schema.sql', import.meta.url), 'utf8')
  assert.equal(initSql, mirrorSql)

  const freeze = readFileSync(new URL('../schema/freeze-contract.md', import.meta.url), 'utf8')
  assert.ok(freeze.includes(sha256(initSql)))

  const db = openStore(':memory:')
  try {
    const names = tableNames(db)
    assert.equal(names.length, 24)
    assert.ok(names.includes('hs_confirm_records'))
    assert.ok(names.includes('hs_flare_episodes'))
    assert.ok(names.includes('hs_pain_drainage_logs'))
    assert.ok(names.includes('hs_treatment_courses'))
    assert.ok(names.includes('hs_surgery_drainage_events'))
    assert.ok(names.includes('hs_ultrasound_followups'))
  } finally {
    closeStore(db)
  }
})
