/* 小汗宝 HidraPal · 化脓性汗腺炎（Hidradenitis Suppurativa，HS）个人工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 = 0）；
 *  2. 4 大随访指标分组 12 项指标 + 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 离散散点 chartMode:'dots' 不连线）；
 *  3. 发作—缓解区间、受累部位分区、疼痛/引流日记（默认私密 is_private=1 三出口隔离）、抗生素单次疗程折叠、生物制剂与手术按次留痕；
 *  4. Hurley 轻重仅作病历语境对照，不做自动分级；临床试验走 window.TRIAL_MATCH。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'clinical-sage', 'dawn-clarity', 'night-paper']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '发作—缓解状态与核心指标', subs: [{ key: 'overview', label: '全景状态总览' }, { key: 'alerts', label: '复诊要点与提醒' }] },
    { key: 'metrics', label: '指标', sub: '4组12项与3D翻转卡', subs: [{ key: 'cards', label: '4组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标时间轴与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散节点轨（Hurley/部位/渗液）' }] },
    { key: 'flares', label: '发作与部位', sub: '区间、受累部位与私密日记', subs: [{ key: 'episodes', label: '发作—缓解与IHS4计数' }, { key: 'regions', label: '确诊依据与受累部位分区' }, { key: 'pain_drainage', label: '疼痛与引流日记（默认私密）' }] },
    { key: 'treatment', label: '用药与手术', sub: '抗生素折叠/生物制剂/手术/超声', subs: [{ key: 'courses', label: '抗生素疗程折叠与生物制剂' }, { key: 'surgery', label: '手术与切开引流按次' }, { key: 'ultrasound', label: '高频皮肤超声随访' }] },
    { key: 'trials', label: '临床试验', sub: 'HS 真实快照粗筛', subs: [{ key: 'match', label: '临床试验粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '原件/处方抄录/医院/抽取', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '照处方抄录药物' }, { key: 'hospitals', label: '就诊医院与科室' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '复诊清单与三出口私密隔离区', subs: [{ key: 'prep', label: '复诊准备与问题清单' }, { key: 'feelings', label: '个人私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      flares: 'episodes',
      treatment: 'courses',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['IHS4_COUNT', 'PAIN_NRS', 'CRP', 'DRAINAGE_SCORE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'all', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 292,
    lastImportCandidates: []
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-12-02', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatmentCourses: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [
      prof.feelings, prof.painDrainageLogs, prof.labs, prof.flareEpisodes,
      prof.treatmentCourses, prof.surgeryEvents, prof.ultrasoundFollowups,
      prof.visitPrep, prof.reports, prof.docs, prof.meds
    ]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-12-02'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      antibiotic_course: '#b7791f',
      biologic_secukinumab: '#1f6f5b',
      biologic_adalimumab: '#1e5a8a',
      biologic_bimekizumab: '#6d5aa6',
      topical_care: '#2c7a7b'
    }
    return map[kind] || '#4f6b62'
  }

  function courseKindLabel(kind) {
    var map = {
      antibiotic_course: '口服抗生素疗程（折叠记录单元）',
      biologic_secukinumab: '司库奇尤单抗按次注射',
      biologic_adalimumab: '阿达木单抗按次注射',
      biologic_bimekizumab: '比美吉珠单抗按次注射',
      retinoid_hormone: '维 A 酸或内分泌调节药物',
      topical_care: '局部洗剂与外用抗菌护理',
      other: '其他照护/随访方案'
    }
    return map[kind] || kind || '随访疗程'
  }

  function procedureKindLabel(kind) {
    var map = {
      incision_drainage: '急诊/门诊切开引流（I&D）',
      deroofing: '窦道去顶术（Deroofing）',
      excision: '局部扩大切除术',
      laser_procedure: '激光/光电操作',
      dressing_clinic: '专病换药清创'
    }
    return map[kind] || kind || '外科操作'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'hs:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密日记与感受）')
  }

  function computeEpisodeSummary(prof) {
    var today = data().TODAY || '2026-12-02'
    var eps = filterPublicRecords(prof.flareEpisodes).slice().sort(function (a, b) {
      return String(b.startDate || '').localeCompare(String(a.startDate || ''))
    })
    var active = eps[0] || null
    var phaseText = '尚无区间记录'
    var phaseDays = null
    if (active) {
      phaseDays = dayDiff(active.startDate, active.endDate || today)
      phaseText = active.episodeKind === 'flare'
        ? ('发作中第 ' + (phaseDays != null ? Math.max(1, phaseDays + 1) : '—') + ' 天')
        : ('缓解期第 ' + (phaseDays != null ? Math.max(1, phaseDays + 1) : '—') + ' 天')
    }
    var cutoff90 = Date.parse(today + 'T00:00:00') - 90 * 86400000
    var flares90d = eps.filter(function (e) {
      return e.episodeKind === 'flare' && Date.parse((e.endDate || today) + 'T00:00:00') >= cutoff90
    }).length
    return { active: active, phaseText: phaseText, flares90d: flares90d }
  }

  function buildVisitDraft(prof) {
    var cr = prof.hsConfirmRecord || {}
    var epSum = computeEpisodeSummary(prof)
    var lines = [
      '【小汗宝 HidraPal · 化脓性汗腺炎（HS）复诊客观摘要（已排除全部 is_private=1 私密疼痛引流日记与感受记录）】',
      '档案：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '当前病程阶段：' + epSum.phaseText + ' · 近 90 天发作次数：' + epSum.flares90d + ' 次',
      '受累部位分区：' + ((cr.involvedRegions || []).join('、') || '未登记'),
      '医生病历 Hurley 语境原话：' + (cr.hurleyContextText || '未登记'),
      '最新核心指标（仅列客观测量与原话）：'
    ]
    var keys = ['HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE', 'CRP', 'ESR', 'HGB', 'BMI']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('待问皮肤科/外科医生问题清单：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我把以上公开记录整理成简洁清晰的复诊沟通用语（只陈述事实，不做诊断、不做分级判定、不给用药建议）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'HURLEY_STAGE_CONTEXT') {
      var romans = { 1: 'Ⅰ', 2: 'Ⅱ', 3: 'Ⅲ' }
      return '<span class="tag">Hurley ' + (romans[v] || v) + ' 期语境</span>'
    }
    if (def.key === 'IHS4_COUNT') return '<span class="tag">' + fmtNum(v, 0) + ' 分</span>'
    if (def.key === 'ACTIVE_LESION_REGIONS') return '<span class="tag">' + fmtNum(v, 0) + ' 个部位</span>'
    if (def.key === 'PAIN_NRS') return v <= 3 ? '<span class="tag ok">' + fmtNum(v, 1) + ' 分</span>' : '<span class="tag">' + fmtNum(v, 1) + ' 分</span>'
    if (def.key === 'DRAINAGE_SCORE') return v === 0 ? '<span class="tag ok">0 级 · 无渗液</span>' : '<span class="tag">' + fmtNum(v, 0) + ' 级</span>'
    if (def.key === 'FLARE_DAYS_90D') return '<span class="tag">' + fmtNum(v, 0) + ' 天</span>'
    if (def.key === 'CRP') return v <= 5 ? '<span class="tag ok">' + fmtNum(v, 1) + ' mg/L</span>' : '<span class="tag">' + fmtNum(v, 1) + ' mg/L</span>'
    if (def.key === 'ESR') return '<span class="tag">' + fmtNum(v, 0) + ' mm/h</span>'
    if (def.key === 'HGB') return '<span class="tag">' + fmtNum(v, 0) + ' g/L</span>'
    if (def.key === 'BMI') return '<span class="tag">' + fmtNum(v, 1) + ' kg/m²</span>'
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-12-02'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var cr = prof.hsConfirmRecord || {}
    var epSum = computeEpisodeSummary(prof)
    var ihs4 = labsFor(prof, 'IHS4_COUNT', 'all').pop()
    var pain = labsFor(prof, 'PAIN_NRS', 'all').pop()
    var crp = labsFor(prof, 'CRP', 'all').pop()
    var drain = labsFor(prof, 'DRAINAGE_SCORE', 'all').pop()

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>复诊要点与待问问题提醒</h2><p>汇总当前病程阶段、高频超声安排与待问皮肤科/外科医生的问题清单</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>当前病程状态</span><strong>' + esc(epSum.phaseText) + '</strong><small>近 90 天发作 ' + epSum.flares90d + ' 次（客观区间统计）</small></div>' +
          '<div class="stat-box"><span>病灶与痛感最近记录</span><strong>IHS4 ' + (ihs4 ? fmtNum(ihs4.value, 0) : '—') + ' · 疼痛 ' + (pain ? fmtNum(pain.value, 1) + ' 分' : '—') + '</strong><small>渗液评分 ' + (drain ? fmtNum(drain.value, 0) + ' 级' : '—') + '</small></div>' +
          '<div class="stat-box"><span>炎症指标（CRP）</span><strong>' + (crp ? fmtNum(crp.value, 1) + ' mg/L' : '—') + '</strong><small>最近报告：' + (crp ? esc(crp.date) : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">复诊待问问题清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>关联记录：' + esc(q.sourceRef || '本人整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE', 'CRP', 'ESR', 'HGB', 'BMI']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    var regionChips = (cr.involvedRegions || []).map(function (r) {
      return '<span class="region-chip">' + esc(r) + '</span>'
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">化脓性汗腺炎（Hidradenitis Suppurativa，HS）· 本机优先个人工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
          (regionChips ? '<div class="region-chips">' + regionChips + '</div>' : '') +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(epSum.phaseText) + '</span>' +
          '<span class="pill-info">近 90 天发作 ' + epSum.flares90d + ' 次</span>' +
          '<span class="pill-info">已隔离私密记录 ' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="stat-box"><span>现在怎么样（区间事实）</span><strong>' + esc(epSum.phaseText) + '</strong><small>' + esc(prof.anchorLabel || '随访起点') + (days != null ? '：已累计 ' + days + ' 天' : '') + '</small></div>' +
        '<div class="stat-box"><span>病灶计数与痛觉 / 渗液</span><strong>IHS4 ' + (ihs4 ? fmtNum(ihs4.value, 0) : '—') + ' 分 · NRS ' + (pain ? fmtNum(pain.value, 1) : '—') + '</strong><small>渗液评分 ' + (drain ? fmtNum(drain.value, 0) + ' 级' : '—') + ' · 仅作医生随访对照</small></div>' +
        '<div class="stat-box"><span>医生 Hurley 语境原话</span><strong>' + esc((cr.involvedRegions || []).length ? (cr.involvedRegions.length + ' 个受累分区') : '未登记分区') + '</strong><small>' + esc(cr.hurleyContextText || 'Hurley 仅作病历语境照录，不做自动分级') + '</small></div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>门诊嘱咐与急诊就医边界（医生原话照录）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心随访指标 3D 翻转卡（点击任意卡片翻转看明细）</h2><p>覆盖 Hurley 分期语境、IHS4 计数、痛觉 NRS、渗液评分、CRP、ESR、血红蛋白与 BMI 共 4 组 12 项指标</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 4 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记指标数值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>常用记录与整理入口</h2><p>记录发作—缓解区间、私密疼痛引流日记、抗生素疗程/生物制剂按次、查看一图秀或导出复诊草稿</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度时间轴 + 抗生素/生物制剂泳道 + Hurley/渗液离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-flare"><strong>＋ 记录发作/缓解区间</strong><span>部位分区、结节/脓肿/窦道计数与疼痛/渗液观察</span></button>' +
        '<button type="button" class="action-tile" data-action="add-pain-drainage"><strong>＋ 记一条疼痛/引流日记（默认私密）</strong><span>0–10 疼痛 NRS、渗液量/性状与敷料更换，缺省 is_private=1</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成复诊沟通草稿（送到 AI 整理）</strong><span>自动过滤全部私密疼痛日记与感受记录，仅整理客观病程与待问问题</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开测量与日常观察明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，保留检验机构、方法学与原话备注</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>随访阶段</th><th>方法/来源</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看指标口径说明与近 4 次历史记录</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散节点记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    var courses = filterPublicRecords(prof.treatmentCourses || prof.treatments || [])
    if (state.showEpisodes) {
      courses.forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-12-02']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      swimHtml = '<g class="swimlanes">' + courses.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 3) * 18
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d4e3db" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#587066" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && courses.length)
      ? '<div class="swim-legend">' + courses.map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '本人/门诊记录') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>化脓性汗腺炎多指标时间轴一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道抗生素/生物制剂历程；Hurley 语境、受累部位数与渗液评分严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示疗程/生物制剂泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="化脓性汗腺炎多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），只呈现同一时间轴上同时发生了什么，不代表因果关系；离散节点仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderFlares(prof, sub) {
    if (sub === 'regions') {
      var cr = prof.hsConfirmRecord || {}
      return '<section class="card">' +
        '<div class="card-head"><div><h2>皮肤科确诊依据、误诊经历与受累部位分区原话照录</h2><p>只抄录皮肤科门诊与高频超声原话，留存确诊前的弯路经历；Hurley 仅作病历语境对照</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>确诊或基线归档日期</span><strong>' + esc(cr.confirmedOn || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>受累部位分区</span><strong>' + esc((cr.involvedRegions || []).join('、') || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>家族类似病史</span><strong>' + esc(cr.familyHistoryText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>记录机构</span><strong>' + esc(cr.reportOrg || '—') + '</strong></div>' +
          '<div class="kv-item"><span>档案编号备注</span><strong>' + esc(cr.reportRef || '已隐去') + '</strong></div>' +
          '<div class="kv-item"><span>医生 Hurley 语境原话</span><strong>' + esc(cr.hurleyContextText || '未登记') + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">皮肤科诊断与典型皮损描述原话</h3><p class="para">' + esc(cr.clinicBasisText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">高频皮肤超声基线原话</h3><p class="para">' + esc(cr.ultrasoundBasisText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">既往切开引流/病理/细菌培养原话</h3><p class="para">' + esc(cr.pathologyDrainText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">确诊前误诊或弯路经历留痕</h3><p class="para">' + esc(cr.misdiagnosisHistoryText || '暂无记录') + '</p>' +
      '</section>'
    }

    if (sub === 'pain_drainage') {
      var logs = prof.painDrainageLogs || []
      return '<section class="card priv-card">' +
        '<div class="card-head"><div><h2>疼痛（0–10）与引流日常日记（默认 is_private=1 私密隔离）</h2><p>本表记录缺省标记 is_private=1，绝对不会进入看板公开摘要、复诊导出或 AI 对话上下文</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-pain-drainage">＋ 记一条疼痛/引流日记</button></div>' +
        '<ul class="list">' + (logs.map(function (d) {
          return '<li><div><strong>' + esc(d.loggedOn) + ' · ' + esc((d.sideText || '') + d.bodyRegion) + ' · 疼痛 NRS ' + fmtNum(d.painNrs, 1) + ' 分 · 渗液 ' + fmtNum(d.drainageScore, 0) + ' 级</strong> <span class="tag warn">🔒 私密隔离</span>' +
            '<p class="item-body">渗液性状：' + esc(d.drainageCharacter || '—') + (d.dressingNote ? ' ｜ 敷料护理：' + esc(d.dressingNote) : '') + '</p>' +
            '<small>就医与处置：' + esc(d.soughtCareText || '未额外就医') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无疼痛与引流日记</li>') + '</ul>' +
      '</section>'
    }

    var eps = filterPublicRecords(prof.flareEpisodes)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>发作—缓解区间、受累部位与 IHS4 客观病灶计数</h2><p>按起止日期记录每次发作与缓解期，汇总结节（×1）、脓肿（×2）、引流窦道（×4）客观数量</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-flare">＋ 记录发作/缓解区间</button></div>' +
      '<ul class="list">' + (eps.map(function (e) {
        var isFlare = e.episodeKind === 'flare'
        return '<li><div><strong>' + esc(e.startDate) + (e.endDate ? ' 至 ' + esc(e.endDate) : ' 至今') + ' · ' + esc(e.bodyRegionsText) + '</strong> ' +
          '<span class="tag ' + (isFlare ? 'warn' : 'ok') + '">' + (isFlare ? '发作期' : '缓解期') + '</span> ' +
          (e.hurleyContextText ? '<span class="tag">' + esc(e.hurleyContextText) + '</span>' : '') +
          '<p class="item-body">IHS4 客观计数：' + fmtNum(e.ihs4Count, 0) + ' 分（结节 ' + fmtNum(e.noduleCount, 0) + ' · 脓肿 ' + fmtNum(e.abscessCount, 0) + ' · 窦道 ' + fmtNum(e.tunnelCount, 0) + '）｜ 痛觉 NRS ' + fmtNum(e.painNrs, 1) + ' ｜ 渗液 ' + fmtNum(e.drainageScore, 0) + ' 级</p>' +
          '<small>' + esc(e.soughtCareNote || '') + (e.note ? ' · ' + esc(e.note) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无发作—缓解记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    if (sub === 'surgery') {
      var surgs = filterPublicRecords(prof.surgeryEvents)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>手术、切开引流（I&D）与去顶术按次留痕</h2><p>逐次记录切开引流、窦道去顶术（Deroofing）或局部切除的日期、部位、换药周期与病理原话</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-surgery">＋ 登记手术/切开引流</button></div>' +
        '<ul class="list">' + (surgs.map(function (s) {
          return '<li><div><strong>' + esc(s.eventDate) + ' · ' + esc(procedureKindLabel(s.procedureKind)) + ' · ' + esc(s.bodyRegion) + '</strong>' +
            '<p class="item-body">操作记录：' + esc(s.procedureNote || '—') + '</p>' +
            '<p class="item-body">换药愈合：' + esc(s.woundCareNote || '—') + '</p>' +
            '<small>病理/培养：' + esc(s.pathologyNote || '未送检') + (s.org ? ' · ' + esc(s.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无手术或切开引流记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'ultrasound') {
      var uss = filterPublicRecords(prof.ultrasoundFollowups)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>高频皮肤超声与随访复查节律</h2><p>留存皮下窦道长度/深度、积液脓腔及血流信号报告原话，方便与历次影像并列对比</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-ultrasound">＋ 登记皮肤超声复查</button></div>' +
        '<ul class="list">' + (uss.map(function (u) {
          return '<li><div><strong>' + esc(u.screenedOn) + ' · ' + esc(u.bodyRegion) + '</strong>' +
            '<p class="item-body">窦道原文：' + esc(u.sinusTractNote || '—') + '</p>' +
            '<p class="item-body">积液与血流：' + esc(u.fluidCollectionNote || '—') + '</p>' +
            '<small>下次复查安排：' + esc(u.nextDueNote || '—') + (u.org ? ' · ' + esc(u.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无高频超声记录</li>') + '</ul>' +
      '</section>'
    }

    var courses = filterPublicRecords(prof.treatmentCourses || prof.treatments || [])
    var abx = courses.filter(function (c) { return c.courseKind === 'antibiotic_course' })
    var others = courses.filter(function (c) { return c.courseKind !== 'antibiotic_course' })

    var abxHtml = abx.map(function (c, i) {
      return '<details class="phase-fold"' + (i === 0 ? ' open' : '') + '>' +
        '<summary><span><span class="dot" style="background:' + swimColor(c.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;"></span>' + esc(c.title) + '（' + esc(c.startDate || '') + (c.endDate ? ' 至 ' + esc(c.endDate) : ' 至今') + '）</span><span class="tag ' + (c.endDate ? '' : 'ok') + '">' + esc(c.statusText || '在用中') + '</span></summary>' +
        '<div class="fold-body">' +
          '<p class="item-body"><strong>处方医嘱原文：</strong>' + esc(c.regimenText || '—') + '</p>' +
          '<p class="item-body"><strong>周期与耐受：</strong>' + esc((c.doseScheduleNote || '') + (c.toleranceNote ? ' · ' + c.toleranceNote : '')) + '</p>' +
          '<small>开具机构：' + esc(c.org || '—') + '</small>' +
        '</div>' +
      '</details>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>抗生素「一次疗程」折叠记录与生物制剂按次注射历程</h2><p>抗生素以单次疗程为折叠单元；生物制剂按注射时间与部位逐次留痕，同步显示于一图秀泳道（照处方抄录，不作疗效排序）</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录疗程/生物制剂</button></div>' +
      (abx.length ? '<h3 class="sub-h3">抗生素单次疗程折叠卡（' + abx.length + ' 轮）</h3>' + abxHtml : '') +
      '<h3 class="sub-h3">生物制剂按次与外用配合历程（' + others.length + ' 项）</h3>' +
      '<ul class="list">' + (others.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '在用中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.doseScheduleNote ? ' · ' + esc(t.doseScheduleNote) : '') + (t.injectionSiteNote ? ' · 部位：' + esc(t.injectionSiteNote) : '') + (t.toleranceNote ? ' · 耐受：' + esc(t.toleranceNote) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无生物制剂或外用记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录疗程/生物制剂</button></div>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床试验（saved_trial · ' + saved.length + ' 项）</h2><p>登记状态一律「未核实」，仅供复诊时向皮肤科主诊医生咨询确认</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏临床试验</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.HsTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预/观察方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span>' +
            '<div class="toolbar"><button type="button" class="btn-mini" data-action="save-trial" data-nct="' + esc(r.nctId) + '" data-tier="' + esc(sc.tier) + '" data-ok="' + esc(sc.ok) + '" data-m="' + esc(sc.m) + '" data-unk="' + esc(sc.unknown) + '">收藏待问</button>' +
            '<a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>化脓性汗腺炎（HS）临床试验粗筛对照（ClinicalTrials.gov 快照 ' + records.length + ' 项 / 库内实测共 ' + (state.trialSnapshotTotal || 292) + ' 项）</h2><p>按建档偏好与档案字段对照客观快照；四档分层（字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足）；待确认项按 0 计；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部研究类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性/真实世界研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="关注方向">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部 HS 研究方向</option>' +
          '<option value="hs_biologic"' + (state.trialPrefs.subtype === 'hs_biologic' ? ' selected' : '') + '>生物制剂（单抗类）</option>' +
          '<option value="hs_small_molecule"' + (state.trialPrefs.subtype === 'hs_small_molecule' ? ' selected' : '') + '>小分子口服 / 新型外用泡沫</option>' +
          '<option value="hs_procedural_laser"' + (state.trialPrefs.subtype === 'hs_procedural_laser' ? ' selected' : '') + '>外科 / 激光 / 超声随访</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选关键词（NCT / Tulisokibart / Secukinumab / Adalimumab / Roflumilast…）">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>照处方抄录的在用药物台账</h2><p>固定标注「以处方为准」；本台不计算、不换算、不提示加量或减量</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 照处方抄录药物</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>起始日期：' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无药物记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与专病门诊备忘</h2><p>集中记录皮肤科、皮肤外科、浅表超声室等就诊科室与门诊时间</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机病历与化验文本抽取（候选核对入库）</h2><p>粘贴血常规/CRP/血沉或门诊记录文本，在本机抽取 HS 核心指标候选（in_use=0），核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-12-02\nIHS4计数: 6 分\n痛觉NRS: 4 分\nCRP: 9.2 mg/L\nESR: 18 mm/h\n血红蛋白: 136 g/L\nBMI: 25.1 kg/m²"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心检查与病历报告原文摘录（' + reps.length + ' 份）</h2><p>皮肤科诊断病历、高频皮肤超声、病理与血常规原文摘录</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      var privDiaries = prof.painDrainageLogs || []
      return '<section class="card priv-card">' +
        '<div class="card-head"><div><h2>个人私密感受与疼痛引流隔离区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板公开摘要、复诊导出或 AI 对话上下文中</p></div>' +
        '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-pain-drainage">＋ 疼痛/引流日记</button><button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条私密感受</button></div></div>' +
        '<h3 class="sub-h3">个人私密随记（' + feels.length + ' 条）</h3>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '个人私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '本人') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密感受记录</li>') + '</ul>' +
        '<h3 class="sub-h3">默认私密的疼痛与引流日记（' + privDiaries.length + ' 条）</h3>' +
        '<ul class="list">' + (privDiaries.map(function (d) {
          return '<li><div><strong>' + esc(d.loggedOn) + ' · ' + esc((d.sideText || '') + d.bodyRegion) + ' · NRS ' + fmtNum(d.painNrs, 1) + ' · 渗液 ' + fmtNum(d.drainageScore, 0) + ' 级</strong> <span class="tag warn">🔒 私密隔离</span><small>' + esc(d.drainageCharacter || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密日记</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>皮肤科与外科复诊准备与问题清单（' + prep.length + ' 条）</h2><p>提前整理下次复诊要带的超声/化验原件与待问问题，一键生成脱敏复诊草稿</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '本人整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.HS_LIVE_API) {
      fetch((window.HS_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-12-02'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }

    if (act === 'save-trial') {
      var nctId = el.getAttribute('data-nct')
      if (!nctId) return
      var exists = (prof.savedTrials || []).some(function (t) { return t.nctId === nctId })
      if (exists) { showToast(nctId + ' 已在待问收藏清单中'); return }
      prof.savedTrials = (prof.savedTrials || []).concat([{
        nctId: nctId,
        recordId: 'CTGOV:' + nctId,
        snapshotDate: '2026-12-02',
        tierLabel: el.getAttribute('data-tier') || '部分对得上',
        matchedCount: Number(el.getAttribute('data-ok') || 0),
        checkedCount: Number(el.getAttribute('data-m') || 0),
        unknownCount: Number(el.getAttribute('data-unk') || 1),
        statusNote: '登记状态，未核实'
      }])
      render()
      showToast('已收藏 ' + nctId + ' 到待问清单')
      return
    }

    if (act === 'create-subject') {
      openDialog('新建个人随访档案',
        '<label class="fld"><span>称呼/化名 *</span><input name="name" required placeholder="如：林安"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="10" max="99" placeholder="如：29"></label>' +
        '<label class="fld"><span>档案备注标签</span><input name="tag" placeholder="如：29岁 · 腋下随访建档"></label>' +
        '<label class="fld"><span>确诊或随访起点日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'hs-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建化脓性汗腺炎（HS）个人随访档案', headline: v.name.trim() + ' 的本机个人档案，可陆续记录发作—缓解区间、受累部位、疼痛引流日记（默认私密）及疗程与超声随访。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['HURLEY_STAGE_CONTEXT', 'IHS4_COUNT', 'PAIN_NRS', 'DRAINAGE_SCORE', 'CRP', 'ESR', 'HGB', 'BMI'],
            hsConfirmRecord: { involvedRegions: [] }, flareEpisodes: [], painDrainageLogs: [], treatmentCourses: [], treatments: [], surgeryEvents: [], ultrasoundFollowups: [], labs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.HS_LIVE_API) {
            fetch((window.HS_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记指标数值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>客观数值 *</span><input name="value" type="number" step="any" required placeholder="输入数值"></label>' +
        '<label class="fld"><span>随访阶段</span><input name="carePhase" placeholder="如：发作期 / 缓解期 / 生物制剂随访"></label>' +
        '<label class="fld"><span>机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '随访期', method: '手工登记', org: '本人记录', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-flare') {
      openDialog('记录发作—缓解区间与病灶计数',
        '<label class="fld"><span>区间类型 *</span><select name="episodeKind"><option value="flare">发作期</option><option value="remission">缓解期</option></select></label>' +
        '<label class="fld"><span>受累部位与左右侧 *</span><input name="bodyRegionsText" required placeholder="如：左侧腋下、右侧腹股沟"></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>炎性结节 / 脓肿 / 引流窦道个数（空格分隔或仅填结节数）</span><input name="noduleCount" type="number" min="0" value="1"></label>' +
        '<label class="fld"><span>痛觉 NRS（0–10）</span><input name="painNrs" type="number" min="0" max="10" step="0.5" value="4"></label>' +
        '<label class="fld"><span>就医与备注</span><input name="soughtCareNote" placeholder="如：门诊换药或居家护理"></label>',
        function (v) {
          var nod = Number(v.noduleCount || 0)
          var rec = {
            episodeKind: v.episodeKind, startDate: v.startDate || today, endDate: null,
            bodyRegionsText: v.bodyRegionsText.trim(), noduleCount: nod, abscessCount: 0, tunnelCount: 0, ihs4Count: nod,
            painNrs: Number(v.painNrs || 0), drainageScore: 1, soughtCareNote: v.soughtCareNote || '', org: '本人记录'
          }
          persistRecord('flare', rec, function (p) { p.flareEpisodes = [rec].concat(p.flareEpisodes || []) })
        })
      return
    }

    if (act === 'add-pain-drainage') {
      openDialog('记一条疼痛与引流日记（默认 is_private=1 私密隔离）',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>受累部位 *</span><select name="bodyRegion"><option value="腋下">腋下</option><option value="腹股沟">腹股沟</option><option value="臀部">臀部</option><option value="乳房下">乳房下</option><option value="会阴">会阴</option></select></label>' +
        '<label class="fld"><span>痛觉 NRS（0–10）</span><input name="painNrs" type="number" min="0" max="10" step="0.5" value="5"></label>' +
        '<label class="fld"><span>渗液评分（0–3 级）</span><input name="drainageScore" type="number" min="0" max="3" value="1"></label>' +
        '<label class="fld"><span>渗液性状与敷料护理</span><input name="drainageCharacter" placeholder="如：少量浆液性渗出，早晚换泡沫敷料"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, bodyRegion: v.bodyRegion, sideText: '', painNrs: Number(v.painNrs || 0), drainageScore: Number(v.drainageScore || 0), drainageCharacter: v.drainageCharacter || '', private: true }
          persistRecord('pain_drainage', rec, function (p) { p.painDrainageLogs = [rec].concat(p.painDrainageLogs || []) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录抗生素疗程或生物制剂注射（同步一图秀泳道）',
        '<label class="fld"><span>方案类别 *</span><select name="courseKind">' +
          '<option value="antibiotic_course">口服抗生素疗程（折叠单元）</option>' +
          '<option value="biologic_secukinumab">司库奇尤单抗按次注射</option>' +
          '<option value="biologic_adalimumab">阿达木单抗按次注射</option>' +
          '<option value="biologic_bimekizumab">比美吉珠单抗按次注射</option>' +
          '<option value="topical_care">局部洗剂与外用护理</option>' +
          '<option value="other">其他方案</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（泳道标签）*</span><input name="title" required placeholder="如：多西环素 12 周疗程 / 司库奇尤单抗第 25 针"></label>' +
        '<label class="fld"><span>照处方抄录医嘱原文</span><textarea name="regimenText" rows="2" placeholder="照处方抄录用法频次（以处方为准）"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>耐受或注射部位备注</span><input name="toleranceNote" placeholder="如：左上臂皮下注射，无红肿"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: null, toleranceNote: v.toleranceNote || '', statusText: '在用中', org: '本人记录' }
          persistRecord('treatment', rec, function (p) { p.treatmentCourses = (p.treatmentCourses || []).concat([rec]); p.treatments = p.treatmentCourses })
        })
      return
    }

    if (act === 'add-surgery') {
      openDialog('登记手术或切开引流（I&D）按次记录',
        '<label class="fld"><span>日期 *</span><input name="eventDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>操作类别 *</span><select name="procedureKind"><option value="incision_drainage">切开引流（I&D）</option><option value="deroofing">窦道去顶术</option><option value="excision">局部切除术</option><option value="dressing_clinic">专病清创换药</option></select></label>' +
        '<label class="fld"><span>部位 *</span><input name="bodyRegion" required placeholder="如：左侧腋下"></label>' +
        '<label class="fld"><span>手术/操作记录原话</span><textarea name="procedureNote" rows="2"></textarea></label>' +
        '<label class="fld"><span>术后换药与病理情况</span><input name="woundCareNote"></label>',
        function (v) {
          var rec = { eventDate: v.eventDate || today, procedureKind: v.procedureKind, bodyRegion: v.bodyRegion.trim(), procedureNote: v.procedureNote || '', woundCareNote: v.woundCareNote || '', org: '本人记录' }
          persistRecord('surgery', rec, function (p) { p.surgeryEvents = [rec].concat(p.surgeryEvents || []) })
        })
      return
    }

    if (act === 'add-ultrasound') {
      openDialog('登记高频皮肤超声复查',
        '<label class="fld"><span>检查日期 *</span><input name="screenedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>检查部位 *</span><input name="bodyRegion" required placeholder="如：双侧腋下及左腹股沟"></label>' +
        '<label class="fld"><span>窦道深度/分支原话</span><input name="sinusTractNote"></label>' +
        '<label class="fld"><span>积液与血流信号原话</span><input name="fluidCollectionNote"></label>' +
        '<label class="fld"><span>下次复查安排</span><input name="nextDueNote"></label>',
        function (v) {
          var rec = { screenedOn: v.screenedOn || today, bodyRegion: v.bodyRegion.trim(), sinusTractNote: v.sinusTractNote || '', fluidCollectionNote: v.fluidCollectionNote || '', nextDueNote: v.nextDueNote || '', org: '本人记录' }
          persistRecord('ultrasound', rec, function (p) { p.ultrasoundFollowups = [rec].concat(p.ultrasoundFollowups || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问皮肤科/外科医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联记录</span><input name="sourceRef" placeholder="如：疗程评估 / 超声对比"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '本人整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条个人私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：疼痛情绪或穿着顾虑"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '个人私密随记', body: v.body.trim(), author: '本人', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('照处方抄录在用药物',
        '<label class="fld"><span>药物名称 *</span><input name="name" required placeholder="如：盐酸多西环素 / 司库奇尤单抗"></label>' +
        '<label class="fld"><span>处方医嘱原文（以处方为准）</span><input name="schedule" placeholder="以处方为准"></label>' +
        '<label class="fld"><span>开具科室/备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '以处方为准', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记资料原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-12-02_皮肤高频超声报告.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="检查报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '检查报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院与科室',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：皮肤科 / 皮肤外科"></label>' +
        '<label class="fld"><span>门诊时间/联络备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.HS_LIVE_API) {
            fetch((window.HS_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出化脓性汗腺炎核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'flares') main.innerHTML = renderFlares(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        state.sel = ['IHS4_COUNT', 'PAIN_NRS', 'CRP', 'DRAINAGE_SCORE']
        state.pinnedPoint = null
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.HS_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.HS_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.HS_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.HS_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[hidrapal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.HS_APP) {
      window.HS_APP.state.trialRecords = t.records
      if (t.totalCount || t.total) window.HS_APP.state.trialSnapshotTotal = t.totalCount || t.total
      if (window.HS_APP.state.page === 'trials') window.HS_APP.render()
    }
  }).catch(function () {})
})()
