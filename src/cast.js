import { travel, lunge } from './motion.js'
import { expression } from './performance.js'
import { Quaternion, Vector3 } from 'three'
import { group, tube, form, ball, wire, box, weld, pi } from './lens.js'
import { tween } from './shots.js'

const palette = {
  紀映禾: 0x882c38,
  蘇以棠: 0xc4733d,
  媽媽: 0xe7dab7,
  女人: 0x67665a,
  米米: 0xe7ab76,
  林巧茵: 0xc87d73,
  吳采霖: 0x8a9080,
  張祐丞: 0x7e9f9c,
  游昀蓁: 0xe2b038,
  邵承岳: 0x35435a,
  廖孟珊: 0x73775f,
  外婆: 0x925b54,
  邱春綢: 0x694e62,
  邵知芸: 0x4d6a82,
  江沛瑄: 0x67918e,
}
const { sin, cos } = Math
// Two-bone solve in chest space so wrists meet the head and practical props.
function reach({ arm, elbow, hand, s }, x, y, z, strength, table = false) {
  const down = new Vector3(0, -1, 0)
  const goal = new Vector3(x * s, y, z).sub(arm.position)
  const l = Math.min(0.516, goal.length())
  const along = (l * l + 0.277 ** 2 - 0.24 ** 2) / (2 * l)
  const dir = goal.clone().normalize()
  const pole = table
    ? new Vector3(0.92 * s, -0.44, -0.42)
    : new Vector3(0.28 * s, -1, 0.75)
  pole.addScaledVector(dir, -dir.dot(pole)).normalize()
  const joint = dir
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(0.277 ** 2 - along ** 2))
  const upper = new Quaternion().setFromUnitVectors(
    down,
    joint.clone().normalize(),
  )
  const lower = new Quaternion().setFromUnitVectors(
    down,
    goal.sub(joint).normalize(),
  )
  const wrist = new Quaternion().setFromUnitVectors(
    down,
    (table ? new Vector3(0, -0.14, 1) : new Vector3(0, 1, -0.11)).normalize(),
  )
  arm.quaternion.slerp(upper, strength)
  elbow.quaternion.slerp(upper.invert().multiply(lower), strength)
  hand.quaternion.slerp(lower.invert().multiply(wrist), strength)
}
function portrait(parent, name, skin, hair, ghost, male, old, kid) {
  const head = group(parent, 0, 0.628, 0)
  head.scale.setScalar(kid ? 1.26 : 1.089)
  const base = group(head, 0, 0.035, 0.014)
  const animateFace = expression(base, name, kid, ghost)
  const locks = []
  // Swept fringe overlaps the scalp and the upper edge of the portrait.
  for (let i = -15; i <= 15; i++) {
    const r = i / 15,
      x = r * 0.063
    wire(
      base,
      i % 4 ? hair : old ? 0x645e53 : 0x2c211e,
      [
        [x * 0.3, 0.116, 0.026],
        [x * 0.73, 0.089, 0.074 - 0.013 * r * r],
        [x, 0.055, 0.096 - 0.016 * r * r],
        [
          x * 1.14 + 0.006,
          0.032 - 0.016 * r * r + 0.003 * sin(i * 4),
          0.096 - 0.018 * r * r,
        ],
      ],
      0.005,
      0,
      true,
    )
  }
  form(base, skin, [
    [-0.104, 0.009, 0.024, 0.036],
    [-0.093, 0.034, 0.046, 0.014],
    [-0.067, 0.05, 0.057, 0.003],
    [-0.029, 0.065, 0.066, 0],
    [0.017, 0.068, 0.07, 0],
    [0.063, 0.069, 0.079, 0.005],
    [0.09, 0.052, 0.055, 0.003],
    [0.11, 0.01, 0.02],
  ])
  for (const s of [-1, 1])
    ball(base, skin, s * 0.072, -0.024, 0.002, 0.01, 0.021, 0.011)
  ball(base, hair, 0, 0.043, -0.028, 0.09, 0.093, 0.097)
  ball(base, hair, 0, -0.01, -0.066, 0.09, 0.115, 0.07)
  const bob = name === '蘇以棠' || name === '廖孟珊'
  for (let s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const k = i / 8
      let front = 0.095 - 0.137 * k
      let len = male
        ? 0.032
        : ghost
          ? 0.3 + 0.11 * sin(i * 3 + s)
          : bob
            ? 0.16 + 0.028 * sin(i)
            : 0.112
      const t = group(base, 0, 0.108, 0)
      const x = s * (0.072 + k * 0.018)
      const line = [
        [0.009 * s, 0.007, 0.019],
        [s * 0.05, -0.016, 0.069 - k * 0.09],
        [x, -0.07, front * 0.76],
        [x * 1.035, -0.132, front * 0.63],
        [x * 0.96, -len - 0.079, front * 0.58 - 0.022],
      ]
      if (ghost) {
        line[3][2] += 0.046
        line[4][2] += 0.065 + 0.03 * cos(i)
        line[3][0] *= 0.79
        line[2][0] *= 0.82
      }
      wire(
        t,
        i % 3 ? hair : old ? 0x949387 : ghost ? 0x252424 : 0x392b27,
        line,
        ghost ? 0.008 : 0.014,
      )
      if (!male && i < 2) {
        wire(
          t,
          hair,
          [
            [0, 0.01, 0.02],
            [x * 0.52, -0.043, 0.087],
            [x * 0.75, -0.123, 0.077],
            [x * 0.69, -0.18, 0.068],
          ],
          0.002,
        )
      }
      weld(t)
      if (ghost || i < 2) locks.push(t)
    }
    if (!male && !kid) {
      for (let k = 0; k < 15; k++) {
        const r = k / 14
        wire(
          base,
          k % 5 ? hair : 0x30211e,
          [
            [0.002 * s, 0.122, 0.021],
            [s * (0.02 + 0.019 * r), 0.098, 0.065],
            [s * (0.021 + 0.038 * r), 0.072, 0.088 - r * 0.022],
            [s * (0.054 + 0.019 * r), 0.035, 0.081 - r * 0.022],
            [s * (0.066 + 0.018 * r), -0.014 - 0.06 * r, 0.064 - r * 0.014],
          ],
          0.003 + 0.003 * r,
        )
      }
    }
    if (male || kid)
      for (let k = 0; k < 5; k++) {
        const x = s * (k + 0.3) * 0.014
        wire(
          base,
          hair,
          [
            [0, 0.104, 0.037],
            [x, 0.071, 0.08],
            [x + 0.009, 0.023 + 0.008 * sin(k * 5), 0.084 - k * 0.004],
          ],
          0.012,
        )
      }
    if (name === '林巧茵' || name === '米米')
      ball(base, hair, s * 0.09, 0.032, -0.055, 0.033, 0.044, 0.046)
  }
  if (!male && !ghost && !bob && !kid) {
    ball(base, hair, 0, -0.082, -0.136, 0.06, 0.06, 0.061)
    if (!old) ball(base, hair, 0, -0.176, -0.142, 0.048, 0.117, 0.046)
  }
  if (name === '蘇以棠')
    box(
      base,
      0xffcc53,
      0.079,
      0.026,
      0.059,
      0.012,
      0.008,
      0.048,
      0.003,
    ).rotation.x = 0.38
  if (name === '紀映禾') {
    for (let i = 0; i < 10; i++) {
      const x = 0.098 + 0.015 * sin(i * 2),
        y = 0.575 - i * 0.034,
        z = -0.129 + 0.287 * Math.min(1, i / 4)
      ball(parent, hair, x, y, z, 0.037 - i * 0.0014, 0.049, 0.036).rotation.z =
        sin(i) * 0.51
    }
  }
  if (ghost)
    for (let i = 0; i < 19; i++) {
      let x = Math.sin(i * 13.78) * 0.065
      wire(
        base,
        hair,
        [
          [x * 0.4, 0.112, 0.065],
          [x * 0.88, 0.037, 0.094],
          [x + 0.007 * sin(i), -0.036, 0.102],
          [x - 0.012 * cos(i), -0.184 - 0.083 * sin(i), 0.106],
          [x - 0.04 * sin(i), -0.33 - 0.092 * cos(i * 3), 0.14],
        ],
        0.0007 + (i % 5) * 0.00034,
      )
    }
  weld(base)
  return { head, animateFace, locks }
}
export function actor(root, name, slot) {
  const ghost = name === '女人',
    male = /岳|浚|勻|欽|福|男人|祐丞/.test(name)
  const old = /外婆|春綢|添福/.test(name),
    kid = /米米|巧茵|采霖|祐丞/.test(name)
  const skin = ghost ? 0x94a597 : old ? 0xc79a77 : male ? 0xc68d6b : 0xe9b396
  const hair = old ? 0x5e5c58 : name === '蘇以棠' ? 0x482719 : 0x141315
  const coat = palette[name] || 0x5d746d,
    pants = ghost ? 0x3f3c36 : 0x292932
  const base = group(root),
    height = kid
      ? name === '吳采霖'
        ? 0.73
        : 0.608
      : male
        ? 1.055
        : old
          ? 0.947
          : 1
  base.scale.setScalar(height)
  const pelvis = group(base, 0, 0.855, 0),
    chest = group(pelvis)
  const short = ghost || name === '媽媽' || old || kid
  const breadth = male ? 1.13 : 1
  form(chest, coat, [
    [-0.082, 0.167, 0.115],
    [-0.05, 0.17, 0.12],
    [0.086, 0.148, 0.103],
    [0.27, 0.156, 0.112],
    [0.36, 0.169, 0.129, 0.008],
    [0.439, 0.18 * breadth, 0.097],
    [0.475, 0.164 * breadth, 0.082],
    [0.518, 0.061, 0.068],
    [0.519, 0.005, 0.005],
  ])
  tube(chest, skin, 0, 0.535, 0, 0.043, 0.143, 0.056)
  const trim = ghost ? 0x403d38 : short ? 0x925240 : coat
  form(chest, trim, [
    [0.5, 0.082, 0.076],
    [0.51, 0.079, 0.073],
    [0.525, 0.061, 0.065],
    [0.53, 0.047, 0.052],
  ])
  if (!short) {
    form(
      chest,
      0xcfc4ab,
      [
        [-0.056, 0.054, 0.016, 0.112],
        [0.112, 0.047, 0.02, 0.101],
        [0.251, 0.055, 0.015, 0.113],
        [0.346, 0.053, 0.016, 0.131],
        [0.434, 0.071, 0.015, 0.099],
        [0.489, 0.05, 0.014, 0.076],
      ],
      16,
    )
    for (let s of [-1, 1]) {
      wire(
        chest,
        coat,
        [
          [s * 0.065, 0.508, 0.032],
          [s * 0.087, 0.454, 0.094],
          [s * 0.054, 0.383, 0.132],
          [s * 0.058, 0.26, 0.114],
          [s * 0.044, 0.095, 0.113],
          [s * 0.046, -0.06, 0.12],
        ],
        0.013,
      )
      box(chest, coat, s * 0.107, 0.305, 0.097, 0.075, 0.09, 0.016, 0.006)
      box(chest, 0x443433, s * 0.107, 0.324, 0.108, 0.065, 0.005, 0.004)
    }
    ball(chest, coat, 0, 0.416, -0.103, 0.178, 0.095, 0.08)
  } else {
    for (const side of [-1, 1]) {
      wire(
        chest,
        trim,
        [
          [0, 0.49, 0.082],
          [side * 0.052, 0.444, 0.096],
          [side * 0.094, 0.466, 0.079],
          [side * 0.069, 0.511, 0.043],
        ],
        0.006,
      )
    }
    for (let i = 0; i < 28; i++) {
      const x = sin(i * 67.36) * 0.127,
        y = ((i * 0.0931) % 0.41) + 0.016
      const z =
        (0.113 + 0.026 * Math.exp(-((y - 0.35) ** 2) / 0.005)) *
        Math.sqrt(1 - (x / 0.168) ** 2)
      if (!ghost)
        for (let j = 0; j < 5; j++) {
          ball(
            chest,
            0xab745b,
            x + 0.009 * sin(j * 1.257),
            y + 0.009 * cos(j * 1.257),
            z,
            0.005,
            0.005,
            0.003,
            0,
            6,
          )
        }
      ball(
        chest,
        ghost ? 0x64594c : 0x965744,
        x,
        y,
        z,
        0.007,
        0.007,
        0.002,
        0,
        6,
      )
    }
  }
  const face = portrait(chest, name, skin, hair, ghost, male, old, kid)
  const limbs = [-1, 1].map((s) => {
    const arm = group(chest, s * 0.18 * breadth, 0.421, 0)
    const hem = short ? -0.144 : -0.279
    form(arm, coat, [
      [hem, 0.055, 0.057],
      [hem + 0.008, 0.057, 0.059],
      [hem + 0.015, 0.055, 0.057],
      [hem + 0.023, 0.057, 0.058],
      [-0.079, 0.063, 0.07],
      [-0.04, 0.069, 0.078],
      [0.012, 0.071, 0.079],
      [0.041, 0.06, 0.068],
      [0.061, 0.032, 0.045],
      [0.066, 0.003, 0.004],
    ])
    if (short) tube(arm, skin, 0, -0.21, 0, 0.047, 0.151, 0.035)
    const elbow = group(arm, 0, -0.277, 0)
    const sleeve = short ? skin : coat
    ball(elbow, sleeve, 0, 0, 0, 0.049, 0.05, 0.047)
    tube(
      elbow,
      sleeve,
      0,
      -0.118,
      0,
      short ? 0.043 : 0.051,
      0.236,
      short ? 0.025 : 0.04,
    )
    const hand = group(elbow, 0, -0.24, 0)
    ball(hand, skin, 0, -0.042, 0, 0.023, 0.063, 0.042)
    for (let i = 0; i < 4; i++) {
      const l = [0.033, 0.041, 0.043, 0.036][i]
      ball(
        hand,
        skin,
        -s * 0.003,
        -0.082 - l * 0.7,
        (i - 1.5) * 0.017,
        0.009,
        l,
        0.009,
        0,
        8,
      ).rotation.z = -s * 0.17
    }
    ball(hand, skin, -s * 0.017, -0.054, 0.037, 0.013, 0.04, 0.015).rotation.x =
      -0.56
    const thigh = group(pelvis, s * 0.086, 0, 0),
      knee = group(thigh, 0, -0.407, 0)
    tube(thigh, pants, 0, -0.192, 0, 0.084, 0.419, 0.063)
    ball(knee, pants, 0, 0, 0, 0.067, 0.07, 0.068)
    tube(knee, pants, 0, -0.175, 0, 0.066, 0.37, 0.049)
    ball(knee, ghost ? skin : 0x252321, 0, -0.383, 0.044, 0.053, 0.051, 0.116)
    if (ghost)
      for (let j = 0; j < 5; j++)
        ball(
          knee,
          skin,
          s * (j - 2) * 0.018,
          -0.4,
          0.145 - 0.004 * j,
          0.012,
          0.019,
          0.03 - 0.003 * j,
          0,
          8,
        )
    ;[hand, elbow, arm, thigh, knee].forEach(weld)
    return { arm, elbow, hand, thigh, knee, s }
  })
  weld(chest)
  const { head, animateFace, locks } = face
  function pose(t, u, n, action, speaking, side) {
    const a = t + slot * 1.63,
      beat = sin(a * 2.26),
      speak = +speaking * sin(u * pi)
    const walk =
      [
        'arrive',
        'follow',
        'pass',
        'run',
        'depart',
        'children',
        'hunt',
        'feet',
      ].includes(action) && n !== 88
    const hunt = action === 'hunt',
      fast = hunt || action === 'run'
    const { distance, weight } = travel(action, t)
    const pace = hunt ? 1 : walk ? weight : 0
    const phase =
      (hunt ? t * 10 : (distance * pi) / (fast ? 0.55 : 0.36)) + slot * 1.84
    const stride = sin(phase) * pace
    const strike = action === 'rush' ? lunge(u) : hunt ? u : 0
    const snap =
      action === 'crack'
        ? tween(2.74, 2.86, t) - 0.24 * tween(2.86, 3.12, t)
        : 0
    pelvis.rotation.y = 0.105 * stride
    const seated = ['meal', 'comfort', 'ride', 'shrink'].includes(action)
    const crouch =
      n === 88
        ? tween(0, 0.69, u)
        : action === 'crash'
          ? 0.93 * tween(0, 2.46, t)
          : 0
    pelvis.position.y =
      0.855 -
      (seated ? 0.366 : 0) -
      crouch * 0.52 +
      (fast ? 0.038 : 0.017) * pace * cos(phase * 2) +
      beat * 0.003
    chest.rotation.set(
      0.06 +
        (old ? 0.14 : 0) +
        (ghost ? 0.19 : 0) +
        0.026 * beat +
        0.053 * speak +
        0.5 * crouch +
        Math.abs(stride) * 0.1,
      0.046 * sin(1.2 * a) - 0.22 * stride,
      0.023 * sin(a) + 0.036 * stride,
    )
    const tilt = ghost
      ? action === 'rush'
        ? 0.41 - 0.48 * strike
        : 0.42 + 0.078 * sin(t * 2.1) - 0.39 * snap
      : 0.045 * sin(a * 0.88)
    head.rotation.set(
      (ghost
        ? 0.47 -
          0.59 * (hunt ? 1 : tween(0.4, 2.3, t)) -
          0.096 * snap -
          0.1 * strike
        : 0.04) +
        0.042 * sin(a * 1.32) +
        speak * 0.066 * sin(t * 6) -
        0.34 * crouch +
        (n === 305 || n === 497 ? 0.27 * tween(0.05, 0.7, u) : 0),
      side * 0.42 + 0.087 * sin(a * 1.15) - 0.08 * speak,
      tilt,
      'YXZ',
    )
    if (action === 'listen') head.rotation.z = -0.58
    const glance = Math.sin(a * 1.67 + slot * 5)
    const blink = ghost
      ? 0
      : Math.max(0, Math.cos(1.84 * a + 0.56 * Math.sin(a * 2.24) + 0.8)) ** 127
    const happy = [
      7, 8, 9, 10, 11, 12, 13, 17, 18, 20, 21, 36, 54, 55, 59, 62, 123, 125,
      174, 269, 379, 383, 491, 493, 500, 518, 523,
    ].includes(n)
    const tense =
      (n > 33 && n < 46) || (n > 130 && n < 154) || (n > 190 && n < 367)
    const jaw =
      speak *
        (0.003 + 0.007 * Math.abs(Math.sin(t * 14.5 + Math.sin(t * 5.7)))) +
      (ghost ? 0.022 * strike + 0.008 * snap : 0)
    animateFace(
      blink,
      jaw,
      happy ? 0.67 + 0.18 * beat : tense ? -0.35 : 0,
      tense ? 0.81 : beat * 0.13 + speak * 0.43,
      side * 1.85 + Math.tanh(5 * glance) * 0.73,
      ghost ? 0.37 : beat * 0.74,
    )
    for (const [i, l] of locks.entries())
      l.rotation.x =
        (ghost ? 0.082 : 0.026) * sin(a * 2 + i * 0.62) -
        (ghost ? 0.16 : 0) -
        0.081 * stride -
        0.13 * snap * cos(i) -
        0.16 * strike
    for (const limb of limbs) {
      const { arm, elbow, hand, thigh, knee, s } = limb
      const step = s * stride
      thigh.rotation.x = seated
        ? -1.48
        : -(fast ? 0.72 : 0.32) * step -
          0.18 * pace * Math.max(0, s * cos(phase)) -
          crouch * 1.34
      knee.rotation.x = seated
        ? 1.43
        : 0.1 +
          pace * Math.max(0, s * cos(phase + 0.45)) * (fast ? 1.09 : 0.45) +
          crouch * 1.85
      let lift = seated ? 0.45 : 0.09,
        spread = 0.115,
        bend = seated ? 1.03 : 0.18
      lift += walk ? -(fast ? 0.56 : 0.31) * step : 0.048 * sin(a * 1.6 + s)
      if (speaking && s === 1) {
        lift += 0.29 * speak
        bend += 0.53 * speak
      }
      if ((n === 10 && kid) || (n === 174 && old)) {
        spread += 1.32 * sin(pi * u)
        lift += 0.89
        bend *= 1 - 0.84 * sin(pi * u)
      }
      if (action === 'count') {
        const k = n === 29 ? tween(0, 0.58, u) : 1
        lift += k * 1.01
        bend += k * 2.1
        spread += 0.13 * k
      }
      if (action === 'call' && s === 1) {
        lift = 0.79
        bend = 2.33
        spread = 0.18
      }
      if (
        slot === 1 &&
        (action === 'comfort' || [6, 115, 172, 386, 493, 499].includes(n)) &&
        s === side
      ) {
        const v = Math.sin(u * pi)
        lift += v * 0.73
        bend += v * 0.21
        spread += v * 0.83
      }
      if (action === 'wave' && s === 1) {
        spread = 2.16 + 0.25 * sin(t * 7)
        bend = 0.26
      }
      if (ghost) {
        lift = 0.08 + 0.27 * sin(t * 1.8 + s)
        spread = 0.17
        bend = 0.16
        if (hunt) lift -= 0.47 * step
        if (action === 'rush' || hunt || action === 'collapse') {
          lift +=
            1.48 *
            (action === 'collapse' ? tween(0, 0.46, u) : strike) *
            (s === 1 ? 1 : 0.82)
          spread += 0.15
        }
      }

      arm.rotation.set(-lift, 0, s * spread, 'ZXY')
      elbow.rotation.set(
        -bend,
        0,
        -s * (action === 'count' ? 0.55 : action === 'call' ? 0.34 : 0.092),
      )
      hand.rotation.set(-0.14 + 0.05 * beat, 0, -s * 0.09)
      if (action === 'count') {
        const k = n === 29 ? tween(0, 0.49, u) : 1
        reach(limb, 0.037, 0.584, 0.144, k)
        hand.rotateY(s * 1.43 * k)
      }
      if (action === 'meal' || action === 'comfort') {
        if (!((n === 10 && kid) || (n === 174 && old))) {
          reach(
            limb,
            0.153,
            (kid ? 0.453 : old ? 0.431 : 0.376) + 0.041 * speak,
            kid ? 0.25 : 0.316,
            1,
            true,
          )
          hand.rotateY(s * 1.32)
          if (
            slot === 1 &&
            s === -1 &&
            (action === 'comfort' || [6, 172].includes(n))
          ) {
            reach(
              limb,
              0.302,
              action === 'comfort' ? 0.535 : 0.416,
              0.28,
              sin(pi * u),
            )
          }
        }
      }
      if (action === 'call' && s === 1) reach(limb, 0.136, 0.575, 0.033, 1)
    }
  }
  return { base, chest, head, pose, height, name, limbs }
}
