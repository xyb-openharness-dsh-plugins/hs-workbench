/* 35 号 · 化脓性汗腺炎（Hidradenitis Suppurativa，HS）临床试验粗筛纯函数（小汗宝 HidraPal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试人群红线：健康人群 / 预防性疫苗试验一律判「硬性条件不满足」（pct: 0）；
 *   5. 符合度 pct 只在展示层计算，不写判读列、不称"入选资格"；
 *   6. 登记状态一律标注「登记状态未核实，以官方登记页与主诊医生为准 · 快照 2026-12-02」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /hidradenitis|acne\s*inversa|\bhs\b|hurley|ihs4|adalimumab|secukinumab|bimekizumab|tulisokibart|roflumilast|sonelokimab|izokibep|upadacitinib|povorcitinib|化脓性汗腺炎|反常性痤疮/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var interv = Array.isArray(facts && facts.interventions) ? facts.interventions.join(' / ') : String((facts && facts.interventions) || '')
    var haystack = title + ' ' + conds + ' ' + interv
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefSubtype = prefs && prefs.subtype ? String(prefs.subtype) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isHsSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（化脓性汗腺炎 Hidradenitis Suppurativa / 反常性痤疮）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Hidradenitis Suppurativa / Acne Inversa / HS 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是 HS 患者研究 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack)
    var prophVaccine = /vaccin|疫苗/i.test(haystack) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack) &&
      !/therapeutic|treatment of|hidradenitis|治疗性|化脓性汗腺炎/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为化脓性汗腺炎（HS）患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台只对照化脓性汗腺炎（HS）患者治疗/观察随访研究；健康人群或预防性疫苗试验不适用已确诊患者'
      })
    }

    /* ② 研究类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ HS 关注方向偏好 */
    if (prefSubtype === 'hs_biologic') {
      var mBio = /adalimumab|secukinumab|bimekizumab|tulisokibart|sonelokimab|izokibep|infliximab|biologic|monoclonal|阿达木|司库奇尤|比美吉珠/i.test(haystack)
      out.push({
        state: mBio ? '✓' : '?',
        label: '登记词条涉及单抗/生物制剂研究方向',
        hard: false,
        got: mBio ? '标题/干预含生物制剂（如 Adalimumab/Secukinumab/Bimekizumab/Tulisokibart 等）词条' : '快照摘要未结构化标注生物制剂方向，标为待确认',
        req: '档案关注靶向生物制剂治疗或随访研究，以方案原文为准'
      })
    } else if (prefSubtype === 'hs_small_molecule') {
      var mSm = /jak|upadacitinib|povorcitinib|roflumilast|pde4|small\s+molecule|oral|foam|口服|小分子/i.test(haystack)
      out.push({
        state: mSm ? '✓' : '?',
        label: '登记词条涉及小分子口服/外用制剂研究方向',
        hard: false,
        got: mSm ? '标题/干预含小分子/JAK/PDE4/口服或外用词条' : '快照摘要未结构化标注小分子方向，标为待确认',
        req: '档案关注小分子或新型外用药物研究'
      })
    } else if (prefSubtype === 'hs_procedural_laser') {
      var mProc = /laser|alexandrite|nd:yag|surgery|excision|deroofing|photodynamic|ultrasound|激光|手术|超声/i.test(haystack)
      out.push({
        state: mProc ? '✓' : '?',
        label: '登记词条涉及外科手术/激光/超声随访研究方向',
        hard: false,
        got: mProc ? '标题/干预含激光、外科或超声词条' : '快照摘要未结构化标注外科/光电方向，标为待确认',
        req: '档案关注外科去顶、切开、光电或影像随访研究'
      })
    }

    /* ⑤ 招募状态（硬口径：登记状态未核实，始终标待确认 '?' 不进分母） */
    out.push({
      state: '?',
      label: '当前招募与入排资格（待核官方登记页）',
      hard: false,
      got: '快照登记状态：' + (status || '未知') + '（登记状态未核实，条目无法结构化替代入排审核，标为待确认，需核方案原文 · 快照 2026-12-02）',
      req: '实时在招且符合 Hurley/IHS4、既往用药与受累部位条件——以 ClinicalTrials.gov 官方登记页与主诊医生核实为准'
    })

    return out
  }

  function score(itemListOrFacts, prefs) {
    var list = Array.isArray(itemListOrFacts) ? itemListOrFacts : items(itemListOrFacts || {}, prefs || {})
    var hardFail = list.some(function (i) { return i.hard && i.state === '✕' })
    var comparable = list.filter(function (i) { return i.state !== '?' })
    var unknown = list.filter(function (i) { return i.state === '?' }).length
    if (hardFail) {
      var failReason = '未满足硬性条件（疾病相关性或受试人群为化脓性汗腺炎患者）；仅作粗筛参考，登记状态未核实 · 快照 2026-12-02'
      return {
        items: list,
        pct: 0,
        ok: 0,
        matched: 0,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '硬性条件不满足',
        reason: failReason,
        note: failReason
      }
    }
    if (comparable.length < 2) {
      var okLow = comparable.filter(function (i) { return i.state === '✓' }).length
      var lowReason = '可对照项不足 2 条，暂不出粗筛百分数；待确认项按 0 符合计，需核方案原文 · 快照 2026-12-02'
      return {
        items: list,
        pct: null,
        ok: okLow,
        matched: okLow,
        m: comparable.length,
        checked: comparable.length,
        unknown: unknown,
        tier: '需补充信息',
        reason: lowReason,
        note: lowReason
      }
    }
    var ok = comparable.filter(function (i) { return i.state === '✓' }).length
    var pct = Math.round((ok / comparable.length) * 100)
    var okReason = '粗筛符合度仅反映已对照字段命中比例，不是入组资格，也不代表效果；登记状态未核实 · 快照 2026-12-02'
    return {
      items: list,
      pct: pct,
      ok: ok,
      matched: ok,
      m: comparable.length,
      checked: comparable.length,
      unknown: unknown,
      tier: tierOf(pct),
      reason: okReason,
      note: okReason
    }
  }

  function tierOf(pct) {
    if (pct == null) return '需补充信息'
    if (pct >= 75) return '字段都对得上'
    if (pct >= 40) return '部分对得上'
    if (pct >= 1) return '需补充信息'
    return '硬性条件不满足'
  }

  function tierLabel(pct) {
    if (pct == null) return '需补充信息（可对照不足 2 条）'
    if (pct >= 75) return '高 · 字段都对得上'
    if (pct >= 40) return '中 · 部分对得上'
    if (pct >= 1) return '低 · 少数对得上'
    return '硬性条件不满足'
  }

  var api = {
    items: items,
    score: score,
    tier: tierOf,
    tierLabel: tierLabel,
    RELEVANT: RELEVANT
  }

  global.TRIAL_MATCH = api
  global.HsTrialMatch = api
})(typeof window !== 'undefined' ? window : globalThis)
