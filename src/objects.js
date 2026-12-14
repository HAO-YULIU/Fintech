import * as T from 'three'
import { pi, group, box, tube, ball, wire, weld } from './lens.js'
import { tween } from './shots.js'
const black = 0x161619,
  iron = 0xc7c3af,
  red = 0xdc3324,
  white = 0xf5e7cc
export function dial(g, c, x, y, z, r, d, k = 0) {
  const m = tube(g, c, x, y, z, r, d, r, k, 40)
  m.rotation.x = pi / 2
  return m
}
export function cassette(parent) {
  // XY face, positive Z toward listener. Object units here are centimetres.
  const g = group(parent, 0, 0.807, 0)
  g.scale.setScalar(0.01)
  g.rotation.x = -1.47
  box(g, 0x721411, 0, 0, 0, 29, 16, 5, 0.98)
  box(g, red, 0, 0, 1.11, 28.98, 15.93, 3.4, 0.87)
  box(g, 0x912419, -0.25, 0.52, 2.8, 28.05, 13.97, 0.22, 0.2)
  box(g, 0xd73824, -0.25, 0.52, 2.96, 27.86, 13.78, 0.18, 0.2)
  for (let s of [-1, 1])
    for (let h of [-1, 1]) {
      dial(g, 0x49191b, 13.4 * s, 6.7 * h + 0.35, 3.1, 0.29, 0.03)
      dial(g, iron, 13.4 * s, 6.7 * h + 0.35, 3.14, 0.195, 0.05)
      box(
        g,
        black,
        13.4 * s,
        6.7 * h + 0.35,
        3.18,
        0.32,
        0.051,
        0.02,
      ).rotation.z = s * 0.5
    }
  for (let j = -10; j <= 10; j++) {
    let length = Math.sqrt(130 - j * j) * 0.66
    box(
      g,
      0x721a14,
      8.64,
      j * 0.472 + 0.36,
      3.08,
      length * 2,
      0.265,
      0.09,
      0.04,
    )
    box(g, black, 8.64, j * 0.472 + 0.4, 3.14, length * 1.97, 0.135, 0.04)
  }
  for (let s of [-1, 1])
    box(
      g,
      0xe7dbc3,
      10,
      -2,
      3.26 + (s + 1) * 0.019,
      1.23,
      6,
      0.038,
    ).rotation.z = s * 0.63
  const deck = group(g, -4.36, 0.62, 3.05)
  box(deck, black, 0, 0, 0, 16.28, 11.24, 0.65, 0.32)
  box(deck, 0x734c3d, 0, 0.08, 0.36, 15.63, 10.64, 0.21, 0.22)
  box(deck, 0x181716, 0, 0.08, 0.49, 15.29, 10.27, 0.13, 0.18)
  box(deck, white, 0, 0.62, 0.57, 14.49, 7.56, 0.19, 0.25)
  box(deck, 0xb84b2f, 0, 3.24, 0.69, 14.38, 1.56, 0.14)
  for (let i = 0; i < 3; i++)
    box(deck, 0xefc49a, 0, 2.96 + 0.28 * i, 0.81, 13.6, 0.07, 0.07)
  box(deck, black, 0, 0.12, 0.73, 12.42, 4.34, 0.17, 0.09)
  box(deck, 0x734735, 0, 0.12, 0.85, 5.81, 2.88, 0.14, 0.06)
  for (let i = -3; i <= 3; i++)
    box(deck, iron, i * 0.42, 0.15, 0.95, 0.045, i === 0 ? 1.48 : 0.59, 0.08)
  const hubs = [-1, 1].map((s) => {
    const h = group(deck, s * 3.55, 0.12, 0.94)
    dial(h, 0x241910, 0, 0, 0, 2.01, 0.15)
    dial(h, white, 0, 0, 0.13, 1.47, 0.15)
    dial(h, black, 0, 0, 0.24, 1.21, 0.14)
    for (let i = 0; i < 6; i++) {
      let a = (i * pi) / 3
      box(
        h,
        white,
        Math.sin(a) * 1.07,
        Math.cos(a) * 1.07,
        0.38,
        0.28,
        0.58,
        0.22,
      ).rotation.z = -a
      box(
        h,
        0xafa48b,
        Math.sin(a) * 0.44,
        Math.cos(a) * 0.44,
        0.35,
        0.21,
        0.37,
        0.2,
      ).rotation.z = -a - 0.17
    }
    dial(h, black, 0, 0, 0.45, 0.26, 0.34)
    weld(h)
    return h
  })
  for (let s of [-1, 1]) {
    dial(deck, iron, s * 6.23, -3.85, 0.7, 0.49, 0.14)
    dial(deck, black, s * 6.23, -3.85, 0.8, 0.31, 0.14)
  }
  const keys = []
  for (let i = 0; i < 6; i++) {
    const h = group(g, -9.8 + i * 3.71, -8.02, 0.36)
    box(h, black, 0, 0, 0, 3.57, 1.72, 2.92, 0.17)
    box(h, i === 0 ? 0xf04026 : 0xe9d9ba, 0, -0.3, 0, 3.28, 1.45, 2.98, 0.16)
    if (!i) dial(h, 0x6f1916, 0, -0.26, 1.52, 0.4, 0.085)
    else
      for (let j = 0; j < 2; j++)
        box(h, black, j * 0.38 - 0.2, -0.24, 1.51, 0.17, 0.6, 0.08)
    weld(h)
    keys.push(h)
  }
  const led = group(g, 11.8, 5.48, 3.23)
  dial(led, 0xffc2a3, 0, 0, 0, 0.34, 0.13, 1)
  wire(
    g,
    0x8e1d15,
    [
      [-9, 7, 0],
      [-9, 10.7, 0],
      [-8, 11.9, 0],
      [8, 11.9, 0],
      [9, 10.7, 0],
      [9, 7, 0],
    ],
    0.68,
  )
  weld(deck)
  weld(g)
  return {
    g,
    animate(t, n, u) {
      const push =
        n === 16 || n === 264 || n === 440
          ? tween(0.16, 0.27, u)
          : n === 14 || n === 15 || n === 262 || n === 263
            ? 0
            : 1
      keys[0].position.y = -8.02 + push * 0.84
      led.visible = push > 0.5 && t % 1.45 < 1.24
      hubs.forEach((m, i) => (m.rotation.z = -t * (i ? 2.48 : 1.91) * push))
    },
  }
}
export function phone(parent, bright = true) {
  const g = group(parent)
  box(g, 0x222225, 0, 0, 0, 0.081, 0.159, 0.011, 0.005)
  box(g, 0x868479, 0, 0, 0.004, 0.08, 0.158, 0.005, 0.002)
  box(g, 0x132227, 0, 0, 0.007, 0.078, 0.156, 0.003, 0.001)
  const panel = group(g, 0, 0, 0.009)
  box(panel, 0x6f9397, 0, 0, 0, 0.074, 0.151, 0.001, 0, 1)
  box(panel, black, 0, 0.072, 0.0006, 0.022, 0.005, 0.001)
  dial(panel, 0xd6c5a6, 0, 0.023, 0.001, 0.015, 0.001, 1)
  for (let s of [-1, 1])
    dial(
      panel,
      s > 0 ? 0x417e6d : red,
      0.021 * s,
      -0.051,
      0.001,
      0.011,
      0.001,
      1,
    )
  box(panel, white, 0, -0.007, 0.001, 0.033, 0.002, 0.001, 0, 1)
  weld(panel)
  weld(g)
  panel.visible = bright
  return { g, panel }
}
export function rabbit(parent) {
  const g = group(parent)
  ball(g, 0xc49c78, 0, 0.102, 0, 0.074, 0.09, 0.065)
  ball(g, 0xddbe95, 0, 0.214, 0, 0.101, 0.091, 0.08)
  for (const s of [-1, 1]) {
    ball(g, 0xe4c8a2, s * 0.055, 0.32, 0, 0.034, 0.099, 0.024).rotation.z =
      -s * 0.24
    ball(g, 0xbb8271, s * 0.055, 0.32, 0.012, 0.022, 0.077, 0.016).rotation.z =
      -s * 0.24
    ball(g, 0xe3c39c, 0.081 * s, 0.116, 0.013, 0.028, 0.063, 0.032).rotation.z =
      0.32 * s
    ball(g, 0xe3c39c, 0.048 * s, 0.042, 0.053, 0.047, 0.045, 0.069)
    box(g, 0x533124, -0.042, 0.222, 0.075, 0.025, 0.003, 0.004).rotation.z =
      s * 0.8
    ball(g, 0x814332, 0.022 * s, 0.147, 0.056, 0.03, 0.017, 0.019)
  }
  ball(g, 0x261914, 0.038, 0.222, 0.076, 0.011, 0.011, 0.01)
  ball(g, 0xd3b292, 0, 0.19, 0.069, 0.036, 0.026, 0.022)
  ball(g, 0x58352a, 0, 0.199, 0.09, 0.011, 0.006, 0.006)
  weld(g)
  return g
}
export function shadows(parent, x, y, z, w, d) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 a;void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 a;void main(){gl_FragColor=vec4(.025,.012,.013,.73*(1.-smoothstep(.11,.51,length(a-.5))));}',
    }),
  )
  m.rotation.x = -pi / 2
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function marker(parent) {
  const g = group(parent, 0.28, 0.766, -0.285)
  g.rotation.y = -0.32
  tube(g, 0x7a552d, 0, 0.012, 0, 0.073, 0.02, 0.08)
  tube(g, 0xc59c61, 0, 0.114, 0, 0.009, 0.197)
  box(g, 0xa47342, 0, 0.254, 0, 0.219, 0.26, 0.012, 0.005)
  box(g, 0xedcd91, 0, 0.254, 0.007, 0.211, 0.252, 0.005)
  box(g, 0x9c2416, 0, 0.254, 0.011, 0.193, 0.233, 0.004)
  for (const s of [-1, 1]) {
    dial(
      g,
      0xfad699,
      0,
      0.254 + s * 0.041,
      0.015,
      s === 1 ? 0.045 : 0.054,
      0.006,
    )
    dial(
      g,
      0x9c2416,
      0,
      0.254 + s * 0.041,
      0.02,
      s === 1 ? 0.028 : 0.036,
      0.006,
    )
  }
  for (let i = -1; i <= 1; i++)
    box(g, 0xfad699, i * 0.02, 0.354, 0.015, 0.011, 0.005, 0.004)
  weld(g)
  return g
}
// A physical paper print in the album. Both halves have separate UVs and pivots.
export function printHalves(root, n) {
  const halves = []
  const src =
    n >= 427 && n <= 430 ? 'students' : n === 394 ? 'heroine' : 'mother'
  for (let i = 0; i < 2; i++) {
    const g = group(root, 0, 0.78, 0)
    const pic = new T.TextureLoader().load('/media/' + src + '.webp')
    pic.repeat.set(src === 'students' ? 0.5 : 0.25, 1)
    pic.offset.x = i * pic.repeat.x
    const plane = new T.Mesh(
      new T.PlaneGeometry(0.083, 0.193),
      new T.MeshBasicMaterial({ map: pic }),
    )
    plane.position.set((i - 0.5) * 0.083, 0.002, 0)
    plane.rotation.x = -pi / 2
    g.add(plane)
    box(g, white, (i - 0.5) * 0.09, 0, 0, 0.09, 0.224, 0.003).rotation.x =
      -pi / 2
    halves.push(g)
  }
  return halves
}
