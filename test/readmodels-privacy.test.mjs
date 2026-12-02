import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, bootstrapForExit } from '../lib/db.mjs'

test('私密记录三出口隔离：raw 含私密感受与疼痛引流日记，export / ai 强制过滤 is_private=1', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    const raw = bootstrapForExit(db, 'raw')
    assert.ok(raw.profiles[0].feelings.length >= 1)
    assert.ok(raw.profiles[0].painDrainageLogs.length >= 1)
    assert.ok(raw.profiles[0].privateCount >= 2)

    const pub = bootstrapForExit(db, 'export')
    assert.equal(pub.profiles[0].feelings.length, 0)
    assert.equal(pub.profiles[0].painDrainageLogs.length, 0)
    assert.ok(pub.profiles[0].privateCount >= 2)

    const ai = bootstrapForExit(db, 'ai')
    assert.equal(ai.profiles[1].feelings.length, 0)
    assert.equal(ai.profiles[1].painDrainageLogs.length, 0)
  } finally {
    closeStore(db)
  }
})
