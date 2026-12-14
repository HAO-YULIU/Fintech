import { impact, knocks } from './motion.js'
import { warmFaces } from './performance.js'
import { MenuTap } from './controls.js'
import './style.css'
import { View } from './view.js'
import { Director } from './director.js'
import { duration, introLength, tween } from './shots.js'
import { Sound } from './sound.js'
import {
  chapter,
  steps,
  endings,
  relics,
  zones,
  portals,
  points,
  nextExit,
  runs,
  night,
  victory,
  difficulties,
} from './route.js'
import { puzzle, solve, initial, press } from './puzzles.js'
import lines from './lines.json'

const $ = (s) => document.querySelector(s),
  overlay = $('#overlay'),
  screen = $('#screen'),
  hud = $('#hud'),
  act = $('#act')
const glyph = {
  reel: '<path d="M5 8a8 8 0 1 1-1 6M5 3v5h5"/><path d="m10 9 5 3-5 3z"/>',
  audio:
    '<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4zM16 10l5 5m0-5-5 5"/>',
  light: '<path d="M5 3h14v5l-4 4v9H9v-9L5 8zM5 7h14m-7 7v2"/>',
  book: '<path d="M5 4a2 2 0 0 1 2-2h12v17H7a2 2 0 0 0 0 4h12M5 4v17m4-14h6m-6 4h4"/>',
  pause: '<path stroke-width="3" d="M8 5v14M16 5v14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  settings:
    '<path d="M3 7h7m4 0h7M3 17h3m4 0h11"/><circle cx="12" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  headset:
    '<path d="M3 16v-4a9 9 0 0 1 18 0v4M3 13h4v8H5c-1 0-2-1-2-2zM21 13h-4v8h2c1 0 2-1 2-2z"/>',
}
const ico = (n) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true">' + glyph[n] + '</svg>'
const btn = (id, name, cl = 'line') =>
  '<button class="' + cl + '" data-do="' + id + '">' + name + '</button>'
const icon = (id, n, title) =>
  '<button class="icon ' +
  (n === 'close' ? 'close' : '') +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '" data-do="' +
  id +
  '">' +
  ico(n) +
  '</button>'
const row = (...b) => '<div class="row">' + b.join('') + '</div>'
const get = (k, v) => {
  try {
    return JSON.parse(localStorage.getItem('listen.1.' + k)) ?? v
  } catch {
    return v
  }
}
function put(k, v) {
  try {
    localStorage.setItem('listen.1.' + k, JSON.stringify(v))
  } catch {
    toast('此瀏覽器無法保留存檔。')
  }
}
const sound = new Sound(),
  opts = get('options', {
    volume: 0.68,
    light: 1.08,
    sense: 1,
    bob: true,
    assist: true,
    nav: true,
  })
let saved = get('game', null),
  collected = get('endings', []),
  state,
  view,
  nav,
  spirit,
  mode = 'title',
  resume = null,
  torch = false,
  toastTime
let surpriseAt = 0,
  cinema = null,
  waitFor = 0,
  wp = null,
  path = [],
  target = null,
  now = 0,
  bob = 0,
  stepAt = 0,
  threat = 0,
  near = null,
  serial = 0,
  guideUntil = 0
let p = { x: 0, z: 0, yaw: 0, pitch: 0 },
  keys = {},
  stick = [0, 0],
  finger = null,
  look = null,
  moving = false
const touch =
  matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
function toast(text, ms = 2500) {
  clearTimeout(toastTime)
  $('#toast').textContent = text
  toastTime = setTimeout(() => ($('#toast').textContent = ''), ms)
}
function beginAudio() {
  sound.start(opts.volume)
}
const menuTap = new MenuTap()
let backgrounded = false
function stopMovement() {
  menuTap.reset()
  keys = {}
  finger = look = null
  stick = [0, 0]
  moving = false
  $('#joystick b').style.transform = ''
  $('#joystick').classList.remove('run')
}
function show(type, html = '', bg) {
  mode = type
  stopMovement()
  document.body.className = type === 'play' ? 'playing' : ''
  overlay.innerHTML = html
  overlay.scrollTop = 0
  hud.hidden = type !== 'play'
  screen.style.backgroundPosition = ''
  screen.style.backgroundSize = ''
  screen.style.filter = ''
  screen.style.opacity = bg ? '1' : '0'
  screen.hidden = !bg
  $('#rain').hidden = type !== 'title'
  if (bg) screen.style.backgroundImage = 'url(/media/' + bg + '.webp)'
  $('#damage').classList.toggle('hit', type === 'play' && !!spirit?.hurt)
}
function panel(
  type,
  title,
  body,
  tag = '聽　／　第八桌',
  close = 'back',
  extra = '',
) {
  show(
    type,
    '<div class="veil"><div class="panel ' +
      extra +
      '"><header><div><div class="eyebrow">' +
      tag +
      '</div><h2>' +
      title +
      '</h2></div>' +
      (close ? icon(close, 'close', '關閉') : '') +
      '</header>' +
      body +
      '</div></div>',
    state ? null : 'tea',
  )
}
function title() {
  state = null
  spirit = null
  resume = null
  cinema = null
  toast('')
  show(
    'title',
    '<div class="main"><div class="tools">' +
      btn('reel', ico('reel') + ' 重播片頭', 'rerun') +
      icon('audio', opts.volume ? 'audio' : 'mute', '切換音效') +
      icon('settings', 'settings', '遊戲設定') +
      (document.fullscreenEnabled ? icon('full', 'expand', '全螢幕') : '') +
      '</div><div class="landing"><div class="enter"><div class="kicker">南投 · 杉仔坪庄</div><h1 class="title"><img src="/listen.svg" alt="聽"><span class="seal">第八桌</span></h1><nav class="menu">' +
      (saved ? btn('continue', '繼續遊戲', '') : '') +
      btn('new', '開始遊戲', '') +
      btn('archive', '結局回廊', '') +
      btn('guide', '操作說明', '') +
      '</nav></div></div><footer class="foot"><span>' +
      ico('headset') +
      ' 建議戴上耳機　·　含突發驚嚇與追逐</span><b>紀映禾篇　／　' +
      collected.length +
      ' 之 4</b></footer></div>',
    'tea',
  )
  sound.ambient(true, false)
}
function newGame() {
  panel(
    'difficulty',
    '紀映禾篇',
    '<p>十二個人一起上山。<br>出了事以後，點名只剩下十個。</p><div class="list">' +
      difficulties
        .map((e, i) =>
          btn(
            'diff' + i,
            '<b>' + e.name + '</b><span>' + e.note + '</span>',
            'option',
          ),
        )
        .join('') +
      '</div>' +
      row(
        btn('left', '〈 左聲道'),
        btn('right', '右聲道 〉'),
        btn('settings', '調整音量'),
      ) +
      '<p class="small">各難度共用相同劇情。含近距離驚嚇、追逐與失親情節。劇中社團、廟宇及事件皆為虛構。' +
      (saved ? '開始新故事將取代上一次進度，已解鎖結局會保留。' : '') +
      '</p>',
    '選擇難度　／　第一人稱',
    'title',
  )
}
function settings() {
  const fields = [
    ['volume', '音量', 0, 1],
    ['light', '亮度', 0.75, 1.75],
    ['sense', '轉向靈敏度', 0.4, 2.25],
    ['bob', '行走晃動'],
    ['assist', '聲音方向提示'],
    ['nav', '探索引導'],
  ]
  panel(
    'settings',
    '遊戲設定',
    fields
      .map(
        ([k, t, l, h]) =>
          '<label class="setting">' +
          t +
          '<input data-set="' +
          k +
          '" ' +
          (h
            ? 'type="range" min="' +
              l +
              '" max="' +
              h +
              '" step=".01" value="' +
              opts[k] +
              '"'
            : 'type="checkbox" ' + (opts[k] ? 'checked' : '')) +
          '></label>',
      )
      .join('') +
      row(
        btn('left', '試聽左側'),
        btn('right', '試聽右側'),
        btn('back', '完成', 'primary'),
      ),
  )
}
function guide() {
  panel(
    'guide',
    '聽見她，就跑。',
    '<p>手機橫握，左手拖搖桿，推到外圈就能跑。右手滑動轉頭，靠近物件再按調查。</p><p>電腦用 WASD 移動，按住 Shift 快跑。拖曳滑鼠或按方向鍵環顧，點場景可鎖定游標。E 調查或放下，F 照明，Tab 看筆記，Esc 暫停。</p><p>沙——踏、踏。聽見拖行聲就往反方向跑。一次追逐可挨一下，第二次被抓會回到追逐起點。菱形指向下一個轉彎，筆記裡可查看平面圖。</p>' +
      row(btn('back', '我知道了', 'primary')),
  )
}
function archive() {
  panel(
    'archive',
    '結局回廊',
    '<p>已留住 ' +
      collected.length +
      ' 段回憶。終章會保留在決定之前。</p><div class="list">' +
      endings
        .map((e, i) =>
          collected.includes(i)
            ? btn(
                'replay' + i,
                '0' + (i + 1) + '　' + e + '　・　重溫',
                'option',
              )
            : '<div class="rule small">0' + (i + 1) + '　尚未發現</div>',
        )
        .join('') +
      '</div>',
    '杉仔坪庄　／　四種結局',
    'title',
  )
}
let director,
  openingTime = 0
