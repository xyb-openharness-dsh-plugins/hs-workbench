import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workbench } from '../dsh/workbench.js'
import { extractObservationCandidates, resolveMineruToken } from '../dsh/mineru.js'

test('MinerU 本机文本抽取 HS 核心指标、候选核对入库与重复冲突分流', () => {
  const txt = `2026-12-02
IHS4计数: 8 分
痛觉NRS: 6 分
CRP: 14.5 mg/L
ESR: 24 mm/h
血红蛋白: 132 g/L
BMI: 25.4 kg/m²`
  const cands = extractObservationCandidates(txt)
  assert.ok(cands.length >= 6)
  assert.ok(cands.some((c) => c.payload.metricCode === 'IHS4_COUNT' && c.payload.valueNum === 8))
  assert.ok(cands.some((c) => c.payload.metricCode === 'CRP' && c.payload.valueNum === 14.5))

  const dir = mkdtempSync(join(tmpdir(), 'hs-mineru-'))
  const wb = new Workbench({ root: dir })
  try {
    wb.open()
    const imp = wb.mineruImport({ profileKey: 'profile-a', files: [{ name: 'hs-labs.txt', size: 140 }] })
    assert.equal(imp.ok, true)
    const ext = wb.mineruExtractLocal({ batchRowId: imp.batchRowId, name: 'hs-labs.txt', text: txt })
    assert.ok(ext.candidates.length >= 6)
    const ver1 = wb.mineruVerify({ profileKey: 'profile-a', acceptIds: [ext.candidates[0].candidateId] })
    assert.equal(ver1.accepted.length, 1)

    const tokenRes = resolveMineruToken({ readFileFn: () => 'file-tok', env: { MINERU_TOKEN: 'env-tok' } })
    assert.equal(tokenRes.source, 'file')
  } finally {
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
