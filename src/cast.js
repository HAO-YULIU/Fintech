import { dress, limbsFor } from './tailor.js'
import { groom } from './hair.js'
import { travel, lunge } from './motion.js'
import { expression } from './performance.js'
import { Quaternion, Vector3 } from 'three'
import { group, form, ball, weld, pi } from './lens.js'
import { tween } from './shots.js'

const palette = {
  洪凱浚: 0x354950,
  莊柏勻: 0x82674f,
  賴文欽: 0x73342e,
  石添福: 0x4b5a64,
  男人: 0x413b39,
  紀映禾: 0x632631,
  蘇以棠: 0x944328,
  媽媽: 0xd3b899,
  女人: 0x67665a,
  米米: 0xe7ab76,
  林巧茵: 0xc87d73,
  吳采霖: 0x8a9080,
  張祐丞: 0x7e9f9c,
  游昀蓁: 0xbe963c,
  邵承岳: 0x35435a,
  廖孟珊: 0x73775f,
  外婆: 0x925b54,
  邱春綢: 0x694e62,
  邵知芸: 0x4d6a82,
  江沛瑄: 0xb6c7cb,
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
  const head = group(parent, 0, 0.618, 0)
  head.scale.setScalar(kid ? 1.31 : 1.12)
  const base = group(head, 0, 0.035, 0.014)
  const animateFace = expression(base, name, kid, ghost)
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
  const locks = groom(base, parent, name, hair, ghost, male, old, kid)
  weld(base)
  return { head, animateFace, locks }
}
export function actor(root, name, slot) {
  const ghost = name === '女人',
    male = /岳|浚|勻|欽|福|男人|祐丞/.test(name)
  const old = /外婆|春綢|添福/.test(name),
    kid = /米米|巧茵|采霖|祐丞/.test(name)
  const skin = ghost ? 0x94a597 : old ? 0xc79a77 : male ? 0xc68d6b : 0xd0a38c
  const hair = old ? 0x625d53 : name === '蘇以棠' ? 0x482719 : 0x141315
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
  const short = ghost || name === '媽媽' || old || kid || name === '江沛瑄'
  const breadth = male ? 1.13 : 1
  const fabric = dress(chest, name, skin, coat, breadth, short, ghost, kid)
  const face = portrait(chest, name, skin, hair, ghost, male, old, kid)
  const limbs = [-1, 1].map((s) => {
    const limb = limbsFor(
      chest,
      pelvis,
      s,
      breadth,
      coat,
      pants,
      skin,
      fabric,
      short,
      ghost,
    )
    const { arm, elbow, hand, thigh, knee } = limb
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
    return limb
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
    const seated = ['meal', 'comfort', 'ride', 'shrink', 'embrace'].includes(
      action,
    )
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
    const closeIn = tween(0.08, 2.36, t)
    if (action === 'embrace') {
      chest.rotation.x += kid ? 0.14 * closeIn : 0.26 * closeIn
      head.rotation.set(
        kid ? 0.09 : 0.37 * closeIn,
        kid ? 0 : -0.09,
        0.13 * closeIn,
      )
    }
    if (action === 'comfort') {
      head.rotation.x += kid ? -0.1 : 0.12
      if (n === 386 || n === 387) chest.rotation.z -= side * 0.19 * closeIn
    }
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
      if (action === 'meal') {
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
          if (slot === 1 && s === -1 && [6, 172].includes(n)) {
            reach(limb, 0.302, 0.416, 0.28, sin(pi * u))
          }
        }
      }
      if (action === 'call' && s === 1) reach(limb, 0.136, 0.575, 0.033, 1)
      if (action === 'embrace') {
        if (kid) reach(limb, 0.082, 0.17, 0.165, 1, true)
        else {
          reach(
            limb,
            0.451 - 0.242 * closeIn,
            0.439 + 0.108 * closeIn + 0.022 * s,
            0.352 + 0.019 * closeIn,
            1,
            true,
          )
          hand.rotateX(0.24)
          hand.rotateY(-s * 1.12)
        }
      }
      if (action === 'comfort') {
        reach(limb, 0.108, 0.132 + 0.018 * beat, 0.186, 1, true)
        hand.rotateY(s * 1.44)
        if (slot === 1 && s === -1) {
          const tie = n === 468 || n === 469
          const hug = n === 386 || n === 387
          const k = hug
            ? closeIn
            : tie
              ? tween(0.08, 1.52, t)
              : Math.sin(pi * u)
          reach(
            limb,
            tie ? 0.319 : hug ? 0.27 : 0.295,
            tie ? 0.402 + 0.012 * sin(8 * t) : hug ? 0.418 : 0.332,
            tie ? 0.191 : hug ? 0.135 : 0.135,
            k,
            true,
          )
        }
      }
      limb.bend()
    }
  }
  return { base, chest, head, pose, height, name, limbs }
}