function prepareCinema() {
  if (director) return true
  try {
    view ??= new View($('#world'))
    director = new Director(view.gl)
    return true
  } catch (err) {
    console.warn('WebGL unavailable', err)
    return false
  }
}
function opening() {
  if (!prepareCinema()) return title()
  openingTime = 0
  warmFaces(true)
  const unlock = !sound.ctx || sound.ctx.state !== 'running'
  show(
    'opening',
    '<section class="opening"><header class="spread"><div class="eyebrow">杉仔坪庄　／　19:42</div>' +
      btn('toTitle', '跳過片頭') +
      '</header><div class="reveal"><img src="/listen.svg" alt="聽"><span>第 八 桌</span></div><div class="openFoot">' +
      btn(
        'listen',
        ico(unlock || !opts.volume ? 'mute' : 'audio') +
          (unlock ? ' 輕觸開啟聲音' : opts.volume ? ' 關閉聲音' : ' 開啟聲音'),
        'rerun',
      ) +
      '<div class="progress"><i></i></div></div></section>',
  )
  if (!unlock) sound.note(146, 144, 3, 0.15)
}
function exitOpening() {
  director.stop()
  title()
}
function rollOpening(dt) {
  const last = openingTime,
    t = (openingTime += dt)
  if (t >= introLength) return exitOpening()
  director.draw({ intro: true, n: 0, t, u: 0 })
  $('.opening .progress i').style.width = (100 * t) / introLength + '%'
  $('.reveal').style.opacity =
    tween(10.34, 11.22, t) * (1 - tween(12.84, 13.59, t))
  $('.reveal').style.transform =
    'scale(' + (1 + 0.051 * tween(10, 13.6, t)) + ')'
  const hits = (sec) => last < sec && t >= sec
  if (hits(0.31)) sound.tap()
  if (hits(1.62)) sound.note(296, 288, 2.45, 0.107, 0.36)
  if (hits(3.61)) {
    sound.note(96, 48, 2.73, 0.31)
    sound.note(438, 432, 2.72, 0.123, -0.45)
  }
  if (knocks.some((time) => hits(6.6 + time))) sound.knock(-0.32)
  if (hits(7.55)) sound.ghost(0.37, 0.45)
  if (hits(9.41)) sound.note(1740, 724, 1.42, 0.14, 0.13, 0, true)
  if (hits(10.39)) sound.note(95, 39, 2.93, 0.42)
}
function film(lo, hi, after, label = '紀映禾篇') {
  if (!prepareCinema()) {
    panel(
      'error',
      '無法播放 3D 劇情',
      '<p>請用支援 WebGL 2 的瀏覽器開啟，並確認硬體加速已啟用。</p>' +
        row(btn('title', '回到主選單')),
      '瀏覽器提示',
      null,
    )
    return
  }
  warmFaces(false)
  cinema = { lo, n: lo, hi, after, label, auto: true, elapsed: 0, time: 0 }
  show(
    'film',
    '<div class="cinema"><header class="spread"><span class="eyebrow"></span><div class="inline">' +
      btn('auto', '暫停') +
      btn('skip', '跳過') +
      '</div></header><img class="filmLogo" src="/listen.svg" alt="聽" hidden><div class="say"><b></b><p></p><div class="inline"><div class="progress"><i></i></div><small>輕觸下一句　◇</small></div></div></div>',
  )
  frame()
}
function rollFilm(dt) {
  const c = cinema
  if (c.auto) {
    if (
      [145, 228, 315].includes(c.n) &&
      c.elapsed < impact * c.length &&
      c.elapsed + dt >= impact * c.length
    )
      sound.shock()
    c.elapsed += dt
    c.time += dt
    if (c.elapsed >= c.length) {
      c.n++
      return frame()
    }
  }
  if (!c.auto && !c.dirty) return
  c.dirty = false
  director.draw({
    n: c.n,
    t: c.time,
    u: c.elapsed / c.length,
    speaker: c.speaker,
  })
  $('.say .progress i').style.width =
    (100 * (c.n - c.lo + c.elapsed / c.length)) / (c.hi - c.lo + 1) + '%'
}
function frame() {
  let c = cinema,
    n = c.n
  if (n > c.hi) return finishFilm()
  let text = lines[n],
    parts = text.split('\t'),
    name = parts.length > 1 ? parts.shift() : ''
  if (
    n === 141 ||
    n === 235 ||
    n === 316 ||
    n === 373 ||
    n === 447 ||
    !text ||
    n === 3
  ) {
    c.n++
    return frame()
  }
  if (text.includes('｜') || (text.startsWith('第') && text.includes('章　')))
    c.label = text.split('｜').at(-1)
  $('.cinema .eyebrow').textContent = c.label
  $('.say b').textContent = name || (/章　/.test(text) ? '聽　／　第八桌' : '')
  $('.say p').textContent = parts.join('')
  c.speaker = name
  c.elapsed = 0
  c.length = duration(text)
  c.dirty = true
  $('.filmLogo').hidden = n !== 45
  if ([16, 70, 154, 190, 218, 232, 246, 264, 434, 437, 440].includes(n))
    sound.tap()
  if ([37, 39, 197, 227, 423].includes(n)) sound.note(230, 34, 1.44, 0.47)
  if ([4, 46, 170, 367, 483, 512].includes(n))
    sound.note(246, 239, 2.8, 0.17, -0.4)
  if ([35, 42, 150, 267, 343, 414, 445, 525].includes(n)) {
    sound.knock(0)
    sound.knock(0, 0.32)
    if ([35, 267, 445].includes(n)) sound.knock(0.39, 1.05)
  }
  if (n === 527) sound.knock(0.12)
  if ([41, 147, 233, 308, 355].includes(n)) sound.ghost(-0.6)
}
function finishFilm() {
  const c = cinema
  director.stop()
  cinema = null
  screen.style.filter = ''
  c.after()
}
function readRange(range, after) {
  if (!range.length) return after()
  film(...range, after, chapter[steps[state.i][1]])
}
function start(i) {
  if (saved && !confirm('要用新故事取代目前的進度嗎？')) return
  state = {
    i: 0,
    d: i,
    zone: 'court',
    notes: [],
    items: [],
    work: {},
    seen: [],
    pos: [0, 12, 0],
  }
  save()
  film(
    1,
    45,
    () => film(46, 92, () => restore(state), '第一章　免費的旅行'),
    '序章　躲貓貓',
  )
}
function save() {
  if (state.i > 26) return
  saved = structuredClone(state)
  put('game', saved)
}
function current() {
  return steps[state.i]
}
function restore(s) {
  state = structuredClone(s)
  if (!view) {
    try {
      view = new View($('#world'))
    } catch (e) {
      console.error(e)
      panel(
        'error',
        '無法啟動 3D 畫面',
        '<p>請用支援 WebGL 2 的 Safari 或 Chrome 開啟，並確認硬體加速已啟用。</p>' +
          row(btn('title', '回到主選單')),
        '瀏覽器提示',
        null,
      )
      return
    }
  }
  let run = runs[state.i]
  spirit = null
  if (run) {
    const [zone, x, z, yaw, gx, gz] = run
    state.zone = zone
    state.pos = [x, z, yaw]
    spirit = {
      x: gx,
      z: gz,
      delay: difficulties[state.d].delay,
      immune: 0,
      hurt: false,
      sfx: 0,
      route: [],
      at: 0,
    }
    sound.ghost(0.28)
  }
  threat = 0
  surpriseAt = 0
  let [x, z, yaw] = state.pos
  p = { x, z, yaw, pitch: 0 }
  torch = night(state.i) && state.i < 28
  refresh()
  play()
  if (run) toast('沙——踏、踏。快跑！', 1600)
}
function refresh() {
  nav = view.rebuild(state.zone, state.i)
  if (!nav.clear(p.x, p.z)) {
    let q = nav.path(p, p)[0]
    if (q) {
      p.x = q.x
      p.z = q.z
    }
  }
  sound.ambient(['court', 'tea'].includes(state.zone), !!spirit)
  navAt = 0
}
function play() {
  show('play')
  waitFor = now + 0.15
  guideUntil = now + 8
  $('#place').textContent = zones[state.zone] + '　／　' + chapter[current()[1]]
  $('#task').textContent = current()[2]
  $('#actions').innerHTML =
    icon('light', 'light', '手電筒 F') +
    icon('notes', 'book', '筆記 Tab') +
    icon('pause', 'pause', '暫停 Esc')
  $('#actions button').classList.toggle('on', torch)
  $('#guide').textContent = touch
    ? '左側移動・推到底快跑　／　右側滑動轉頭'
    : 'WASD 移動　 Shift 跑　 滑鼠轉頭　 E 調查　 F 照明　 Tab 筆記'
  $('#warn').textContent = ''
  navAt = 0
  navigation()
}
function pause() {
  if (mode !== 'play') return
  panel(
    'pause',
    '暫停',
    '<p>' +
      zones[state.zone] +
      '　／　' +
      difficulties[state.d].name +
      '<br>' +
      current()[2] +
      '</p><div class="list">' +
      btn('play', '繼續遊戲', 'primary') +
      btn('settings', '遊戲設定') +
      btn('guide', '操作說明') +
      btn('retry', '回到檢查點') +
      btn('title', '回到主選單') +
      '</div>',
    '聽　／　' + chapter[current()[1]],
    'play',
  )
}
function toggle() {
  torch = !torch
  $('#actions button')?.classList.toggle('on', torch)
  sound.tap()
}
function checkPoint() {
  if (!spirit) {
    state.pos = [p.x, p.z, p.yaw]
    save()
  }
}
function advance() {
  let oldStep = state.i
  state.notes.push(state.i)
  state.i++
  if (oldStep === 7) {
    state.zone = 'court'
    state.pos = [0, 12, 0]
  } else if (oldStep === 11) {
    state.zone = 'court'
    state.pos = [12, -2, -Math.PI / 2]
  } else if (oldStep === 15) {
    state.zone = 'old'
    state.pos = [-8, -4, 0]
  } else if (oldStep === 21) {
    state.zone = 'tea'
    state.pos = [0, -16, Math.PI / 2]
  } else state.pos = [p.x, p.z, p.yaw]
  if (state.i < 27) save()
  restore(state)
  if (!spirit)
    toast(
      state.i > 26
        ? '記憶深處　／　' + current()[2]
        : '已記入筆記　·　' + current()[2],
      2400,
    )
}
function portal(e) {
  state.zone = e.to
  ;[p.x, p.z] = e.dest
  p.yaw = Math.atan2(-p.x, p.z)
  p.pitch = 0
  refresh()
  checkPoint()
  play()
  toast(zones[state.zone])
}
function attempt() {
  if (mode !== 'play' || now < waitFor || !near) return
  if (near.refuge) {
    spirit = null
    refresh()
    play()
    sound.good()
    toast('聲音停了。回去繼續調查。')
    return
  }
  sound.tap()
  if (near.to) return portal(near)
  if (near.extra) {
    state.items.push(near.extra)
    checkPoint()
    toast('收好' + relics[near.extra] + '　' + state.items.length + ' / 3')
    sound.good()
    navAt = 0
    navigation()
    return
  }
  if (near.lore) {
    panel(
      'info',
      near.name,
      '<p>' + near.lore + '</p>' + row(btn('play', '放下', 'primary')),
      '調查　／　' + zones[state.zone],
      'play',
    )
    return
  }
  if (near.key !== current()[0]) return
  const [key, , goal, before, type, after] = current()
  if (type === 'return' && (torch || moving)) {
    toast('先熄滅手電筒，停下腳步。')
    return
  }
  if (key === 'alarm' && state.items.length < 3) {
    panel(
      'check',
      '時鐘還在倒轉',
      '<p>南側還有 ' +
        (3 - state.items.length) +
        ' 件遺物。少了它們，無法完成所有結局。</p>' +
        row(btn('play', '再找一下'), btn('forward', '先前進')),
      '懷恩樓　／　遺物',
      'play',
    )
    return
  }
  if (type === 'run') {
    spirit = null
    sound.good()
    $('#damage').classList.remove('hit')
  }
  const seen = state.seen.includes(state.i)
  const next = () => {
    if (!seen && type && type !== 'run' && type !== 'end') {
      state.seen.push(state.i)
      checkPoint()
    }
    if (type === 'end') return choose()
    if (type === 'return') return returnItem()
    if (type && type !== 'run') return mechanism()
    readRange(after, advance)
  }
  readRange(seen ? [] : before, next)
}

