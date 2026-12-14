import * as T from 'three'
import { pi, group, box, tube, ball, wire, weld } from './lens.js'
import { dial, marker, shadows } from './objects.js'
const wood = 0x58392b,
  red = 0xa6261a,
  iron = 0x526462,
  ivory = 0xeedcc0,
  dark = 0x211c19
function banquet(g, lamps) {
  for (let j = 0; j < 3; j++) {
    let z = -2.33 - 2.3 * j
    box(g, wood, 0, 3.06, z, 15, 0.16, 0.17)
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.53 + 0.68
      const l = group(g, x, 3, z)
      tube(l, 0x855126, 0, -0.22, 0, 0.01, 0.44)
      ball(l, 0xf44419, 0, -0.68, 0, 0.266, 0.34, 0.266, 1)
      for (let h = -4; h <= 4; h++) {
        let r = 0.267 * Math.sqrt(1 - (h * 0.205) ** 2)
        tube(l, 0xbc2912, 0, -0.68 + h * 0.069, 0, r, 0.012, r, 1)
      }
      for (const s of [-1, 1])
        tube(l, 0x7a471e, 0, -0.68 + s * 0.32, 0, 0.128, 0.081)
      tube(l, 0xf5ad48, 0, -1.11, 0, 0.017, 0.18, 0.041, 1)
      weld(l)
      lamps.push(l)
      if (i % 2) tube(g, red, x, 1.53, z - 0.53, 0.126, 3.06)
      if (j > 0) {
        tube(g, red, x, 0.634, z, 0.653, 0.23, 0.682, 2)
        tube(g, dark, x, 0.32, z, 0.15, 0.64)
        for (let s of [-1, 1]) {
          tube(g, ivory, x + s * 0.32, 0.794, z, 0.091, 0.079, 0.053)
          box(g, red, x + s * 0.46, 0.22, z + 0.58, 0.28, 0.43, 0.27)
        }
      }
    }
  }
  for (let i = -14; i <= 14; i++)
    box(g, 0x493026, i * 0.48, 1.63, -8, 0.43, 3.26, 0.22, 0, 3)
}
function table(g, feast, action) {
  const top = group(g)
  tube(top, feast ? 0xba201d : wood, 0, 0.717, 0.24, 0.787, 0.088, 0.79, 3, 64)
  tube(top, dark, 0, 0.34, 0.24, 0.167, 0.67)
  if (feast) {
    tube(top, 0x922018, 0, 0.585, 0.24, 0.791, 0.206, 0.809, 2, 64)
    const m = marker(top)
    if (action !== 'wide') m.position.set(0.61, 0.766, 0.336)
  }
  for (let j = 0; j < 9; j++) {
    const tray = group(top)
    tray.rotation.y = (j * pi * 2) / 9 + 0.11
    if (j === 4 || j === 5) continue
    tube(tray, 0x725140, 0, 0.77, 0.59, 0.059, 0.017, 0.055)
    tube(tray, ivory, 0, 0.807, 0.59, 0.084, 0.078, 0.052)
    tube(tray, 0x39626c, 0, 0.839, 0.59, 0.086, 0.009)
    tube(tray, 0xb79573, 0, 0.849, 0.59, 0.078, 0.004)
    for (let s of [-1, 1])
      tube(
        tray,
        0xd49b5d,
        0.107 + s * 0.006,
        0.769,
        0.592,
        0.003,
        0.254,
        0.005,
      ).rotation.x = pi / 2
    tube(tray, ivory, 0, 0.78, 0.364, 0.119, 0.034, 0.08)
    for (let k = 0; k < 7; k++)
      ball(
        tray,
        [0xcb8148, 0xe2a65d, 0x7b762e][k % 3],
        0.065 * Math.sin(k),
        0.812,
        0.366 + 0.047 * Math.cos(k),
        0.032,
        0.016 + 0.021 * (k % 2),
        0.029,
        0,
        8,
      )
    weld(tray)
  }
  weld(top)
  return top
}
function oldWalls(g, set) {
  box(g, 0x637675, 0, 1.68, -2.75, 12, 3.36, 0.13, 0, 2)
  box(g, 0x30423d, 0, 0.51, -2.634, 12, 1.02, 0.09, 0, 2)
  box(g, wood, 0, 1.024, -2.57, 12, 0.052, 0.06)
  for (let i = -3; i <= 3; i++) {
    const x = i * 2.08
    box(g, wood, x, 1.85, -2.55, 1.76, 1.44, 0.12)
    box(g, 0x303f41, x, 1.85, -2.48, 1.69, 1.36, 0.04, 0, 1)
    for (let v = -4; v <= 4; v++)
      box(g, dark, x + v * 0.18, 1.85, -2.438, 0.017, 1.38, 0.018)
    for (let v = -1; v <= 1; v++)
      box(g, dark, x, 1.85 + v * 0.45, -2.43, 1.7, 0.022, 0.028)
    box(g, wood, x, 1.11, -2.456, 1.98, 0.059, 0.31)
    if (set === 'room' || set === 'home') {
      for (let j = 0; j < 8; j++)
        tube(
          g,
          0x6f8074,
          x - 0.819 + j * 0.065,
          1.78,
          -2.316,
          0.044,
          1.83,
          0.054,
          2,
          7,
        )
    }
    if (set === 'coach') {
      box(g, 0x254551, x, 0.722, -1.451, 1.4, 1.42, 0.22, 0.101)
      box(g, ivory, x, 1.249, -1.42, 1.36, 0.352, 0.28, 0.058)
    }
  }
  for (let j = -2; j <= 2; j++) {
    box(g, dark, j * 3.1, 1.55, -2.1, 0.17, 3.1, 0.16)
    box(g, wood, 0, 2.95, j * 1.8, 14, 0.15, 0.155)
  }
}
function mountain(g) {
  for (let j = 0; j < 4; j++) {
    for (let i = -6; i <= 6; i++) {
      let x = i * 3.69 + Math.sin(i * 43 + j),
        z = -7 - j * 4
      ball(
        g,
        0x2d423e,
        x,
        -0.9,
        z,
        3.75,
        2.35 + j * 1.26 + Math.cos(i * 41 + j),
        4,
        2,
        9,
      )
    }
  }
  for (let i = -20; i <= 20; i++) {
    const x = (i > 0 ? 1 : -1) * (2.25 + 1.4 * Math.cos(i * 13.26) ** 2),
      z = -0.65 - Math.abs(i) * 0.54
    tube(g, wood, x, 2, z, 0.033, 4, 0.095, 2, 7)
    for (let k = 0; k < 3; k++)
      ball(
        g,
        0x364a30,
        x + 0.42 * Math.cos(i * k),
        2.8 + k * 0.839,
        z,
        1.01,
        1.368,
        1.293,
        2,
        7,
      )
    ball(g, 0x324728, x * 0.93, 0.133, z, 0.49, 0.45, 0.59, 2, 7)
    if (i % 4 === 0) {
      box(g, ivory, x * 0.92, 0.361, z, 0.073, 0.72, 0.078)
      box(g, 0xd18a44, x * 0.92, 0.59, z, 0.075, 0.092, 0.081, 0, 1)
    }
  }
  for (let j = 0; j < 9; j++)
    box(g, 0xc39043, 0, 0.005, -1.6 * j, 0.045, 0.008, 0.86)
}
export function setFor(root, set, action) {
  const g = group(root),
    lamps = []
  box(
    g,
    set === 'road' ? 0x444848 : 0x48433b,
    0,
    -0.047,
    -4.7,
    27,
    0.09,
    24,
    0,
    2,
  )
  if (set !== 'road') {
    for (let j = -9; j <= 9; j++) {
      box(g, 0x27211c, j * 0.62, 0, -3, 0.008, 0.003, 14)
      box(g, 0x27211c, 0, 0, j * 0.62, 14, 0.003, 0.008)
    }
  }
  if (set === 'feast') banquet(g, lamps)
  else if (set === 'road') mountain(g)
  else oldWalls(g, set)
  if (set === 'stairs') {
    for (let i = 0; i < 9; i++)
      box(g, 0x45433d, 0, 0.106 * i, -0.84 - i * 0.295, 2.86, 0.192, 0.31, 0, 2)
    if (action === 'hanging' || action === 'shoe') {
      for (let j = -9; j <= 9; j++)
        tube(g, iron, j * 0.15, 1.26, -0.43, 0.02, 2.52)
      box(g, iron, 0, 0.37, -0.43, 3, 0.052, 0.072)
      for (let i = 0; i < 13; i++)
        dial(
          g,
          0x8b7c63,
          (i - 6) * 0.065,
          0.51 + 0.004 * (i - 6) ** 2,
          -0.397,
          0.038,
          0.019,
        )
    }
  }
  if (['store', 'desk', 'shed', 'home'].includes(set)) {
    for (const s of [-1, 1]) {
      const x = 1.72 * s
      box(g, wood, x, 1, -1.846, 1.45, 2, 0.13, 0, 3)
      for (let j = 0; j < 5; j++) {
        box(g, wood, x, 0.123 + 0.43 * j, -1.71, 1.49, 0.04, 0.408)
        for (let i = -3; i < 4; i++) {
          const h = 0.239 + 0.131 * Math.cos(i * 34 + j) ** 2
          box(
            g,
            [0x645a4c, 0x5a5743, 0x79513c, 0x39413b][(i + 3 + j) % 4],
            x + i * 0.196,
            0.149 + 0.43 * j + h / 2,
            -1.71,
            0.184,
            h,
            0.268,
            0,
            2,
          )
        }
      }
    }
  }
  let desk
  if (
    ['record', 'wide', 'meal', 'shrink', 'comfort', 'crash'].includes(action) &&
    (set === 'feast' || ['meal', 'record'].includes(action))
  )
    desk = table(g, set === 'feast', action)
  else if (
    ['photo', 'phone', 'ring', 'camera', 'relics', 'rabbit', 'bottle'].includes(
      action,
    )
  ) {
    box(g, wood, 0, 0.716, 0, 2, 0.1, 1.2, 0, 3)
    for (let i = -2; i < 3; i++)
      box(g, dark, 0, 0.768, 0.244 * i, 2, 0.002, 0.004)
  }
  if (action === 'comfort' || action === 'meal') {
    box(g, wood, 0, 0.422, -0.698, 1.27, 0.073, 0.342, 0, 3)
    for (let s of [-1, 1])
      box(g, wood, s * 0.558, 0.2, -0.7, 0.068, 0.41, 0.214, 0, 3)
  }
  if (action === 'under' || (set === 'room' && action === 'wide')) {
    box(g, wood, 0, 0.397, -0.25, 2.11, 0.076, 0.98, 0, 3)
    box(g, 0x879384, 0, 0.517, -0.25, 2.09, 0.163, 0.98, 0.046, 2)
    for (const s of [-1, 1])
      box(g, wood, s * 0.935, 0.179, 0.149, 0.093, 0.362, 0.082)
  }
  if (action === 'wave') {
    for (const s of [-1, 1])
      box(g, wood, s * 0.536, 1.18, 0.12, 0.07, 2.36, 0.13)
    for (const y of [0.637, 1.76]) box(g, wood, 0, y, 0.12, 1.14, 0.076, 0.15)
  }
  if (action === 'wide' && set === 'store') {
    for (let j = -1; j < 2; j++)
      box(g, wood, j * 0.781, 1, -0.72, 0.769, 2, 0.44, 0, 3)
  }
  weld(g)
  return {
    desk,
    animate(t) {
      lamps.forEach(
        (l, i) =>
          (l.rotation.z =
            0.136 * Math.sin(t * 1.94 + i * 0.21) + 0.05 * Math.cos(t * 3.11)),
      )
    },
  }
}
export function weather(root, isRain) {
  const count = isRain ? 1000 : 130
  const vals = new Float32Array(count * (isRain ? 6 : 3))
  for (let i = 0; i < count; i++) {
    const k = i * (isRain ? 6 : 3)
    vals[k] = Math.random() * 11 - 5.5
    vals[k + 1] = Math.random() * 6
    vals[k + 2] = Math.random() * 7 - 6.57
    if (isRain) {
      vals[k + 3] = vals[k] + 0.014
      vals[k + 4] = vals[k + 1] - 0.087
      vals[k + 5] = vals[k + 2]
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(vals, 3))
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, rain: { value: +isRain } },
    vertexShader: `uniform float t,rain;
 void main(){vec3 p=position;p.y=mod(p.y-t*mix(.055,5.54,rain),6.);
 p.x+=.145*sin(t*1.23+p.z*4.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=1.55;}`,
    fragmentShader: `uniform float rain;void main(){gl_FragColor=mix(vec4(.93,.79,.56,.48),vec4(.75,.89,.97,.19),rain);}`,
  })
  const motes = isRain
    ? new T.LineSegments(geo, shader)
    : new T.Points(geo, shader)
  root.add(motes)
  return (t) => (shader.uniforms.t.value = t)
}
