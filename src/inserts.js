import { group, box, ball, tube, wire, weld, pi } from './lens.js'
import { tween } from './shots.js'
import {
  dial,
  phone,
  rabbit,
  shadows,
  printHalves,
  cassette,
} from './objects.js'
const iron = 0x807871,
  ivory = 0xf7deb1,
  red = 0xce3020,
  black = 0x18181a
const { sin, cos } = Math
// Build props once per shot. The returned function poses them at the local playhead.
export function insert(root, action, start) {
  const g = group(root)
  const tick = []
  if (action === 'under') {
    const shoe = group(g, 0.155, 0.092, 0.317)
    box(shoe, 0x644739, 0, 0, 0, 0.14, 0.164, 0.273, 0.041)
    box(shoe, 0xaaa68d, 0, -0.061, 0, 0.147, 0.045, 0.281, 0.019)
    for (let j = 0; j < 5; j++)
      box(shoe, ivory, 0, 0.082, 0.02 * j - 0.05, 0.08, 0.005, 0.008)
    weld(shoe)
    const lace = group(g, 0.107, 0.157, 0.32)
    wire(
      lace,
      ivory,
      [
        [0, 0, 0],
        [-0.042, -0.05, 0],
        [-0.078, -0.078, -0.024],
        [-0.098, -0.078, -0.06],
      ],
      0.005,
    )
    const wrist = group(g, 0.003, 0.055, -0.12)
    ball(wrist, 0xc29c7a, 0, 0, -0.227, 0.041, 0.041, 0.229)
    ball(wrist, 0xe5c1a6, 0, 0, 0.012, 0.041, 0.02, 0.047)
    const fingers = []
    for (let i = 0; i < 5; i++) {
      let joint = group(wrist, (i - 2) * 0.016, 0, 0.035)
      ball(joint, 0xcda884, 0, 0, 0.023, 0.009, 0.008, 0.027)
      ball(joint, 0xeecfc1, 0, 0.005, 0.04, 0.006, 0.004, 0.008)
      weld(joint)
      fingers.push(joint)
    }
    weld(wrist)
    tick.push((t, u, n) => {
      const k = n === 130 ? 0 : tween(0.04, 0.75, u)
      wrist.position.z = -0.15 + 0.354 * k
      wrist.position.y = 0.054 + 0.02 * k
      for (let [i, j] of fingers.entries())
        j.rotation.x = 0.49 * tween(0.69, 0.93, u) + 0.113 * sin(t * 6 + i)
      lace.rotation.z = 0.11 * sin(t * 2) - 0.43 * tween(0.74, 0.97, u)
    })
  }
  if (action === 'record') {
    const tape = cassette(g)
    shadows(g, 0, 0.768, 0.015, 0.49, 0.36)
    return (t, u, n) => {
      tape.animate(t, n, u)
      tape.g.position.y =
        0.807 + (n === 14 || n === 440 ? 0.23 * (1 - tween(0, 0.74, u)) : 0)
      if (n === 440) tape.g.position.z = -0.35 * (1 - tween(0, 0.74, u))
    }
  }
  if (action === 'phone' || action === 'ring') {
    for (let i = 0; i < (action === 'phone' ? 1 : 13); i++) {
      const { g: m, panel } = phone(g)
      let x = i ? sin((i * pi) / 6) * 0.331 : 0
      m.position.set(x, 0.781, i ? cos((i * pi) / 6) * 0.327 : 0)
      m.rotation.order = 'YXZ'
      m.rotation.x = -pi / 2
      m.rotation.y = 0.27 + 1.92 * i
      tick.push((t) => {
        let ring = sin(4.6 * t - i) > 0.08
        panel.visible = ring || !i
        m.position.x = x + (ring ? 0.0022 * sin(t * 94) : 0)
      })
    }
  }
  if (action === 'rabbit') {
    const doll = rabbit(g)
    doll.position.set(0, 0.771, 0)
    shadows(g, 0, 0.772, 0, 0.38, 0.29)
    tick.push((t) => {
      doll.rotation.z = 0.16 + 0.075 * sin(2 * t)
      doll.rotation.y = 0.15 * tween(1, 3, t)
    })
  }
  if (action === 'photo') {
    const photos = printHalves(g, start)
    for (let i = 0; i < 7; i++)
      box(
        g,
        i % 2 ? 0xb69c75 : 0x493324,
        0,
        0.771 + 0.001 * i,
        0,
        0.267,
        0.001,
        0.289,
      ).rotation.y = sin(i * 34) * 0.137
    tick.push((t, u, n) =>
      photos.forEach((p, i) => {
        let v =
          n === 395 ? tween(0.1, 0.8, u) : n > 395 ? 1 : 1 - tween(0, 1.9, t)
        p.position.x = (i - 0.5) * (0.005 + 0.13 * v)
        p.rotation.y = (i - 0.5) * (0.08 + 0.57 * v)
        p.rotation.z = v * 0.17 * (1 - i * 2)
      }),
    )
  }
  if (action === 'camera') {
    box(g, black, 0, 0.84, 0, 0.195, 0.133, 0.104, 0.018)
    for (let z = 0; z < 5; z++)
      dial(
        g,
        z % 2 ? iron : black,
        0.031,
        0.845,
        0.065 + z * 0.011,
        0.055 - z * 0.0024,
        0.013,
      )
    dial(g, 0x29434a, 0.031, 0.845, 0.122, 0.039, 0.013)
    dial(g, 0x11141a, 0.031, 0.845, 0.132, 0.024, 0.013)
    const rec = group(g, -0.063, 0.873, 0.055)
    dial(rec, 0xff2618, 0, 0, 0, 0.007, 0.003, 1)
    tick.push((t) => (rec.visible = t % 0.84 < 0.55))
  }
  if (action === 'bottle') {
    const b = group(g, 0, 0.816, 0)
    tube(b, 0x8dafaf, 0, 0, 0, 0.042, 0.19, 0.044)
    tube(b, 0x626e61, 0, 0.106, 0, 0.035, 0.023)
    for (let i = 0; i < 5; i++)
      ball(b, 0x47605b, 0.042, (i - 2) * 0.019, 0, 0.003, 0.008, 0.007)
    weld(b)
    tick.push((t) => {
      let f = tween(0, 1.85, t)
      b.rotation.set(0, 0.32, pi / 2)
      b.rotateY(-4.1 * f)
      b.position.z = -0.138 + f * 0.19
    })
  }
  if (action === 'stool' || action === 'thread') {
    const stool = group(g)
    tube(stool, red, 0, 0.403, 0, 0.174, 0.075, 0.182)
    for (let i = 0; i < 4; i++) {
      let a = (i * pi) / 2 + 0.73
      box(
        stool,
        red,
        0.122 * sin(a),
        0.19,
        0.122 * cos(a),
        0.047,
        0.39,
        0.05,
        0.009,
      )
    }
    box(stool, ivory, 0, 0.442, 0.019, 0.043, 0.003, 0.289).rotation.y = 0.71
    weld(stool)
    const rope = group(g)
    if (action === 'thread')
      wire(
        rope,
        0xff331a,
        [
          [-1.31, 0.04, 0.19],
          [-0.38, 0.077, 0.156],
          [0.038, 0.097, 0.13],
          [0.114, 0.071, 0.046],
          [0.14, 0.057, 0.088],
          [0.061, 0.072, 0.123],
          [0.68, 0.037, 0.287],
        ],
        0.009,
        1,
      )
    tick.push((t, u, n) => {
      stool.position.x = 0.32 * (1 - tween(0, 2, t))
      rope.scale.x = 1 + 0.088 * sin(t * 6)
      stool.rotation.z = n === 423 ? -tween(0.2, 0.68, u) : -0.012 * sin(6 * t)
    })
  }
  if (action === 'shoe' || action === 'relics' || action === 'car') {
    const y = action === 'relics' ? 0.777 : 0.008
    for (let s of [-1, 1]) {
      let x = action === 'shoe' ? s * 0.072 : 0.196
      if (action === 'car') break
      ball(g, red, x, y + 0.02, 0, 0.046, 0.016, 0.091)
      ball(g, red, x, y + 0.04, 0.037, 0.048, 0.034, 0.058)
      box(g, red, x, y + 0.052, -0.01, 0.094, 0.011, 0.025, 0.004)
      box(g, iron, x + 0.048, y + 0.052, -0.01, 0.015, 0.015, 0.026)
      if (action === 'relics') break
    }
    if (action === 'relics') {
      for (let i = 0; i < 2; i++)
        wire(
          g,
          0xa44c52,
          Array.from({ length: 13 }, (_, k) => [
            -0.18 + 0.042 * cos((k * pi) / 6),
            y + i * 0.015,
            0.038 * sin((k * pi) / 6),
          ]),
          0.004,
        )
    }
    if (action !== 'shoe') {
      const car = group(g, 0, y, 0),
        wheels = []
      box(car, red, 0, 0.034, 0, 0.161, 0.048, 0.072, 0.012)
      box(car, 0xad3420, -0.007, 0.066, 0, 0.087, 0.043, 0.068, 0.011)
      box(car, 0x334348, -0.007, 0.069, 0, 0.071, 0.028, 0.071)
      for (let s of [-1, 1])
        for (let f of [-1, 1]) {
          let w = group(car, s * 0.05, 0.022, f * 0.04)
          dial(w, black, 0, 0, 0, 0.022, 0.015)
          box(w, iron, 0, 0, f * 0.007, 0.025, 0.005, 0.004)
          weld(w)
          wheels.push(w)
        }
      weld(car)
      tick.push((t) => {
        const f = tween(0.14, 2.12, t)
        car.position.x = action === 'car' ? -0.35 + f * 0.39 : 0
        wheels.forEach((w) => (w.rotation.z = -f * 17.7))
      })
    }
  }
  if (action === 'clock') {
    dial(g, 0x744429, 0, 1.45, 0, 0.285, 0.071)
    dial(g, ivory, 0, 1.45, 0.049, 0.263, 0.042)
    for (let i = 0; i < 60; i++) {
      let a = (i * pi) / 30
      box(
        g,
        black,
        0.23 * sin(a),
        1.45 + 0.23 * cos(a),
        0.073,
        0.008,
        i % 5 ? 0.013 : 0.04,
        0.004,
      ).rotation.z = -a
    }
    for (let i = 0; i < 2; i++) {
      const arm = group(g, 0, 1.45, 0.082 + i * 0.007)
      box(
        arm,
        i ? red : black,
        0,
        0.055 + i * 0.036,
        0,
        0.015,
        0.16 + 0.052 * i,
        0.005,
      )
      tick.push((t) => {
        arm.rotation.z =
          -(i ? 42 / 60 : 7.7 / 12) * pi * 2 -
          (i ? pi * 4 : pi / 3) * (1 - tween(0.15, 2.86, t))
      })
    }
  }
  if (action === 'grave') {
    box(g, 0x777572, 0, 0.385, -0.145, 0.55, 0.78, 0.143, 0.034, 2)
    box(g, 0x464645, 0, 0.419, -0.062, 0.271, 0.591, 0.025)
    box(g, 0x797773, 0, 0.063, -0.07, 0.813, 0.12, 0.52, 0, 2)
    for (let i = -2; i <= 2; i++) {
      const stem = group(g, i * 0.047, 0.137, 0.089)
      tube(stem, 0x47552c, 0, 0.12, 0, 0.005, 0.24)
      for (let j = 0; j < 6; j++)
        ball(
          stem,
          ivory,
          0.026 * sin((j * pi) / 3),
          0.26 + 0.026 * cos((j * pi) / 3),
          0,
          0.023,
          0.022,
          0.023,
        )
      weld(stem)
      tick.push((t) => (stem.rotation.z = i * 0.24 + 0.093 * sin(t * 2 + i)))
    }
  }
  weld(g)
  return (t, u, n) => {
    for (let cb of tick) cb(t, u, n)
  }
}