let q,
  v,
  seqTimer = 0
function mechanism() {
  const k = current()[4]
  q = puzzle(k, state.d)
  v = state.work[k] ?? initial(q)
  panel(
    'mechanism',
    q.title,
    '<p>' +
      q.clue +
      '</p><div id="pieces" class="pieces"></div><div id="feedback"></div>' +
      row(
        btn('hint', '提示'),
        btn('clear', '重置'),
        q.type === 'sound' ? btn('hear', '▷ 試聽') : '',
        btn('solve', '確認', 'primary'),
        btn('put', touch ? '放下' : '放下 E'),
      ),
    '調查　／　' + points[current()[0]][3],
    'put',
  )
  drawPieces()
  if (q.type === 'sound') hear()
}
function drawPieces() {
  const a =
    q.type === 'dial'
      ? v
      : q.type === 'tiles'
        ? v.map((b, i) => (b ? '◆' : '◇'))
        : q.cards
  $('#pieces').innerHTML = a
    .map((s, i) =>
      btn(
        'piece' + i,
        (q.type === 'order' && v.includes(i) ? v.indexOf(i) + 1 + ' · ' : '') +
          s,
        'piece ' +
          (!q.cards ? 'big ' : '') +
          ((q.type === 'tiles' ? v[i] : q.type !== 'dial' && v.includes(i))
            ? 'sel'
            : ''),
      ),
    )
    .join('')
  $('#feedback').textContent =
    q.type === 'dial'
      ? '點擊每一格轉動數字。'
      : q.type === 'sound'
        ? v.map((n) => q.cards[n]).join('　') || '聽完後依序敲擊。'
        : q.type === 'order'
          ? '已選 ' + v.length + ' / ' + q.answer.length + '　再按一次可移除。'
          : ''
}
function hear() {
  const id = ++serial
  q.answer.forEach((n, j) =>
    setTimeout(() => {
      if (mode !== 'mechanism' || serial !== id) return
      for (let i = 0; i <= n; i++) sound.knock(0, i * 0.23)
      if (opts.assist)
        $('#feedback').textContent = '第 ' + (j + 1) + ' 組　' + q.cards[n]
    }, j * 1050),
  )
}
function solveNow() {
  if (!solve(q, v)) {
    $('#feedback').textContent = '對不上。' + q.hint
    sound.step(0)
    return
  }
  sound.good()
  threat = 0
  readRange(current()[5], advance)
}
function choose() {
  const ok = victory(state)
  panel(
    'choice',
    '米米，飯都冷了。',
    '<p>遠處的山又響了。以棠在撐著棚架，知芸在搖頭。媽媽旁邊那張紅凳還是空的。</p><div class="list">' +
      ['拉近紅凳，坐到媽媽身邊', '握住以棠的手下山', '拉知芸離開第八桌']
        .map((s, n) => btn('end' + n, s))
        .join('') +
      (ok
        ? btn('true', '把紅色錄音機放回桌上', 'primary')
        : btn('goBack', '回懷恩樓補找遺物　' + state.items.length + ' / 3')) +
      '</div><small>終章已存檔，讀檔後可重新選擇。</small>',
    '終章　／　十九點四十二分',
    'play',
  )
}
function returnItem() {
  panel(
    'give',
    '黑暗裡的聲音',
    '<p>' +
      [
        '床板底下，啪地一聲。橡皮筋彈回了木頭上。',
        '倒下的櫃子旁，有顆輪子空轉。',
        '隔間後，有指甲在輕輕刮金屬。',
      ][state.i - 28] +
      '</p><div class="list">' +
      Object.keys(relics)
        .map((k) => btn('give-' + k, '放下' + relics[k]))
        .join('') +
      '</div>',
    '救援通道　／　' + (state.i - 27) + ' · 3',
    'play',
  )
}
const endRanges = [
  [374, 396],
  [397, 417],
  [418, 437],
  [438, 527],
]
function ending(n, replay = false) {
  film(...endRanges[n], () => endCard(n, replay), '第八桌　／　' + endings[n])
}
function endCard(n, replay) {
  if (!collected.includes(n)) {
    collected.push(n)
    put('endings', collected)
  }
  state = null
  spirit = null
  panel(
    'endcard',
    endings[n],
    '<p>' +
      [
        '她不喜歡照片裡那個人。',
        '「妳這次可以待多久？」',
        '舞台底下，十三支手機同時響起。',
        '「好。那就回家吧。」',
      ][n] +
      '</p><div class="rule">結局回廊　' +
      collected.length +
      ' / 4</div>' +
      row(
        btn('title', '回到主選單'),
        replay
          ? btn('archive', '回到回廊', 'primary')
          : btn('continue', '重返第八桌', 'primary'),
      ),
    '聽　／　結局 0' + (n + 1),
    null,
  )
}
function journal() {
  navigation()
  panel(
    'notes',
    '映禾的筆記',
    '<div class="columns"><div><p>' +
      current()[2] +
      '</p><canvas id="plan" width="600" height="470"></canvas><small>白色為自己，金色虛線指向下一處。紅點是遺物。</small></div><div><h3>帶著的東西</h3><p class="small">' +
      [
        '手機',
        state.i >= 3 ? '半張合照' : '',
        state.i >= 18 ? '原帶' : '',
        state.i >= 23 ? '救援訪談' : '',
        ...state.items.map((k) => relics[k]),
      ]
        .filter(Boolean)
        .join('　／　') +
      '</p><h3>調查記錄</h3><div class="entries">' +
      state.notes
        .slice()
        .reverse()
        .map((n) => '<p class="rule">' + steps[n][6] + '</p>')
        .join('') +
      '</div></div></div>' +
      row(btn('play', '收起筆記', 'primary')),
    '走訪地點　／　' + zones[state.zone],
    'play',
    'notebook',
  )
  const c = $('#plan').getContext('2d'),
    s = Math.min(580 / (2 * nav.X), 448 / (2 * nav.Z))
  c.fillStyle = '#0c1717'
  c.fillRect(0, 0, 600, 470)
  c.translate(300, 235)
  c.scale(s, s)
  c.strokeStyle = '#afa884'
  c.lineWidth = 1 / s
  c.strokeRect(-nav.X, -nav.Z, nav.X * 2, nav.Z * 2)
  for (let b of nav.blocks) {
    c.fillStyle = '#536764'
    c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  }
  c.strokeStyle = '#edbf71'
  c.lineWidth = 3 / s
  c.setLineDash([6 / s, 6 / s])
  c.beginPath()
  path.forEach((t) => c.lineTo(t.x, t.z))
  c.stroke()
  const mark = (x, z, col, txt) => {
    c.fillStyle = col
    c.beginPath()
    c.arc(x, z, 6 / s, 0, Math.PI * 2)
    c.fill()
    c.font = 'bold ' + 20 / s + 'px sans-serif'
    c.textAlign = x > 0 ? 'right' : 'left'
    c.fillText(txt, x + (x > 0 ? -10 : 10) / s, z)
  }
  for (let e of portals(state.zone, state.i)) mark(e.x, e.z, '#b8c9b3', e.label)
  for (let a of extras()) mark(a.x, a.z, '#f18467', a.name)
  mark(target.x, target.z, '#f0bf78', target.name || target.label)
  c.translate(p.x, p.z)
  c.rotate(p.yaw)
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(0, -15 / s)
  c.lineTo(-9 / s, 9 / s)
  c.lineTo(0, 6 / s)
  c.lineTo(9 / s, 9 / s)
  c.fill()
}
function extras() {
  if (state.zone !== 'old' || state.i !== 25) return []
  return Object.keys(relics)
    .filter((k) => !state.items.includes(k))
    .map((k) => ({
      x: points[k][1],
      z: points[k][2],
      name: relics[k],
      extra: k,
    }))
}
const details = {
  altar:
    '線香被風吹得一面倒。灰燼裡只剩半張摸彩券，日期是民國九十九年十月十六日。',
  meal: '籤筒旁壓著張舊照片。春綢坐在最靠近側門的位子，旁邊一張凳子的腳纏了白膠布。',
  gate: '山路上全是泥。手機只剩一格訊號。以棠說，走散了就在廟門口集合。',
  window:
    '木板封著每一扇窗，唯獨二樓那間例外。白窗簾底下，彷彿有人剛剛鬆開了手。',
  drink: '水漬從這裡開始，一直拖到樓梯。飲水機是乾的。',
  rail: '鐵鍊上都是灰，腳印卻從門裡走到外面。',
  desk: '舊圖上的廚房連著懷恩樓。三樓那條走廊已被紅筆整條塗掉。',
  safe: '門板靠近地面的地方，留著兩道矮矮的刮痕。',
  fork: '管理室亮著一盞黃燈。水聲靠右邊，左側有大片茶田。',
}
let navAt = 0
function navigation() {
  const key = current()[0],
    [zone, x, z, name] = points[key]
  const doors = spirit ? [] : portals(state.zone, state.i)
  const more = extras()
  target =
    zone === state.zone
      ? { x, z, key, name }
      : nextExit(state.zone, zone, state.i)
  if (spirit?.refuge) target = spirit.refuge
  if (!target) return
  if (state.i === 25 && more.length && dist(p, target) > 2.15)
    target = more.slice().sort((a, b) => dist(p, a) - dist(p, b))[0]
  let candidates = [...more, ...doors]
  if (!spirit?.refuge && zone === state.zone)
    candidates.unshift({ x, z, name, key })
  if (!spirit)
    for (let [k, lore] of Object.entries(details)) {
      const [a, x, z, name] = points[k]
      if (a === state.zone && key !== k) candidates.push({ x, z, lore, name })
    }
  near = candidates.find(
    (o) => dist(p, o) < (o.lore ? 1.65 : 2.23) && nav.line(p, o),
  )
  const closeGoal = dist(p, target) < 2.23 && (!spirit || nav.line(p, target))
  if (closeGoal) near = target
  act.hidden = !near
  if (near)
    act.textContent =
      (touch ? '' : 'E　') +
      (near.to
        ? '前往' + near.label
        : near.extra
          ? '收好' + near.name
          : spirit
            ? '躲進' + near.name
            : '調查 ' + near.name)
  if (now > navAt || !wp) {
    path = nav.path(p, target)
    wp = path[Math.min(5, path.length - 1)] || target
    if (path.length <= 5) wp = target
    navAt = now + 0.18
  }
  const dir = Math.atan2(wp.x - p.x, p.z - wp.z) - p.yaw,
    angle = Math.atan2(Math.sin(dir), Math.cos(dir))
  const marker = $('#target')
  marker.hidden = !opts.nav || closeGoal
  if (!marker.hidden) {
    marker.style.left = clamp(50 + angle * 48, 15, 85) + '%'
    let html =
      (target.label || target.name) +
      ' · ' +
      Math.ceil(dist(p, target)) +
      'm' +
      (Math.abs(angle) < 0.74
        ? '<em style="transform:rotate(45deg)"></em>'
        : '<b>' + (angle < 0 ? '↶' : '↷') + '</b>')
    if (marker.innerHTML !== html) marker.innerHTML = html
  }
  $('#hearts').textContent = spirit
    ? spirit.hurt
      ? '受傷　再一次就會被抓到'
      : '追逐中　◆ ◆'
    : torch
      ? '照明中'
      : ''
  $('#hearts').classList.toggle('hurt', !!spirit?.hurt)
  if (now > guideUntil) $('#guide').textContent = ''
}
function scare() {
  sound.shock()
  $('#scare')?.remove()
  const d = document.createElement('div')
  d.id = 'scare'
  d.innerHTML =
    '<svg viewBox="0 0 640 400" style="width:100%;height:100%;stroke:none" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="skin"><stop stop-color="#b4af92"/><stop offset="1" stop-color="#101415"/></radialGradient><filter id="dust"><feTurbulence baseFrequency=".28" numOctaves="4" result="noise"/><feComposite in="noise" in2="SourceGraphic" operator="in" result="grain"/><feBlend in="SourceGraphic" in2="grain" mode="multiply"/></filter></defs><g transform="rotate(13 320 200)" filter="url(#dust)"><ellipse cx="320" cy="196" rx="168" ry="245" fill="url(#skin)"/><ellipse cx="320" cy="356" rx="43" ry="82" fill="#080404"/>' +
    [251, 389]
      .map(
        (x) =>
          '<ellipse cx="' +
          x +
          '" cy="158" rx="47" ry="29" fill="#111010"/><ellipse cx="' +
          x +
          '" cy="157" rx="27" ry="16" fill="#bcb9a5"/><circle cx="' +
          x +
          '" cy="157" r="16" fill="#000"/><circle cx="' +
          (x + 3) +
          '" cy="152" r="3" fill="#fff"/>',
      )
      .join('') +
    Array.from(
      { length: 41 },
      (_, j) =>
        '<path stroke="#080807" stroke-width="' +
        (j % 7) +
        '" d="M' +
        (135 + 9 * j) +
        ' -55 q ' +
        (j < 23 ? -66 : 63) +
        ' 140 ' +
        (j < 23 ? -110 : 100) +
        ' 485"/>',
    ).join('') +
    '</g></svg>'
  d.style.backgroundImage = 'url(/media/mother.webp)'
  d.style.backgroundSize = 'max(265vw,265vh) auto'
  d.style.backgroundPosition = '91% 38%'
  const hide = new Image()
  hide.onload = () => d.replaceChildren()
  hide.src = '/media/mother.webp'
  document.body.append(d)
  setTimeout(() => d.remove(), 780)
}
function intrusion() {
  const spots = {
    12: [-11, -7, 0, 11],
    13: [3, -9, 12, 6],
    14: [9, 0, -8, -4],
    16: [-5, -3, -13, 0],
    17: [-10, -3, -13, 0],
    19: [-4, -5, 0, 5],
    23: [7, -3, -8, -4],
  }
  const [x, z, a, b] = spots[state.i]
  checkPoint()
  state.escaped = state.i
  threat = 0
  serial++
  spirit = {
    x,
    z,
    delay: difficulties[state.d].delay,
    immune: 0,
    hurt: false,
    sfx: 0,
    route: [],
    at: 0,
    refuge: { x: a, z: b, name: '避開她', refuge: true },
  }
  refresh()
  play()
  $('#task').textContent = '放下機關，先躲開她！'
  toast('跟著提示跑，離開她的視線。')
  sound.ghost(0.6)
}
function chase(dt) {
  const g = spirit
  if (!g) return
  g.delay -= dt
  g.immune -= dt
  const D = dist(p, g),
    dir = Math.atan2(g.x - p.x, p.z - g.z) - p.yaw
  if (now > g.sfx) {
    sound.ghost(Math.sin(dir), clamp(6 / (D + 2), 0.32, 0.91))
    g.sfx = now + clamp(0.94 + 0.057 * D, 1.03, 1.94)
  }
  $('#warn').textContent = opts.assist
    ? (Math.sin(dir) > 0.35 ? '右' : Math.sin(dir) < -0.35 ? '左' : '') +
      (Math.cos(dir) > 0 ? '前' : '後') +
      '方　·　' +
      (g.delay > 0 ? '沙——踏、踏' : '腳步逼近')
    : ''
  if (g.delay > 0 || g.immune > 0) return
  if (g.at < now) {
    g.at = now + 0.2
    g.route = nav.path(g, p)
  }
  const goal = nav.line(g, p)
    ? p
    : g.route
        .slice(0, 6)
        .reverse()
        .find((q) => nav.line(g, q)) ||
      g.route[1] ||
      p
  let d = dist(g, goal) || 1,
    s = Math.min(1, (difficulties[state.d].speed * dt) / d)
  nav.walk(g, (goal.x - g.x) * s, (goal.z - g.z) * s)
  if (D < 1.18 && nav.line(g, p)) {
    scare()
    if (g.hurt) {
      panel(
        'dead',
        '她找到妳了。',
        '<p>' +
          (g.refuge
            ? '機關進度還在。聽到拖行聲，先放下手邊的東西再跑。'
            : [
                '沿原路跑回 202，進入左側數來第二間房。',
                '朝送餐道跑，看到舊辦公室的牌子就轉進去。',
                '茶樹間兩邊都有路。貼著岔路走，朝黃燈靠近。',
              ][[7, 15, 21].indexOf(state.i)]) +
          '</p>' +
          row(btn('title', '主選單'), btn('retry', '從追逐前重試', 'primary')),
        '失去意識',
        null,
      )
    } else {
      g.hurt = true
      g.immune = 3.3
      $('#damage').classList.add('hit')
      toast('快跑！她又要追來了。')
    }
  }
}
function command(id) {
  const unlocked = sound.ctx?.state === 'running'
  beginAudio()
  if (id === 'reel') return opening()
  if (id === 'toTitle') return exitOpening()
  if (id === 'listen') {
    if (unlocked || !opts.volume) {
      opts.volume = opts.volume ? 0 : 0.68
      put('options', opts)
      sound.volume(opts.volume)
    }
    $('[data-do="listen"]').innerHTML =
      ico(opts.volume ? 'audio' : 'mute') +
      (opts.volume ? ' 關閉聲音' : ' 開啟聲音')
    sound.note(156, 146, 1.34, 0.17)
    return
  }
  if (id === 'title') return title()
  if (id === 'full')
    return (
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
    ).catch(() => toast('瀏覽器未開放全螢幕'))
  if (id === 'audio') {
    opts.volume = opts.volume ? 0 : 0.68
    sound.volume(opts.volume)
    put('options', opts)
    title()
    sound.tap()
    return
  }
  if (id === 'new') return newGame()
  if (id === 'continue' || id === 'retry') return restore(saved)
  if (id === 'archive') return archive()
  if (id === 'back') return (resume || title)()
  if (id === 'guide' || id === 'settings') {
    if (!['title', 'difficulty', 'pause'].includes(mode)) return
    resume =
      mode === 'difficulty' ? newGame : mode === 'pause' ? pauseAgain : title
    return id === 'guide' ? guide() : settings()
  }
  if (id === 'left' || id === 'right')
    return sound.ghost(id === 'left' ? -1 : 1, 0.7)
  if (id.startsWith('diff')) return start(+id.at(-1))
  if (id === 'light') return toggle()
  if (id === 'auto') {
    cinema.auto = !cinema.auto
    cinema.dirty = true
    $('[data-do="auto"]').textContent = cinema.auto ? '暫停' : '播放'
    return
  }
  if (id === 'skip') return finishFilm()
  if (id === 'next') {
    cinema.n++
    return frame()
  }
  if (id === 'notes') return journal()
  if (id === 'play' || id === 'put') {
    if (id === 'put' && threat >= 18) return intrusion()
    if (id === 'put') {
      checkPoint()
      serial++
    }
    return play()
  }
  if (id === 'pause') return pause()
  if (id === 'act') return attempt()
  if (id === 'forward') return readRange(current()[3], advance)
  if (id === 'goBack') {
    state.i = 25
    state.zone = 'old'
    state.pos = [0, 0, Math.PI]
    state.notes = state.notes.filter((i) => i < 25)
    save()
    return restore(state)
  }
  if (id === 'hear') return hear()
  if (id === 'hint') {
    $('#feedback').textContent = q.hint
    return
  }
  if (id === 'solve') return solveNow()
  if (id.startsWith('piece') || id === 'clear') {
    const n = +id.slice(5)
    serial++
    if (id === 'clear') v = initial(q)
    else {
      v = press(q, v, n)
      if (q.type === 'sound') {
        for (let j = 0; j <= n; j++) sound.knock(0, 0.2 * j)
      } else sound.tap()
    }
    state.work[current()[4]] = v
    checkPoint()
    drawPieces()
    return
  }
  if (id.startsWith('end')) return ending(+id.at(-1))
  if (id.startsWith('replay')) return ending(+id.at(-1), true)
  if (id === 'true')
    return film(439, 446, () =>
      panel(
        'knock',
        '她敲了兩下。',
        '<p>孟涵把桌上的碗盤挪到旁邊，空出一小塊桌面。</p>' +
          row(btn('once', '輕輕敲一下', 'primary')),
        '第八桌　／　紅桌巾',
        null,
      ),
    )
  if (id === 'once') {
    sound.knock()
    return film(448, 450, advance)
  }
  if (id.startsWith('give-')) {
    if (id.slice(5) !== current()[0]) return toast('聲音還沒停。再聽一次。')
    sound.good()
    if (state.i === 30)
      return film(474, 527, () => endCard(3, false), '天亮以前')
    return readRange(current()[5], advance)
  }
}
function pauseAgain() {
  mode = 'play'
  pause()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b && !b.disabled) {
    if (
      (b.dataset.do === 'pause' || b.dataset.do === 'settings') &&
      !menuTap.accept(e, b)
    )
      return
    command(b === act ? 'act' : b.dataset.do)
    return
  }
  if (mode === 'opening' && (!sound.ctx || sound.ctx.state !== 'running'))
    return command('listen')
  if (mode === 'film' && e.target.closest('.cinema')) command('next')
})
overlay.addEventListener('input', (e) => {
  const k = e.target.dataset.set
  if (!k) return
  opts[k] = e.target.type === 'checkbox' ? e.target.checked : +e.target.value
  sound.volume(opts.volume)
  put('options', opts)
  if (view && state && k === 'light')
    view.draw(p, spirit, opts, now, 0, 0, torch)
})
function aim(dx, dy) {
  p.yaw += dx * 0.0038 * opts.sense
  p.pitch = clamp(p.pitch - dy * 0.0038 * opts.sense, -1.15, 1.14)
}
function joy(e) {
  let r = $('#joystick').getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2
  let d = Math.max(r.width * 0.38, Math.hypot(x, y))
  stick = [x / d, y / d]
  $('#joystick b').style.transform =
    'translate(' +
    stick[0] * r.width * 0.32 +
    'px,' +
    stick[1] * r.width * 0.32 +
    'px)'
  $('#joystick').classList.toggle('run', Math.hypot(...stick) > 0.84)
}
function wake() {
  if (!backgrounded || document.hidden) return
  backgrounded = false
  prev = performance.now()
}
document.addEventListener('pointerdown', (e) => {
  wake()
  const b = e.target.closest('button')
  menuTap.start(e, b, finger !== null || look !== null)
  if (mode !== 'play' || b || e.button !== 0) return
  const pad = e.target.closest('#joystick')
  // Bind drags to their original surface, even when a finger crosses a button.
  if ((pad && finger !== null) || (!pad && look)) return
  const owner = pad || document.body
  if (owner.setPointerCapture) {
    try {
      owner.setPointerCapture(e.pointerId)
    } catch {}
  }
  if (pad) {
    finger = e.pointerId
    joy(e)
  } else look = { id: e.pointerId, x: e.clientX, y: e.clientY }
})
document.addEventListener('pointermove', (e) => {
  menuTap.move(e)
  if (mode !== 'play') return
  if (e.pointerId === finger) return joy(e)
  if (look?.id === e.pointerId) {
    const scale = e.pointerType === 'touch' ? 1.8 : 1
    aim((e.clientX - look.x) * scale, (e.clientY - look.y) * scale)
    look.x = e.clientX
    look.y = e.clientY
  }
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  document.addEventListener(type, (e) => {
    if (type === 'pointerup')
      menuTap.end(
        e,
        document.elementFromPoint(e.clientX, e.clientY)?.closest('button'),
      )
    if (
      type === 'pointercancel' ||
      (type === 'lostpointercapture' && menuTap.down?.id === e.pointerId)
    )
      menuTap.reset()
    if (e.pointerId === finger) {
      finger = null
      stick = [0, 0]
      $('#joystick b').style.transform = ''
      $('#joystick').classList.remove('run')
    }
    if (look?.id === e.pointerId) look = null
  })
addEventListener('keydown', (e) => {
  wake()
  const k = e.code
  if (mode === 'opening' && k === 'Escape') return command('toTitle')
  if (k === 'Tab' && (mode === 'play' || mode === 'notes')) e.preventDefault()
  if (e.repeat) return
  if (mode === 'play') {
    keys[k] = true
    if (k === 'KeyE') attempt()
    if (k === 'KeyF') toggle()
    if (k === 'Tab') journal()
    if (k === 'Escape') pause()
  } else if (
    mode === 'film' &&
    ['Space', 'Enter', 'KeyE'].includes(k) &&
    e.target.tagName !== 'BUTTON'
  ) {
    e.preventDefault()
    command('next')
  } else if (mode === 'film' && k === 'Escape') command('skip')
  else if (k === 'Tab' && mode === 'notes') play()
  else if (k === 'KeyE' && ['mechanism', 'info', 'give'].includes(mode))
    command(mode === 'mechanism' ? 'put' : 'play')
  else if (k === 'Escape') overlay.querySelector('header button.close')?.click()
})
addEventListener('keyup', (e) => {
  keys[e.code] = false
})
addEventListener('resize', () => {
  view?.resize()
  if (cinema) cinema.dirty = true
})
// Losing focus stops the simulation without navigating to a menu.
function suspendInput() {
  backgrounded = true
  stopMovement()
}
addEventListener('blur', suspendInput)
addEventListener('focus', wake)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    suspendInput()
    sound.ctx?.suspend()
  } else {
    wake()
    sound.ctx?.resume().catch(() => {})
    if (cinema) cinema.dirty = true
  }
})
document.addEventListener('contextmenu', (e) => {
  if (mode === 'play') e.preventDefault()
})
function movement(dt) {
  const key = (k) => +!!keys[k]
  let x = key('KeyD') - key('KeyA') + stick[0],
    y = key('KeyW') - key('KeyS') - stick[1]
  p.yaw += (key('ArrowRight') - key('ArrowLeft')) * dt * 2.4 * opts.sense
  p.pitch = clamp(
    p.pitch + (key('ArrowUp') - key('ArrowDown')) * dt * 1.6,
    -1.15,
    1.14,
  )
  const mag = Math.hypot(x, y)
  moving = mag > 0.09
  let running =
    key('ShiftLeft') || key('ShiftRight') || Math.hypot(...stick) > 0.84
  if (moving) {
    const speed = ((running ? 5.85 : 3.1) * dt) / Math.max(1, mag),
      sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw)
    nav.walk(p, (cs * x + sn * y) * speed, (sn * x - cs * y) * speed)
    if (now > stepAt) {
      sound.step(Math.sin(now * 8) * 0.24, running ? 0.19 : 0.11)
      stepAt = now + (running ? 0.265 : 0.435)
    }
  }
  bob = opts.bob && moving ? Math.sin(now * (running ? 14 : 9)) * 0.029 : 0
  if (state.i >= 28 && state.zone === 'old' && now > seqTimer) {
    const [, x, z] = points[current()[0]],
      angle = Math.atan2(x - p.x, p.z - z) - p.yaw,
      pan = Math.sin(angle)
    if (!torch && !moving) {
      if (state.i === 28) sound.note(890, 138, 0.21, 0.27, pan)
      if (state.i === 29) sound.note(345, 613, 0.83, 0.16, pan)
      if (state.i === 30) sound.note(2950, 1190, 0.56, 0.24, pan, 0, true)
      $('#warn').textContent = opts.assist
        ? (pan > 0.28
            ? '右側'
            : pan < -0.28
              ? '左側'
              : Math.cos(angle) < 0
                ? '身後'
                : '前方') + '傳來細微聲音'
        : ''
    } else $('#warn').textContent = '關燈，停下腳步'
    seqTimer = now + 1.7
  }
}
let prev = performance.now()
function loop(ms) {
  const dt = clamp((ms - prev) / 1000, 0, 0.06)
  const movieDt = Math.min(0.33, Math.max(0, (ms - prev) / 1000))
  prev = ms
  if (document.hidden || (backgrounded && ['play', 'mechanism'].includes(mode)))
    return requestAnimationFrame(loop)
  if (mode === 'opening') rollOpening(movieDt)
  else if (mode === 'film' && cinema) rollFilm(movieDt)
  if (mode === 'play') {
    now += dt
    movement(dt)
    navigation()
    chase(dt)
    if (mode === 'play' && spirit && near === target && dist(p, target) < 1.4)
      attempt()
    if (mode === 'play') {
      let glimpse = null
      if (
        state.i === 5 &&
        state.zone === 'inn' &&
        p.x > -4 &&
        p.x < 6 &&
        p.z > -2
      ) {
        if (!surpriseAt) {
          surpriseAt = now + 0.84
          sound.knock(1)
        }
        if (now < surpriseAt) glimpse = { x: 9.6, z: 0.26 }
      }
      view.draw(p, spirit || glimpse, opts, now, dt, bob, torch)
    }
  } else if (
    mode === 'mechanism' &&
    state.escaped !== state.i &&
    [12, 13, 14, 16, 17, 19, 23].includes(state.i)
  ) {
    threat += dt
    if (threat > 18 && threat - dt <= 18) {
      sound.ghost(0.8)
      toast('腳步逼近……先放下機關！')
    }
    if (threat > 23) intrusion()
  } else if (mode === 'pause' || (mode === 'settings' && state)) {
    /* keep the last frame */
  }
  requestAnimationFrame(loop)
}
opening()
requestAnimationFrame(loop)
