import { tween } from './shots.js'

// Chapter, location, distance travelled before the cue, apparition style,
// preferred sighting distance, side of the path. No encounters during the
// three listening puzzles or anywhere a real pursuit is already active.
const beats = [
  [0, 'court', 2.1, 'watch', 8, -1],
  [1, 'inn', 1.8, 'pass', 7, 1],
  [4, 'inn', 2.4, 'watch', 5, -1],
  [5, 'inn', 3.6, 'rush', 8, 1],
  [6, 'inn', 0.65, 'ceiling', 3.9, -1],
  [10, 'court', 4, 'pass', 6, -1],
  [11, 'court', 1.5, 'rush', 5, 1],
  [12, 'court', 5.4, 'watch', 8, -1],
  [14, 'old', 4.5, 'ceiling', 8, 1],
  [17, 'old', 0.95, 'breath', 3, -1],
  [18, 'home', 1.8, 'pass', 4, 1],
  [20, 'home', 1.15, 'rush', 4, -1],
  [22, 'tea', 1.5, 'watch', 5, 1],
  [23, 'old', 5, 'rush', 8, -1],
  [25, 'old', 2.7, 'ceiling', 5, -1],
  [26, 'court', 2.8, 'breath', 4, 1],
  [27, 'old', 3, 'rush', 6, 1],
]
export function bearing(p, q) {
  const angle = Math.atan2(q.x - p.x, p.z - q.z) - p.yaw
  return {
    pan: Math.sin(angle),
    front: Math.cos(angle),
    distance: Math.hypot(q.x - p.x, q.z - p.z),
  }
}
function spot(p, nav, length, side) {
  const sn = Math.sin(p.yaw),
    cs = Math.cos(p.yaw)
  for (let distance = length; distance >= 1.8; distance -= 0.45) {
    for (const k of [side, -side, 0]) {
      const offset = k * Math.min(1.06, distance * 0.2)
      const q = {
        x: p.x + sn * distance + cs * offset,
        z: p.z - cs * distance + sn * offset,
      }
      if (nav.clear(q.x, q.z, 0.36) && nav.line(p, q)) return q
    }
  }
}
export class Haunt {
  constructor() {
    this.reset()
  }
  reset() {
    this.played = new Set()
    this.enter()
  }
  enter() {
    this.event = null
    this.travelled = 0
    this.age = 0
    this.last = null
    this.still = 0
    this.trail = 0
    this.echo = 0
  }
  update(state, p, nav, dt, sound, soft = false) {
    const fx = this.encounter(state, p, nav, dt, sound, soft)
    if (state.zone !== 'inn' || state.i >= 6) return fx
    if (state.i !== 5) return { ...fx, tracks: 0 }
    const first = { x: 9, z: -0.44 }
    if (
      this.trail > 0 ||
      (bearing(p, first).distance < 5.3 && nav.line(p, first))
    ) {
      const prev = Math.floor(this.trail)
      this.trail = Math.min(7, this.trail + dt * 2.75)
      if (Math.floor(this.trail) > prev) {
        const at = { x: 9 + prev * 0.55, z: -0.44 + prev * 0.107 }
        sound.horror('wet', bearing(p, at).pan, soft ? 0.29 : 0.62)
      }
    }
    return { ...fx, tracks: Math.floor(this.trail) }
  }
  encounter(state, p, nav, dt, sound, soft = false) {
    this.age += dt
    if (this.last) {
      const step = Math.min(
        0.38,
        Math.hypot(p.x - this.last.x, p.z - this.last.z),
      )
      this.travelled += step
      this.still = step < 0.002 ? this.still + dt : 0
    }
    this.last = { x: p.x, z: p.z }
    // After movement stops, one set of footsteps keeps going in the dark.
    // The final listening tasks require silence, including after room changes.
    if (
      !this.event &&
      state.i >= 11 &&
      state.i < 28 &&
      this.travelled > 1 &&
      this.still > 2.5 &&
      this.age > this.echo
    ) {
      this.echo = this.age + 19
      this.echoSide = this.echoSide === 1 ? -1 : 1
      sound.horror('extra', this.echoSide * 0.77, soft ? 0.35 : 0.83)
    }
    if (!this.event) {
      if (
        this.played.has(state.i) ||
        this.age < 0.58 ||
        Math.abs(p.pitch) > 0.62
      )
        return null
      const cue = beats.find(
        ([i, zone]) => state.i === i && state.zone === zone,
      )
      if (!cue || this.travelled < cue[2]) return null
      const [, , , style, length, side] = cue
      const at = spot(p, nav, length, side)
      if (!at) return null
      this.played.add(state.i)
      this.event = { at, style, side, t: 0, beat: 0, seen: 0 }
    }
    const e = this.event,
      { style, at, side } = e
    const t = (e.t += dt)
    const { pan, distance, front } = bearing(p, at)
    const clear = distance > 0.65 && nav.line(p, at)
    if (clear && front > 0.88 && t > 0.43) e.seen += dt
    const ceiling = style === 'ceiling',
      rush = style === 'rush' || ceiling
    const strike = style === 'breath' ? 1.38 : ceiling ? 1.54 : 1.23
    const end =
      style === 'watch' ? 3.3 : style === 'pass' ? 1.74 : strike + 0.66
    if (t >= end) {
      this.event = null
      return null
    }
    const volume = soft ? 0.47 : 1
    if (e.beat === 0) {
      sound.horror('scratch', side * 0.83, volume)
      e.beat++
    }
    if (t >= 0.42 && e.beat === 1) {
      sound.horror(ceiling ? 'knuckle' : 'wet', pan, volume)
      e.beat++
    }
    if (t >= strike && e.beat === 2) {
      sound.horror(
        rush && clear && front > 0.56 ? 'sting' : 'inhale',
        style === 'breath' ? -side * 0.95 : pan,
        volume,
      )
      e.beat++
    }
    const vanish = style === 'watch' && e.seen > 0.62
    if (vanish && e.hide === undefined) {
      e.hide = t
      sound.horror('wet', -side * 0.9, volume)
    }
    if (vanish && t > e.hide + 0.39) {
      this.event = null
      return null
    }
    const surge = tween(strike - 0.08, strike + 0.21, t)
    const before = tween(0.04, 0.34, t) * (1 - tween(0.34, 0.68, t))
    const after =
      tween(end - 0.46, end - 0.25, t) * (1 - tween(end - 0.25, end, t))
    const shade =
      (soft ? 0.28 : 1) *
      Math.max(
        0.71 * before,
        0.92 * after,
        vanish ? 0.68 * (1 - tween(e.hide, e.hide + 0.35, t)) : 0,
      )
    let figure = null
    if (
      clear &&
      t > 0.34 &&
      t < end - 0.25 &&
      !vanish &&
      style !== 'breath' &&
      (!soft || distance > 1.85)
    ) {
      const q = { ...at, style, age: t, surge: 0 }
      if (rush) {
        const stop = soft ? 1.85 : ceiling ? 0.95 : 0.83
        const pull = Math.max(0, 1 - stop / distance) * surge
        q.x += (p.x - q.x) * pull
        q.z += (p.z - q.z) * pull
        q.surge = surge
      } else if (style === 'pass') {
        const drift = side * 2.3 * tween(0.34, 1.51, t)
        q.x -= Math.cos(p.yaw) * drift
        q.z -= Math.sin(p.yaw) * drift
      }
      if (nav.clear(q.x, q.z) && nav.line(at, q) && nav.line(p, q)) figure = q
    }
    const kick =
      !soft && rush && clear && front > 0.55 ? Math.sin(surge * Math.PI) : 0
    return { figure, shade, kick }
  }
}
