import { travel, lunge, shudder } from './motion.js'
import * as T from 'three'
import { Lens, box, group, weld, pi, dispose } from './lens.js'
import { actor } from './cast.js'
import { setFor, weather } from './sets.js'
import { insert } from './inserts.js'
import { phone, rabbit, cassette, shadows, dial } from './objects.js'
import { shotAt, tween } from './shots.js'
const { sin, cos } = Math
const closeups = {
  phone: [0.78, 0.226],
  ring: [0.78, 1.03],
  camera: [0.85, 0.233],
  record: [0.87, 0.256],
  photo: [0.78, 0.304],
  rabbit: [0.977, 0.55],
  bottle: [0.812, 0.343],
  clock: [1.45, 0.78],
  shoe: [0.064, 0.352],
  car: [0.071, 0.244],
  relics: [0.818, 0.53],
  stool: [0.34, 0.79],
  thread: [0.152, 0.482],
  grave: [0.424, 1.25],
}
function doors(root) {
  const pair = []
  for (let s of [-1, 1]) {
    const hinge = group(root, s * 0.76, 0, 0.4)
    const panel = group(hinge, -s * 0.38, 1.13, 0)
    box(panel, 0x563524, 0, 0, 0, 0.76, 2.26, 0.07, 0, 3)
    box(panel, 0x392316, 0, 0, 0.04, 0.63, 2.14, 0.047, 0, 3)
    for (let k = -4; k <= 4; k++)
      box(panel, 0x694734, k * 0.065, 0, 0.067, 0.062, 2.083, 0.014, 0, 3)
    for (let y of [-0.876, 0.15, 0.88])
      box(panel, 0x492e20, 0, y, 0.1, 0.713, 0.094, 0.056, 0, 3)
    box(panel, 0x8e6a42, -s * 0.301, -0.057, 0.086, 0.066, 0.231, 0.05, 0.004)
    dial(panel, 0xd3a976, -s * 0.301, -0.051, 0.136, 0.036, 0.04)
    weld(panel)
    pair.push(hinge)
  }
  return (gap) => {
    pair.forEach((p, i) => {
      p.rotation.y = (i === 0 ? -1 : 1) * gap
    })
  }
}
function build(shot) {
  const [start, set, action, ...cast] = shot,
    scene = new T.Scene()
  const stage = setFor(scene, set, action),
    show = insert(scene, action, start)
  const moveAir = weather(
    scene,
    set === 'road' || (set === 'feast' && start < 482),
  )
  const actors = cast.map((name, i) => {
    const a = actor(scene, name, i)
    const shadow = shadows(scene, 0, 0.009, 0, 0.94, 0.62)
    if (action === 'call' && i === 0) {
      const mobile = phone(a.limbs[1].hand)
      mobile.g.rotation.z = pi / 2
      mobile.g.rotation.y = pi / 2
      mobile.g.position.set(-0.028, -0.065, 0.012)
    }
    if (action === 'pass') rabbit(a.limbs[0].hand).position.set(0, -0.36, 0.032)
    return { ...a, shadow }
  })
  const door = ['hide', 'dark', 'collapse', 'crack', 'listen'].includes(action)
    ? doors(scene)
    : null
  const tape = action === 'wide' && set === 'feast' ? cassette(scene) : null
  const wiper =
    set === 'road' && ['travel', 'pass'].includes(action)
      ? group(scene, 0.58, 0.742, 1.69)
      : null
  if (wiper) {
    box(wiper, 0x1e1d1a, 0, 0.49, 0, 0.016, 0.98, 0.013)
    box(wiper, 0x151514, 0, 0.76, 0, 0.049, 0.825, 0.026)
    weld(wiper)
  }
  const plank =
    action === 'crash' || action === 'collapse'
      ? group(scene, -0.9, 2.08, -0.08)
      : null
  if (plank) box(plank, 0x604334, 1.42, 0, 0, 2.87, 0.17, 0.162, 0, 3)
  return {
    action,
    set,
    start,
    stage,
    show,
    moveAir,
    scene,
    actors,
    door,
    tape,
    wiper,
    plank,
  }
}
export class Director {
  constructor(gl) {
    this.lens = new Lens(gl)
  }
  clear() {
    if (this.take) dispose(this.take.scene)
    this.take = null
    this.shot = null
  }
  stop() {
    this.clear()
    this.lens.release()
  }
  draw({ n, t, u, speaker = '', intro = false }) {
    const shot = shotAt(intro ? t : n, intro)
    if (shot !== this.shot) {
      this.clear()
      this.shot = shot
      this.take = build(shot)
      this.origin = intro ? shot[0] : t
    }
    const {
      scene,
      action,
      set,
      start,
      actors,
      stage,
      show,
      moveAir,
      door,
      tape,
      wiper,
      plank,
    } = this.take
    const sec = t - this.origin
    const local = intro ? sec / 3.8 : action === 'rush' && n > start ? 1 : u
    const drift = sin(sec * 0.48),
      push = tween(0, 5, sec)
    const light =
      (n >= 46 && n <= 120) ||
      (n >= 155 && n <= 169) ||
      n >= 482 ||
      (n >= 400 && n < 410)
    const shock = action === 'rush' || action === 'hanging'
    const flash =
      (n === 389 ? 1 - tween(0.48, 0.68, u) : 0) * tween(0.39, 0.48, u)
    const q = {
      from: [0.6 - 0.58 * push, 1.36 + 0.12 * drift, 3.49 - 0.52 * push],
      to: [0, 1.22, 0],
      span: 2.61,
      key: [-0.87, 2.04, 0.67],
      power: 1.14 + 0.07 * sin(t * 3.5),
      sun: light ? 0.94 : 0.12,
      storm: flash * 22,
      haze: light ? 0x717e7b : 0x183138,
      time: t,
      roll: 0.008 * sin(sec * 0.75),
      fade: 1,
    }
    if (intro || n < 46) q.haze = 0x2c3031
    stage.animate(sec)
    show(sec, local, n)
    moveAir(t)
    tape?.animate(sec, n, u)
    if (action === 'wide' && set === 'feast') {
      const k = tween(0, intro ? 3.3 : 6, sec)
      q.from = [-0.68 + 0.97 * k, 1.055 + 0.32 * k, 1.3 + 0.81 * k]
      q.to = [0.268 - 0.22 * k, 1.03 + 0.29 * k, -0.28]
      q.span = 0.64 + 1.42 * k
      q.aperture = 0.018 - 0.011 * k
      q.roll = -0.066 + 0.082 * k
      q.power = 1.18
      if (intro) {
        q.power *= 1 - 0.84 * tween(2.55, 3.02, sec)
        q.fade = 1 - tween(2.81, 3, sec)
      }
    }
    if (action === 'wide' && set === 'coach') q.to = [0, 1.13, -1.44]
    if (action === 'black') q.fade = 0
    if (closeups[action]) {
      const [y, size] = closeups[action],
        high = [
          'phone',
          'photo',
          'ring',
          'record',
          'shoe',
          'relics',
          'bottle',
        ].includes(action)
      const arc = sin(sec * 0.49 - 0.73),
        k = intro ? tween(0, 3.7, sec) : push
      q.from = [
        size * arc * 0.82,
        y + size * (high ? 1.21 : 0.318),
        size * (high ? 0.947 : 1.43),
      ]
      q.to = [0, y, 0]
      q.span = size * (1.05 - 0.17 * k)
      q.roll = -0.043 + 0.077 * drift
      q.key = [-0.34 + drift * 0.35, y + 0.7, 0.34]
      q.power = 1.18
      if (action === 'record') {
        q.from = [-0.156 + 0.288 * k, 1.258 - 0.13 * k, 0.182 + 0.254 * k]
        q.to = [-0.048 + 0.063 * k, 0.884, 0.017]
        q.span = intro ? 0.134 + 0.218 * k : 0.316 - 0.044 * drift
        q.roll = intro ? -0.19 + 0.213 * k : -0.077 + 0.064 * drift
        q.key = [-0.38 + 0.69 * k, 1.45, 0.31]
        q.power = 0.73 + 0.074 * sin(sec * 5)
        if (intro) q.fade = 0.44 + 0.56 * tween(0, 0.44, sec)
        if (n === 524 || n === 525 || n === 526)
          q.fade = 1 - 0.9 * tween(0, 7, sec)
      }
      if (action === 'camera') q.from[1] = 1.002
      if (action === 'phone' || action === 'photo') q.from[1] = 1.26
      if (action === 'clock') q.roll = 0.123 - 0.17 * k
    }
    if (wiper) {
      q.from = [0.14 * sin(t * 0.83), 1.35, 3.24]
      q.to = [0, 1.18, -0.5]
      q.span = 2.13
      q.roll = 0.03 * cos(sec * 3)
      wiper.rotation.z = -0.36 + 2.31 * (0.5 + 0.5 * sin(t * 3.6))
      wiper.position.z = 1.91
    }
    if (actors.length) {
      const count = actors.length
      const seated = ['ride', 'meal', 'comfort', 'shrink'].includes(action)
      const narrow =
        this.lens.gl.domElement.width < this.lens.gl.domElement.height
      const focusIndex = actors.findIndex(
        (a) =>
          a.name === speaker || (a.name === '媽媽' && speaker === '廖孟涵'),
      )
      const focus = actors[focusIndex]
      const who = focusIndex < 0 ? 0 : focusIndex === 0 ? -1 : 1
      const framing = seated ? 1.064 : 1.414
      const stageZ = seated ? -0.694 : -0.2
      q.to = [who * 0.117, framing - 0.073, stageZ]
      q.span =
        (count === 3 ? 1.37 : count === 1 ? 0.816 : 0.994) - 0.073 * drift
      q.from = [
        -0.355 * who + 0.195 * drift,
        framing + 0.088 + 0.047 * drift,
        stageZ + 1.54 - 0.1 * push,
      ]
      q.key = [-0.89, framing + 0.53, stageZ + 0.72]
      q.power = 0.864
      if (count > 1 && narrow) {
        q.to[0] *= 0.32
        q.span *= 1.29
      }
      if (
        count === 2 &&
        who &&
        ['talk', 'meal', 'ride'].includes(action) &&
        n % 3 !== 1
      ) {
        const eyeHeight =
          focus.height * (seated ? 1.114 : 1.495) +
          (focus.height < 0.8 && seated ? 0.266 : 0)
        q.from = [-0.36 * who, 0.03 + eyeHeight, stageZ + 1.08 - 0.1 * push]
        q.to = [0.29 * who, eyeHeight - 0.043, stageZ + 0.056]
        q.span = 0.52 + drift * 0.022
        q.aperture = 0.019
      }
      for (const [i, a] of actors.entries()) {
        const side = count === 1 ? 0 : i === 0 ? 1 : i === 1 ? -1 : 0
        const x =
          -side * (action === 'comfort' ? 0.229 : count === 3 ? 0.435 : 0.324)
        a.base.position.set(
          x,
          (seated && a.height < 0.8 ? 0.299 : 0) + (i === 2 ? -0.04 : 0),
          stageZ - (i === 2 ? 0.48 : 0),
        )
        a.base.rotation.set(0, side * 0.571, 0)
        a.pose(sec, local, n, action, a === focus, side)
        const b = a.base
        if (count === 1 && a.height < 0.8) q.to[1] = a.height * 1.44
        if ([468, 477].includes(start)) {
          q.span = 1.16
          q.from = [0.146, 1.1, 0.92]
          q.to = [0.043, 0.876, stageZ]
        }
        if (action === 'talk' && count > 1 && q.span > 0.8 && i === 0) {
          q.to[1] += 0.1
          q.from[1] += 0.045
        }
        if (action === 'comfort' && set === 'store') {
          if (i === 0) b.position.y = 0.43 * (1 - a.height)
          q.from = [0.15, 1.12, 0.62]
          q.to = [0, 0.956, -0.555]
          q.span = 0.74
        }
        if (action === 'embrace') {
          const inwards = tween(0.08, 2.36, sec)
          const offset = [0, -1, 1, 0][i]
          b.position.set(
            offset * (0.362 - 0.115 * inwards),
            i === 0 ? -0.365 : -0.19,
            i === 0
              ? -0.66
              : i === 3
                ? -0.15 - 0.1 * inwards
                : -0.24 - 0.162 * inwards,
          )
          b.rotation.y = i === 0 ? 0 : pi + offset * 0.8
          if (i === 0) for (const l of a.limbs) l.thigh.rotation.z = l.s * 0.06
          q.from = [0.38 - 0.14 * push, 1.07, 1.07 - 0.125 * push]
          q.to = [0, 0.572, -0.38]
          q.span = 1.1 - 0.26 * inwards
          q.key = [-0.52, 1.14, 0.06]
          q.power = 0.77
        }
        if (action === 'ride') {
          q.from[1] += 0.016 * cos(sec * 5)
          b.rotation.z = 0.016 * sin(sec * 3)
        }
        if (action === 'call') {
          b.position.set(
            i ? 0.13 : -0.118,
            0,
            i ? -1.21 + 0.72 * tween(0, 8, sec) : -0.09,
          )
          b.rotation.y = i ? -0.214 : 0.29
          q.to = [-0.052, 1.465, -0.144]
          q.from = [0.449, 1.521, 1.04 - 0.26 * push]
          q.span = 0.631
          if (i) {
            b.visible = n >= 193
            q.roll = -0.054 * push
          }
        }
        if (action === 'wave') {
          b.position.z = -0.22 - 0.42 * tween(1, 5, sec)
          b.visible = n < 98
          q.to = [0, 1.056, 0]
          q.span = 1.53 - 0.28 * push
        }
        if (action === 'count') {
          b.rotation.y = -1.14 + 0.84 * tween(0.02, 0.49, u)
          q.span = 0.809
          q.to[1] = 1.4
        }
        if (action === 'pass') {
          b.position.x = 1.27 - (0.82 * travel('pass', sec).distance) / 2.05
          b.position.z = -2.4 + (1.88 * travel('pass', sec).distance) / 2.05
          q.from[0] = 0.25
          q.to[0] = b.position.x * 0.91
          q.to[1] = 1
          q.to[2] = b.position.z
          q.span = 2.97 - 0.68 * push
          q.key = [1.43, 1.7, b.position.z + 0.51]
          b.rotation.y =
            n < 87 ? -1.25 : -1.25 + 1.14 * (n > 87 ? 1 : tween(0.03, 0.8, u))
        }
        if (
          ['run', 'arrive', 'follow', 'depart', 'children'].includes(action)
        ) {
          let retreat =
            action === 'follow' || action === 'depart' || start === 480
          const dist = travel(action, sec).distance
          const settle = action === 'arrive' ? tween(3.28, 4.73, sec) : 0
          b.rotation.y = (retreat ? pi : 0) + side * 0.17
          b.position.z += retreat ? -dist : dist
          q.to = [0, a.height * 1.17, retreat ? -dist : -0.15 + dist]
          q.from = [
            0.21 * drift,
            1.15 + 0.04 * cos(t * 7),
            q.to[2] + (action === 'children' ? 2.33 : 1.93),
          ]
          q.from[1] += (1.4 - q.from[1]) * settle
          q.key[2] = q.to[2] + 1
          q.span = 1.52 + drift * 0.15
          q.span += (1.11 - q.span) * settle
          q.to[1] += (1.359 - q.to[1]) * settle
          if (action === 'depart') {
            if (start === 504) {
              const retreat = n === 506 && i === 1 ? tween(0.02, 0.92, u) : 0
              b.position.z = -0.19 - retreat * 1.85
              b.rotation.y = side * 0.865 + retreat * 3.9
              a.pose(
                sec,
                local,
                n,
                retreat > 0 ? 'depart' : 'talk',
                a === focus,
                side,
              )
              q.from = [0.2 * drift, 1.44, 1.41]
              q.to = [0, 1.355, -0.24]
              q.span = 1.24
            }
            b.visible =
              n !== 486 && !(start === 504 && n === 506 && u > 0.96 && i === 1)
            q.fade = n === 486 ? 0.71 + 0.29 * tween(0, 0.63, u) : 1
          }
        }
        if (action === 'fall') {
          const f = n === 227 || n === 200 ? tween(0.037, 0.76, u) : 0
          b.position.y = -3.16 * f
          b.rotation.x = -1.65 * f
          b.rotation.y = pi
          q.from = [0.37, 1.69, 2.21]
          q.to = [0, 1.19 - 0.5 * f, 0]
          q.span = 2.24
          q.roll = 0.52 * f
        }
        if (action === 'under') {
          b.visible = false
          a.shadow.visible = false
          q.from = [-0.157 + 0.14 * push, 0.144, 0.829]
          q.to = [0, 0.098, 0.21]
          q.span = 0.329
          q.key = [-0.34, 0.23, 0.51]
          q.power = 0.88
        }
        if (action === 'shrink') {
          b.position.y += i ? 0.23 : 0
          q.from = [0.11, 0.83 - 0.25 * tween(0, 3, sec), 0.97]
          q.to[1] = 1.05 - 0.24 * push
        }
        if (action === 'crash') {
          const k = tween(0, 2.7, sec)
          b.position.set(0.16 - 0.33 * k, 0, 1.29 - 0.23 * k)
          b.rotation.z = 0.24 * k
          q.roll = 0.198 * k
          q.to = [0, 1.26 - 0.66 * k, 1]
          q.from = [0.18, 1.39, 3.1]
          q.span = 1.59
        }
        if (door) {
          const crack = action === 'crack',
            hide = action === 'hide'
          let gap = 0.318 + 0.012 * sin(t * 5)
          if (hide) {
            gap =
              n === 36 || n === 268 || n === 445
                ? 0.326 + 1.16 * tween(0.01, 0.39, u)
                : n >= 390 && n <= 392
                  ? 1.6 - 1.42 * tween(0.2, 1, u)
                  : 0.39
          } else if (crack)
            gap =
              0.228 +
              0.178 * tween(0.17, 3.1, sec) +
              (intro ? 0.058 * shudder(sec) : 0)
          else if (action === 'dark') gap = 0.193
          else if (action === 'listen') gap = 1.33
          else gap = 1.46 - 1.23 * tween(1.04, 3.15, sec)
          door(gap)
          b.position.set(
            crack ? 0.049 - 0.056 * tween(1, 3.54, sec) : 0.026,
            0,
            -0.89 + 0.81 * tween(0.1, 3.85, sec),
          )
          q.from = [
            0.041 * cos(sec * 1.15),
            crack ? 1.525 : 1.283,
            2.02 - 0.58 * tween(0.0, 3.8, sec),
          ]
          q.to = [0, crack ? 1.5 : 1.426, b.position.z + 0.15]
          q.key = [-0.59, 1.57, 0.38]
          q.span = crack
            ? 1.05 - 0.824 * tween(0.1, 3.9, sec)
            : 1.18 - 0.41 * push
          q.aperture = 0.007
          q.roll = crack ? -0.086 : 0.019
          q.power = action === 'dark' ? 0.075 : crack ? 0.57 : 0.89
          if (crack) {
            q.power *= 0.49 + 0.53 * tween(1, 2.4, sec)
            if (intro) {
              q.roll += 0.021 * shudder(sec)
              q.power += 0.39 * tween(2.74, 2.85, sec)
              q.span -=
                0.057 * tween(2.74, 2.89, sec) * (1 - tween(2.9, 3.4, sec))
              q.fade = tween(0, 0.22, sec) * (1 - tween(3.65, 3.8, sec))
            }
          }
        }
        if (action === 'feet') {
          b.position.z = -1.1 + travel('feet', sec).distance
          q.to = [0, 0.125, b.position.z]
          q.from = [0.089, 0.096, 0.95]
          q.span = 0.486
        }
        if (shock) {
          const hang = action === 'hanging'
          const k = hang
            ? n === 144
              ? 0
              : n === 145
                ? lunge(u)
                : 1
            : lunge(local)
          b.rotation.z = hang ? pi + 0.1 * sin(t * 4) : -0.04
          b.position.set(
            0.018 * sin(t * 6),
            hang ? 3.3 - 0.37 * k : 0,
            -0.88 + 0.29 * k,
          )
          const y = hang ? 1.81 - 0.35 * k : 1.492
          q.from = [-0.06 + 0.06 * k, y + 0.14, 1.36 - 0.94 * k]
          q.to = [0, y, b.position.z + 0.34]
          q.span = (hang ? 1.55 : 1.33) * (1 - k) + 0.287 * k
          q.key = [0.25, 1.21, 0.36]
          q.power = 0.29 + 0.47 * k
          q.roll = sin(t * 4) * 0.036 + 0.091 * k
          if (n === 315) {
            const near = tween(0.45, 0.86, u)
            a.head.updateWorldMatrix(true, true)
            const eye = a.head.localToWorld(new T.Vector3(0.033, 0.03, 0.095))
            q.to = q.to.map((v, j) => v + (eye.getComponent(j) - v) * near)
            q.span *= 1 - 0.8 * near
          }
          if (n === 146) q.fade = 0.014
        }
        // Hold focus at the eyes during close dialogue and subtle head turns.
        if (
          a === focus &&
          ['talk', 'meal', 'ride', 'call'].includes(action) &&
          q.span < 0.88
        ) {
          const eye = a.head.localToWorld(new T.Vector3(0, 0.03, 0.095))
          q.at = eye.toArray()
        }
        a.shadow.position.x = b.position.x
        a.shadow.position.z = b.position.z
      }
    }
    if (plank) {
      let f = tween(0.45, 1.75, sec)
      plank.position.y = 2.08 - 0.72 * f
      plank.rotation.z = -1.076 * f
      q.roll += sin(t * 26) * 0.039 * (1 - f) + 0.083 * f
    }
    if (['rush', 'hanging', 'crack', 'dark', 'feet'].includes(action)) {
      q.haze = 0x070f12
      q.sun = -0.11
    }
    if (n === 39 || n === 197) q.fade = 1 - 0.97 * tween(0.48, 0.66, u)
    this.lens.render(scene, q)
  }
}
