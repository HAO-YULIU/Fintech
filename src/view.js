import { tween } from './shots.js'
import {
  surfaces as fragmentShader,
  rainfall,
  cedar,
  incense,
} from './weather.js'
import { actor } from './cast.js'
import { lights } from './lens.js'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { layout } from './layout.js'
import { night } from './route.js'

const vertexShader = `
varying vec3 pos,norm,tint;
varying float mode;
attribute vec4 stain;
void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 norm=mat3(modelMatrix)*normal;tint=stain.rgb;mode=stain.a;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const raw = (c) => new T.Color(c).convertLinearToSRGB()
const PI = Math.PI
function surface(n, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = n
  draw(c.getContext('2d'), n)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
function glowTexture() {
  return surface(128, (a, n) => {
    const g = a.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [d, c] of [
      [0, '#ffffffe0'],
      [0.13, '#ffffff76'],
      [0.5, '#ffffff22'],
      [1, '#ffffff00'],
    ])
      g.addColorStop(d, c)
    a.fillStyle = g
    a.fillRect(0, 0, n, n)
  })
}
export class View {
  constructor(canvas) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.cam = new T.PerspectiveCamera(69, 1, 0.045, 94)
    this.cam.rotation.order = 'YXZ'
    const grain = new T.DataTexture(
      Uint8Array.from({ length: 128 * 128 }, () => Math.random() * 256),
      128,
      128,
      T.RedFormat,
    )
    grain.wrapS = grain.wrapT = T.RepeatWrapping
    grain.magFilter = grain.minFilter = T.LinearFilter
    grain.needsUpdate = true
    const patina = new T.TextureLoader().load('/media/patina.webp', () => {
      this.u.ready.value = 1
    })
    patina.anisotropy = 2
    this.u = Object.fromEntries(
      Object.entries({
        aim: new T.Vector3(),
        haze: new T.Color(),
        flash: 0,
        day: 0,
        time: 0,
        brightness: 1,
        grain,
        patina,
        ready: 0,
        dread: 0,
        cut: 30,
        weather: 0,
        bulbs: [],
      }).map(([k, value]) => [k, { value }]),
    )
    this.mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.u,
      side: T.DoubleSide,
    })
    this.quality = 1
    this.slow = 0
    this.glow = glowTexture()
    this.ghost = apparition()
    this.resize()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.cam.aspect = w / h
    this.cam.fov = w < h ? 82 : 66
    this.cam.updateProjectionMatrix()
    this.gl.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt(1120000 / (w * h))) *
        this.quality,
    )
    this.gl.setSize(w, h, false)
  }
  rebuild(zone, i) {
    if (this.zone === zone && this.dark === night(i)) return this.nav
    this.zone = zone
    this.dark = night(i)
    this.nav = layout(zone)
    if (this.scene) {
      this.scene.remove(this.ghost)
      this.scene.traverse((o) => {
        if (o.isMesh || o.isPoints || o.isLineSegments) o.geometry.dispose()
        if (o.material && o.material !== this.mat) {
          if (o.material.map !== this.glow) o.material.map?.dispose()
          o.material.dispose()
        }
      })
    }
    if (this.u.ao) this.u.ao.value.dispose()
    const ao = surface(768, (ctx, n) => {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, n, n)
      ctx.translate(n / 2, n / 2)
      ctx.scale(n / 48, n / 48)
      for (const o of this.nav.blocks) {
        ctx.fillStyle = o.kind === 'table' ? '#888' : '#444'
        ctx.shadowColor = '#090807bb'
        ctx.shadowBlur = 15
        ctx.shadowOffsetX = -5
        ctx.shadowOffsetY = 5
        if (o.kind === 'table') {
          ctx.beginPath()
          ctx.arc(o.x, o.z, 1.16, 0, 2 * Math.PI)
          ctx.fill()
          ctx.shadowBlur = 4
          ctx.shadowOffsetX = ctx.shadowOffsetY = 0
          for (let j = 0; j < 10; j++) {
            if (o.meta === 8 && j === 0) continue
            const a = (j * PI) / 5
            ctx.beginPath()
            ctx.arc(
              o.x + 1.32 * Math.sin(a),
              o.z + 1.32 * Math.cos(a),
              0.228,
              0,
              2 * PI,
            )
            ctx.fill()
          }
        } else ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
      }
    })
    ao.flipY = false
    ao.colorSpace = T.NoColorSpace
    this.u.ao = { value: ao }
    const scene = (this.scene = new T.Scene()),
      u = this.u,
      day = night(i) ? 0 : 1,
      out = ['court', 'tea'].includes(zone)
    scene.add(this.ghost)
    u.weather.value = +out
    u.day.value = day * (out ? 1 : 0.56)
    const sky = day ? (out ? 0x8b9997 : 0x666d63) : out ? 0x203238 : 0x10191a
    u.haze.value.copy(raw(sky))
    scene.background = new T.Color(sky)
    scene.fog = new T.FogExp2(sky, day ? 0.029 : 0.043)
    this.tracks = []
    this.fixtureGlows = []
    const lights = []
    u.bulbs.value = lights
    const chunks = []
    let seed = 39
    function rand() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    function piece(
      g,
      x,
      y,
      z,
      w,
      h,
      d,
      color,
      m = 0,
      rot = 0,
      tilt = 0,
      pitch = 0,
    ) {
      g.scale(w, h, d)
      g.rotateX(pitch)
      g.rotateZ(tilt)
      g.rotateY(rot)
      g.translate(x, y, z)
      const a = new Float32Array(g.attributes.position.count * 4),
        c = raw(color)
      for (let j = 0; j < a.length; j += 4) {
        a[j] = c.r
        a[j + 1] = c.g
        a[j + 2] = c.b
        a[j + 3] = m
      }
      g.setAttribute('stain', new T.BufferAttribute(a, 4))
      chunks.push(g)
      if (chunks.length > 550) batch()
    }
    const bowl = new T.CylinderGeometry(0.5, 0.255, 1, 16),
      B = new T.BoxGeometry(),
      C = new T.CylinderGeometry(0.5, 0.5, 1, 12),
      S = new T.SphereGeometry(0.5, 10, 7)
    const box = (...a) => piece(B.clone(), ...a),
      cyl = (...a) => piece(C.clone(), ...a),
      ball = (...a) => piece(S.clone(), ...a)
    const batch = () => {
      if (!chunks.length) return
      let g = mergeGeometries(chunks)
      scene.add(new T.Mesh(g, this.mat))
      chunks.length = 0
    }
    const light = (x, y, z, k, size = 2) => {
      if (lights.length < 10) lights.push(new T.Vector4(x, y, z, k))
      const gl = new T.Sprite(
        new T.SpriteMaterial({
          map: this.glow,
          color: k < 0 ? 0xb5fff3 : 0xff853c,
          opacity: day ? 0.28 : 0.55,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      )
      if (z === 0 && k < 0)
        this.fixtureGlows.push({ gl, x, base: gl.material.opacity })
      gl.position.set(x, y, z)
      gl.scale.setScalar(size)
      scene.add(gl)
    }
    const sign = (
      label,
      x,
      y,
      z,
      w,
      angle = 0,
      c = '#ead9ac',
      bg = '#321919',
    ) => {
      const h = w / Math.max(1.6, label.length * 0.91 + 0.5)
      const tex = surface(512, (a, n) => {
        a.fillStyle = bg
        a.fillRect(0, 0, n, n)
        a.strokeStyle = c
        a.lineWidth = 5
        a.strokeRect(9, 16, 494, 480)
        a.fillStyle = c
        a.font = 'bold 360px "Noto Serif CJK TC",serif'
        a.textAlign = 'center'
        a.textBaseline = 'middle'
        a.fillText(label, 256, 247, 434)
      })
      tex.anisotropy = 4
      const mesh = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: tex, color: day ? 0xffffff : 0xddd6c2 }),
      )
      mesh.position.set(x, y, z)
      mesh.rotation.y = angle
      scene.add(mesh)
    }
    function lamp(x, y, z, r = 0.4) {
      const red = 0xe63e14
      ball(x, y, z, 1.8 * r, 2.1 * r, 1.8 * r, red, 8)
      for (let j of [-1, 1])
        cyl(x, y + j * r, z, r * 0.88, r * 0.22, r * 0.88, 0xbd883c)
      for (let j of [-0.75, -0.42, 0, 0.42, 0.75])
        cyl(
          x,
          y + j * r,
          z,
          r * (1.84 - j * j),
          0.014,
          r * (1.84 - j * j),
          0xb01a10,
          1,
        )
      cyl(x, y - r * 1.49, z, 0.05, 0.75 * r, 0.05, 0xef9520, 1)
      for (let i = 0; i < 8; i++) {
        const a = i * PI * 0.25
        cyl(
          x + 0.036 * Math.cos(a),
          y - 1.57 * r,
          z + 0.036 * Math.sin(a),
          0.013,
          0.72 * r,
          0.013,
          0xc43a13,
        )
      }
      cyl(x, y + r * 1.44, z, 0.021, 0.68 * r, 0.021, 0x2f211a)
      light(x, y, z, 2, 3)
    }
    function roof(x, y, z, w, d, rot = 0) {
      box(x, y, z, w, 0.24, d, 0x511e11, 0, rot)
      box(x, y + 0.16, z, w + 0.08, 0.09, d + 0.08, 0xd39a51, 0, rot)
      for (let s of [-1, 1]) {
        let m = d * 0.25 * s
        box(
          x + m * Math.sin(rot),
          y + 0.64,
          z + m * Math.cos(rot),
          w,
          0.25,
          d * 0.54,
          0x393834,
          4,
          rot,
          0,
          s * 0.36,
        )
      }
      box(x, y + 1.23, z, w, 0.29, 0.34, 0x88402a, 0, rot)
      if (!rot)
        for (let side of [-1, 1]) {
          for (let j = 0; j < 7; j++) {
            box(
              x + side * (w / 2 - 1 + j * 0.24),
              y + 1.28 + j * j * 0.034,
              z,
              0.49,
              0.21,
              0.31,
              0xba6b35,
              0,
              0,
              side * j * 0.17,
            )
            box(
              x + side * (w / 2 - 1 + j * 0.24),
              y + 0.25 + j * j * 0.023,
              z + d * 0.49,
              0.46,
              0.13,
              0.28,
              0xb04b29,
              0,
              0,
              side * j * 0.12,
            )
          }
        }
    }
    function door(x, z, angle, label) {
      const v = (s, y, off, w, h, d, c, m = 4) =>
        box(
          x + s * Math.cos(angle) + off * Math.sin(angle),
          y,
          z - s * Math.sin(angle) + off * Math.cos(angle),
          w,
          h,
          d,
          c,
          m,
          angle,
        )
      v(0, 1.22, 0, 1.8, 2.44, 0.08, 0x351d19)
      for (let s of [-0.8, 0.8]) v(s, 1.23, 0.065, 0.11, 2.5, 0.13, 0x69372b)
      v(0, 2.45, 0.08, 1.82, 0.12, 0.18, 0x69372b)
      for (let j = -3; j <= 3; j++)
        v(j * 0.2, 1.65, 0.047, 0.12, 0.54, 0.02, 0x829389, 0)
      for (let y of [0.22, 1.19, 1.33, 1.97])
        v(0, y, 0.068, 1.48, 0.046, 0.04, 0x704834)
      for (let s of [-0.62, 0, 0.62])
        v(s, 0.7, 0.064, 0.05, 0.94, 0.035, 0x634332)
      v(0.53, 1, 0.083, 0.12, 0.257, 0.037, 0x997342, 0)
      ball(
        x + 0.53 * Math.cos(angle) + 0.15 * Math.sin(angle),
        1,
        z - 0.53 * Math.sin(angle) + 0.15 * Math.cos(angle),
        0.112,
        0.112,
        0.112,
        0xba995a,
      )
      v(-0.64, 1.08, 0.073, 0.08, 0.21, 0.03, 0x8d7662, 0)
      sign(
        label,
        x + 0.13 * Math.sin(angle),
        2.19,
        z + 0.13 * Math.cos(angle),
        1.15,
        angle,
      )
    }
    const { X, Z, blocks } = this.nav
    box(
      0,
      -0.09,
      0,
      2 * X + 2,
      0.18,
      Z * 2 + 2,
      zone === 'tea' ? 0x544d3b : zone === 'court' ? 0x928777 : 0xa69c83,
      zone === 'tea' ? 6 : 2,
    )
    if (!out) {
      box(0, 3.04, 0, 2 * X, 0.18, Z * 2, 0x7d8176, 5)
      for (let x = -X + 2; x < X; x += 5)
        box(x, 2.84, 0, 0.22, 0.24, Z * 2, 0x636458)
    }
    for (const o of blocks) {
      const { x, z, w, d, h, kind, meta } = o
      switch (kind) {
        case 'wall':
          box(x, h / 2, z, w, h, d, 0xb1af95, 5)
          box(x, 0.7, z, w + 0.02, 1.4, d + 0.02, 0x62867a, 3)
          box(x, 1.43, z, w + 0.04, 0.065, d + 0.04, 0x31463e)
          box(x, 0.08, z, w + 0.04, 0.16, d + 0.04, 0x413730)
          break
        case 'column':
          cyl(x, h / 2, z, w, h, w, 0xb22919)
          cyl(x, 0.26, z, w * 1.42, 0.51, w * 1.42, 0x514d48)
          for (let j of [0.55, h - 0.3, h - 0.1])
            cyl(x, j, z, w * 1.1, 0.095, w * 1.1, 0xe1a13b)
          break
        case 'wing': {
          let ang = d > w ? (-Math.sign(x) * PI) / 2 : 0
          box(x, h * 0.5, z, w, h, d, 0x8f6147, 4)
          const dx = Math.sin(ang),
            dz = Math.cos(ang)
          box(
            x + dx,
            h * 0.44,
            z + dz,
            d > w ? 0.09 : w,
            h * 0.8,
            d > w ? d : 0.1,
            0x60211a,
            4,
          )
          for (let s of [-3, -2.45, 2.45, 3])
            box(
              x + 1.07 * dx + s * dz,
              1.74,
              z + 1.07 * dz - s * dx,
              0.42,
              1.6,
              0.12,
              0xcb8744,
              1,
              ang,
            )
          door(x + 1.12 * dx, z + 1.12 * dz, ang, meta)
          roof(x + 1.1 * dx, 3.55, z + 1.1 * dz, Math.max(w, d) + 0.4, 5.8, ang)
          break
        }
        case 'temple':
          box(x, 2.3, z, w, 4.6, d, 0x461a12, 4)
          roof(x, 4.12, z + 1, w + 2, 7)
          roof(x, 5.74, z, 9.5, 4.3)
          for (let j = -6; j <= 6; j++) {
            box(j, 2, z + 2.1, 0.77, 3.9, 0.12, 0x8b271b, 4)
            for (let y of [0.72, 2.93])
              box(j, y, z + 2.2, 0.64, 0.72, 0.08, 0x4d2119)
            for (let y of [1.3, 1.85, 2.4])
              ball(j, y, z + 2.28, 0.12, 0.12, 0.1, 0xd8a854, 1)
          }
          box(0, 3.74, -9.5, 12, 0.7, 0.55, 0x7f2116)
          // Carved transoms under the eaves.
          for (let s of [-1, 1]) {
            for (let k = 0; k < 3; k++) {
              const x = s * (1.32 + k * 1.98)
              for (let j = -4; j <= 4; j++)
                box(x + j * 0.185, 3.14, -11.66, 0.032, 0.72, 0.036, 0xc18844)
              for (let y of [2.84, 3.13, 3.45])
                box(x, y, -11.63, 1.66, 0.033, 0.04, 0xcc8e42)
            }
            for (let x of [3.5, 6.1])
              for (let k = 0; k < 4; k++)
                box(
                  x * s,
                  3.39 + k * 0.166,
                  -9.4,
                  0.82 + k * 0.38,
                  0.12,
                  0.83 + 0.28 * k,
                  k % 2 ? 0x345145 : 0x92301a,
                )
          }
          for (let x = -7.8; x <= 7.8; x += 0.26)
            box(x, 4.02, -10.86, 0.11, 0.16, 3.7, 0x673023, 4)
          for (let j = -5; j <= 5; j++)
            box(j, 3.76, -9.19, 0.55, 0.46, 0.06, 0xb18242, 0, 0, PI / 4)
          sign('昭 安 宮', 0, 3.595, -9.03, 4.14)
          for (let k of [-5, -2.7, 2.7, 5]) lamp(k, 2.83, -9.1, 0.48)
          for (let j = 0; j < 3; j++)
            box(
              0,
              0.09 + j * 0.15,
              -11.5 - 0.17 * j,
              12,
              0.16,
              1.8 - 0.28 * j,
              0x706359,
              2,
            )
          break
        case 'incense':
          for (let s of [-0.56, 0.56])
            cyl(s, 0.67, z, 0.24, 0.8, 0.24, 0x58442b)
          ball(x, 1.19, z, 2.22, 1.13, 1.65, 0x9f753e)
          cyl(x, 1.54, z, 2.25, 0.13, 1.62, 0xe8aa4b)
          cyl(x, 1.63, z, 1.94, 0.06, 1.42, 0x7d6c59)
          for (let s of [-1, 1]) {
            ball(x + 1.08 * s, 1.52, z, 0.25, 0.5, 0.25, 0xad8440)
            ball(x + 1.16 * s, 1.8, z, 0.27, 0.21, 0.2, 0xc0903a)
          }
          for (let k = 0; k < 22; k++) {
            let a = rand() - 0.5
            let b = 1.9 + rand() * 0.24
            box(a, b, z, 0.019, 0.8, 0.019, 0xc87337)
            ball(a, b + 0.4, z, 0.04, 0.04, 0.04, 0xff471d, 1)
          }
          break
        case 'table':
          cyl(x, 0.83, z, 2.25, 0.16, 2.25, 0x951f17)
          cyl(x, 0.92, z, 1.17, 0.034, 1.17, 0x702318)
          cyl(x, 0.953, z, 0.61, 0.045, 0.61, 0xddd3ad)
          for (let j = 0; j < 5; j++)
            ball(
              x + 0.172 * Math.sin(j * 1.257),
              1.031,
              z + 0.172 * Math.cos(j * 1.257),
              0.165,
              0.145,
              0.165,
              j % 2 ? 0xd27e22 : 0xb43b1f,
            )
          cyl(x, 0.71, z, 2.23, 0.18, 2.23, 0x891810)
          for (let j = 0; j < 10; j++) {
            let a = (2 * PI * j) / 10,
              s = Math.sin(a),
              c = Math.cos(a)
            piece(
              bowl.clone(),
              x + s * 0.87,
              0.96,
              z + c * 0.87,
              0.23,
              0.1,
              0.23,
              0xefe5ce,
            )
            cyl(x + s * 0.87, 1.01, z + c * 0.87, 0.238, 0.019, 0.238, 0x364873)
            cyl(x + s * 0.87, 1.025, z + c * 0.87, 0.24, 0.018, 0.24, 0xe5dcca)
            cyl(
              x + s * 0.87,
              1.036,
              z + c * 0.87,
              0.204,
              0.007,
              0.204,
              0xa09886,
            )
            for (let t of [0.15, 0.173])
              box(
                x + s * 0.867 + c * t,
                0.923,
                z + c * 0.867 - s * t,
                0.011,
                0.012,
                0.293,
                0xb4874e,
                4,
                a,
              )
            cyl(
              x + s * 0.697 - c * 0.136,
              0.976,
              z + c * 0.697 + s * 0.136,
              0.083,
              0.12,
              0.083,
              0xdfd0ae,
            )
            cyl(
              x + s * 0.697 - c * 0.136,
              1.038,
              z + c * 0.697 + s * 0.136,
              0.074,
              0.005,
              0.074,
              0x703c1f,
            )
            if (meta === 8 && j === 0) continue
            const u = x + s * 1.32,
              v = z + c * 1.32
            cyl(u, 0.42, v, 0.51, 0.11, 0.51, 0xbd2819)
            for (const t of [-1, 1])
              for (const q of [-1, 1])
                box(
                  u + 0.149 * t,
                  0.205,
                  v + 0.131 * q,
                  0.062,
                  0.41,
                  0.061,
                  0x922117,
                  0,
                  0,
                  0.119 * t,
                  -0.105 * q,
                )
          }
          for (let j of [-1, 1])
            box(x + j * 0.64, 0.4, z, 0.11, 0.8, 0.92, 0x382b27)
          cyl(x, 1.054, z, 0.027, 0.223, 0.027, 0x8f6033)
          box(x, 1.315, z, 0.53, 0.337, 0.048, 0xe8d7b6)
          for (let a of [0, PI])
            sign(
              String(meta),
              x,
              1.315,
              z + 0.03 * Math.cos(a),
              0.53,
              a,
              '#a3221b',
              '#fff0d3',
            )
          if (meta === 8) {
            cyl(x + 1.6, 0.38, z, 0.45, 0.7, 0.45, 0xa6211a)
            cyl(x + 1.6, 0.23, z, 0.46, 0.08, 0.46, 0xf4e4cb)
          }
          break
        case 'files':
          box(x, 0.43, z, w, 0.82, d, 0x6b442c, 4)
          box(x, 0.87, z, w + 0.1, 0.1, d + 0.1, 0x936036, 4)
          for (let j = 0; j < 5; j++)
            box(
              x + rand() * 0.4 - 0.2,
              0.94 + j * 0.019,
              z + rand() * 0.32,
              0.54,
              0.015,
              0.35,
              0xefe4cf,
              0,
              rand(),
            )
          if (zone === 'home') cyl(x, 1.05, z - 0.4, 0.38, 0.2, 0.38, 0xefe8d4)
          break
        case 'shelf':
          box(x, h * 0.5, z, w, h, d, 0x512d1b, 4)
          for (let s of [-1, 1]) {
            box(
              x + s * w * 0.25,
              h * 0.5,
              z,
              w * 0.47,
              h * 0.94,
              d + 0.05,
              0x794727,
              4,
            )
            for (let a of [-1, 1])
              box(
                x + s * 0.12,
                h * 0.5,
                z + a * (d * 0.5 + 0.075),
                0.07,
                0.28,
                0.08,
                0xc4934e,
              )
          }
          break
        case 'bed':
          box(x, 0.24, z, w, 0.45, d, 0x492a20, 4)
          box(x, 0.54, z, w, 0.2, d, 0xede1ca)
          box(x, 0.7, z - 0.27, w * 0.98, 0.14, d * 0.54, 0x9d615a)
          break
        case 'water':
          box(x, h / 2, z, w, h, d, 0xb1bbb8)
          box(x, 1, z + 0.33, 0.65, 0.6, 0.1, 0x344343)
          for (let j of [-1, 1])
            box(
              x + 0.15 * j,
              1.16,
              z + 0.41,
              0.09,
              0.12,
              0.1,
              j === 1 ? 0x247bc9 : 0xd02119,
              1,
            )
          break
        case 'bars':
          for (let j = -6; j <= 6; j++)
            box(x, 1.5, j * 0.31, 0.08, 3, 0.065, 0x42534b)
          for (let j of [0.3, 1.2, 2.55]) box(x, j, 0, 0.1, 0.07, 4, 0x354e44)
          box(x - 0.11, 1, 0, 0.2, 0.3, 0.23, 0xb99354)
          break
        case 'hedge':
          box(x, 0.5, z, w, 0.93, d, 0x19391a, 7)
          for (let j = 0; j < w * 5; j++)
            ball(
              x + (rand() - 0.5) * w,
              1 + rand() * 0.3,
              z + (rand() - 0.5) * d,
              1.5,
              0.81,
              1.15,
              rand() > 0.42 ? 0x4e6c32 : 0x314b24,
              7,
            )
          break
        case 'hut':
          box(x, 1.7, z, w, 3.4, d, 0x524e38, 4)
          box(x, 3.56, z, w + 1, 0.2, d + 1, 0x342a24)
          door(0, -17.4, 0, '管理室')
          for (let a of [-3, 3]) {
            box(a, 1.9, -17.41, 1.83, 1.33, 0.05, 0xffc05f, 1)
            for (let j = -2; j <= 2; j++)
              box(a + j * 0.32, 1.9, -17.37, 0.05, 1.4, 0.05, 0x422814)
            light(a, 1.9, -17, 5, 5)
          }
          break
        case 'sign':
          box(x, 1.1, z, 0.22, 2.2, 3, 0x4c3325)
          sign(meta, x + 0.14, 1.64, z, 2.2, PI / 2)
          break
      }
    }

    if (out) {
      for (let j = 0; j < 132; j++) {
        const a = ((j + rand()) * Math.PI * 2) / 132,
          k = 1.25 + rand() * 0.79
        const x = Math.sin(a) * X * k,
          z = Math.cos(a) * Z * k
        if (Math.abs(x) < X + 1 && Math.abs(z) < Z + 1) continue
        const h = 7 + rand() * 8 + 3 * Math.sin(a * 5),
          r = h * (0.125 + rand() * 0.12)
        cyl(x, h * 0.34, z, 0.25, h * 0.74, 0.25, 0x28231d, 4)
        piece(
          cedar(T, rand),
          x,
          -0.8,
          z,
          r,
          h,
          r,
          rand() > 0.5 ? 0x233a30 : 0x182f26,
          7,
        )
      }
      for (let s of [-1, 1]) {
        box(s * (X - 0.15), 0.48, 0, 0.22, 0.98, Z * 2, 0x564e40, 2)
        box(0, 0.48, s * (Z - 0.15), X * 2, 0.98, 0.24, 0x564e40, 2)
      }
      if (zone === 'court') {
        for (let s of [-1, 1]) {
          box(5.8 * s, 4.1, 0, 0.027, 0.027, 18, 0x242221)
          lamp(12 * s, 2.57, 6)
          lamp(12 * s, 2.57, -6)
          lamp(2.1 * s, 3.11, 14.6)
          for (let j = 0; j < 13; j++)
            box(
              s * (7.7 + j * 0.29),
              3.71,
              3,
              0.3,
              0.09,
              21,
              j % 2 ? 0xc69e7c : 0x8a2c28,
              0,
              0,
              -s * 0.19,
            )
          for (let j = -1; j <= 1; j++) {
            box(s * 7.71, 1.81, 3 + j * 9, 0.07, 3.62, 0.07, 0x726149)
            box(s * 9.5, 3.58, 3 + j * 9, 3.66, 0.08, 0.1, 0x433325)
          }
          for (let j = -4; j <= 4; j++)
            ball(5.8 * s, 4.07, j * 2, 0.135, 0.19, 0.135, 0xffd181, 1)
        }
        roof(0, 4.35, 15, 8, 3)
        sign('杉 仔 坪', 0, 3.85, 14.42, 3.5, PI)
        box(11.5, 1, -13.75, 3, 2, 0.7, 0x502919, 4)
      } else {
        for (let s of [-1, 1])
          for (let i = 0; i < 19; i++) {
            const z = -16 + i * 1.8,
              x = s * 14 + rand() * 2
            cyl(x, 4, z, 0.18, 9, 0.18, 0x253825, 0, 0, (rand() - 0.5) * 0.4)
            piece(
              cedar(T, rand),
              x,
              1.8,
              z,
              1.62,
              6 + rand() * 4,
              2,
              0x1d3927,
              7,
            )
          }
        for (let j = 0; j < 8; j++)
          box(5.7, 0.025, 10 - j * 0.45, 2, 0.065, 0.39, 0x80644b, 4)
      }
    } else {
      if (zone === 'old' || zone === 'inn') {
        // Plumbing, conduit and hanging brackets stay above player height.
        for (const z of [-1.79, -1.64, 1.74]) {
          const r = z > 0 ? 0.072 : 0.108
          cyl(
            0,
            2.616,
            z,
            r,
            X * 2,
            r,
            z > 0 ? 0x854434 : 0x586058,
            0,
            0,
            PI / 2,
          )
          for (let x = -X + 1; x < X; x += 2.55) {
            cyl(
              x,
              2.616,
              z,
              r + 0.026,
              0.087,
              r + 0.026,
              0x302f29,
              0,
              0,
              PI / 2,
            )
            box(x, 2.738, z, 0.033, 0.34, 0.034, 0x494842)
          }
        }
        for (const x of [-13, -4.1, 6.36, 11.6]) {
          box(x, 1.79, 1.845, 0.54, 0.74, 0.09, 0x404b47)
          box(x, 1.8, 1.794, 0.486, 0.68, 0.02, 0x75837b)
          for (let j = 0; j < 5; j++)
            box(x, 1.97 + j * 0.037, 1.776, 0.31, 0.014, 0.03, 0x323831)
          box(x, 2.39, 1.845, 0.029, 0.49, 0.05, 0x392f2b)
          ball(x + 0.155, 1.75, 1.764, 0.036, 0.036, 0.036, 0xff4422, 1)
        }
      }
      const start = zone === 'home' ? -4 : -12
      for (let x = start; x < X; x += 6) {
        box(x, 2.815, 0, 1.81, 0.13, 0.363, 0x39403a)
        for (const z of [-0.089, 0.089])
          cyl(x, 2.723, z, 0.056, 1.61, 0.056, 0xc5d8d3, 1, 0, PI / 2)
        for (const s of [-1, 1])
          box(x + s * 0.82, 2.751, 0, 0.093, 0.142, 0.337, 0x686b5f)
        light(x, 2.64, 0, zone === 'home' ? 2.8 : -2.6, 2.8)
      }
      if (zone === 'inn') {
        for (let [x, num, z] of [
          [-12.6, 201, -1.8],
          [-1, 203, -1.8],
          [4, 205, -1.8],
          [-7, 206, 1.8],
          [1, 207, 1.8],
          [8, 208, 1.8],
        ])
          door(x, z, z < 0 ? 0 : PI, String(num))
        for (const s of [-1, 1]) {
          box(-7 + s * 1.23, 1.33, -1.925, 0.103, 2.66, 0.255, 0x683528, 4)
          box(-7 + s * 1.56, 1.48, -1.883, 0.145, 0.237, 0.047, 0xbaad92)
          box(-7 + s * 1.56, 1.48, -1.85, 0.06, 0.09, 0.045, 0x817464)
        }
        box(-7, 2.644, -1.925, 2.55, 0.183, 0.248, 0x592b1c, 4)
        sign('202', -7, 2.38, -1.738, 1.16)
        door(-14.8, 0, PI / 2, '往廟埕')
        box(-7, 1.87, -8.57, 4, 1.9, 0.05, 0x536b6d)
        const texture = new T.TextureLoader().load('/media/window.webp')
        texture.colorSpace = T.SRGBColorSpace
        const wall = new T.Mesh(
          new T.PlaneGeometry(4, 2.1),
          new T.MeshBasicMaterial({
            map: texture,
            color: day ? 0xffffff : 0x6b8595,
          }),
        )
        wall.position.set(-7, 1.88, -8.48)
        scene.add(wall)
        light(-7, 2.5, -6, -3)
        // Seven different, alternating wet footprints. Each is a small
        // ground decal so a player's torch and angle reveal the same trail.
        for (let j = 0; j < 7; j++) {
          const side = j % 2 ? 1 : -1
          const tex = surface(128, (ctx) => {
            ctx.fillStyle = '#101918d9'
            const mark = (x, y, w, h) => {
              ctx.beginPath()
              ctx.ellipse(x, y, w, h, 0, 0, PI * 2)
              ctx.fill()
            }
            mark(27, 64, 17, 14)
            mark(52, 64 + side * 9, 26, 7)
            mark(77, 64, 19, 20)
            for (let k = 0; k < 5; k++)
              mark(
                104 - k * 2,
                64 + side * (k - 2) * 8,
                7 - k * 0.64,
                5 - k * 0.38,
              )
            for (let n = 0; n < 40; n++)
              mark(
                rand() * 128,
                32 + rand() * 64,
                0.3 + rand() * 1.8,
                0.3 + rand() * 1.2,
              )
          })
          const mark = new T.Mesh(
            new T.PlaneGeometry(0.41, 0.4),
            new T.MeshBasicMaterial({
              map: tex,
              transparent: true,
              depthWrite: false,
              opacity: 0.9,
            }),
          )
          mark.rotation.set(-PI / 2, 0, (rand() - 0.5) * 0.19)
          mark.position.set(
            9 + 0.55 * j,
            0.008,
            -0.44 + 0.107 * j + 0.093 * side,
          )
          scene.add(mark)
          this.tracks.push(mark)
        }
        for (let z of [-0.21, 0.22])
          box(14.6, 0.07, z, 0.42, 0.13, 0.22, 0xcd2622)
      } else if (zone === 'old') {
        for (let [x, s] of [
          [-8, '舊辦公室'],
          [6, '備品間'],
        ])
          sign(s, x, 2.57, -1.79, 2)
        door(-16.8, 0, PI / 2, '往膳房')
        box(14, 0.22, 0, 0.46, 0.37, 0.74, 0x262528)
        ball(13.75, 0.28, 0, 0.1, 0.1, 0.1, 0xff2005, 1)
        sign('19:42', 1, 2, 1.87, 1.46, PI, '#ff4522', '#180606')
        light(-7, 2.2, -6, 4)
        light(6, 2.3, -6, -3)
        for (let x of [-8, 2, 10]) light(x, 2.45, 6, -1.9)
        for (let s of [-1, 1])
          ball(-7 + s * 0.21, 0.84, 7, 0.2, 0.07, 0.23, 0xef7450)
        box(2, 0.19, 6.97, 0.45, 0.29, 0.24, 0xdf3120)
        box(10, 0.13, 6.96, 0.23, 0.13, 0.2, 0xbfa672)
      } else {
        door(0, -6.7, 0, '後門')
        door(-3, 6.7, PI, '回廟埕')
        light(-4, 2.45, 1, 3)
        light(4, 2.5, -3, 3)
        lamp(-4, 2.4, 1, 0.29)
        sign('民國九十九年', 5, 1.8, -6.7, 2)
      }
    }
    while (lights.length < 10) lights.push(new T.Vector4(0, -1, 0, 0))
    batch()
    this.smoke = zone === 'court' ? incense(T, scene, this.glow) : null
    this.rain = out ? rainfall(T, scene, X, Z, rand) : null
    return this.nav
  }
  // Render the same skeletal actor alone for the strike. Keep the player's
  // camera, navigation transform and collision radius entirely independent.
  contact(u, options) {
    const ga = this.ghost,
      rig = ga.userData.rig
    ga.visible = true
    ga.position.set(0, 0, 0)
    ga.rotation.set(0, 0, 0)
    const attack = tween(0, 0.26, u),
      release = tween(0.72, 1, u)
    rig.pose(2.4 + u * 0.62, attack, 315, 'hunt', false, 0)
    rig.head.rotation.set(
      -0.2 + 0.08 * attack,
      0,
      0.48 - 0.65 * attack + 0.13 * release,
    )
    const focus = rig.head.localToWorld(new T.Vector3(0, 0.012, 0.103))
    const cam = (this.strikeCam ??= new T.PerspectiveCamera(51, 1, 0.014, 4))
    cam.aspect = this.cam.aspect
    cam.updateProjectionMatrix()
    const range =
      (0.71 - 0.488 * attack + 0.06 * release) / Math.min(1, cam.aspect * 1.25)
    cam.position
      .copy(focus)
      .add(new T.Vector3(0.067 * (1 - attack), 0.02, range))
    cam.lookAt(focus)
    if (options.bob) cam.rotateZ(0.059 * Math.sin(24 * u) * (1 - u))
    lights.key.value.copy(focus).add(new T.Vector3(-0.22, -0.088, 0.29))
    lights.haze.value.setRGB(0, 0, 0)
    lights.sun.value = -0.11
    lights.storm.value = 0
    lights.clock.value = u
    lights.power.value =
      options.light * (0.48 + 0.59 * attack) * (1 - 0.91 * release)
    this.gl.render(ga, cam)
  }
  draw(p, g, options, t, dt, bob, torch, effect = null) {
    if (dt > 0.042) this.slow++
    else this.slow = Math.max(0, this.slow - 1)
    if (this.slow > 12 && this.quality > 0.61) {
      this.quality *= 0.8
      this.slow = 0
      this.resize()
    }
    this.cam.position.set(p.x, 1.57 + bob, p.z)
    const kick = options.bob ? effect?.kick || 0 : 0
    this.cam.rotation.set(p.pitch - 0.035 * kick, -p.yaw, 0.049 * kick, 'YXZ')
    const danger =
      g && !g.style && g.immune <= 0
        ? 1 - tween(1, 7, Math.hypot(p.x - g.x, p.z - g.z))
        : 0
    this.u.dread.value = effect?.shade ?? (options.soft ? 0.17 : 0.45) * danger
    this.cam.getWorldDirection(this.u.aim.value)
    const cut = options.soft ? 30 : (g?.cut ?? 30)
    this.u.cut.value = cut
    for (const { gl, x, base } of this.fixtureGlows)
      gl.material.opacity =
        base * tween(x - 0.34, x + 0.34, cut) * (1 - this.u.dread.value)
    this.u.flash.value = torch ? 1 : 0
    this.u.time.value = t
    this.u.brightness.value = options.light
    for (let i = 0; i < this.tracks.length; i++)
      this.tracks[i].visible = i < (effect?.tracks ?? 7)
    this.rain?.(dt)
    this.smoke?.(t)
    const ga = this.ghost
    ga.visible = !!g
    if (g) {
      const ceiling = g.style === 'ceiling'
      const watching =
        g.style === 'watch' || g.style === 'pass' || g.delay > 0 || g.immune > 0
      const distance = Math.hypot(p.x - g.x, p.z - g.z)
      const reach = g.surge ?? (watching ? 0 : 1 - tween(1.12, 3.1, distance))
      const age = g.age ?? t
      const rig = ga.userData.rig
      ga.position.set(g.x, ceiling ? 2.92 : 0, g.z)
      ga.rotation.set(
        0,
        Math.atan2(p.x - g.x, p.z - g.z),
        ceiling ? Math.PI : 0,
        'YXZ',
      )
      lights.key.value.copy(this.cam.position)
      lights.key.value.y -= 0.29
      lights.power.value = (torch ? 1.6 : 0.64) + 0.44 * reach
      lights.sun.value = -0.08
      lights.haze.value.setRGB(0.053, 0.078, 0.091)
      lights.storm.value = 0
      lights.clock.value = t
      if (watching || g.style) {
        const lift = tween(0.55, 1.03, age)
        rig.pose(
          2.51 + age * 0.21,
          reach,
          315,
          reach > 0 ? 'hunt' : 'listen',
          false,
          0,
        )
        rig.head.rotation.set(
          0.46 - 0.76 * lift,
          -0.16 + 0.14 * lift,
          -0.53 + 0.89 * lift - 0.44 * reach,
        )
        if (g.style === 'pass') rig.chest.rotation.y = 0.63
      } else {
        rig.pose(t, reach, 315, 'hunt', false, 0)
        rig.chest.rotation.x += 0.17 * (1 - reach)
        rig.head.rotation.z +=
          0.22 * Math.tanh(Math.sin(t * 3.15) * 5) * (1 - reach)
      }
    }
    this.gl.render(this.scene, this.cam)
  }
}
function apparition() {
  const body = new T.Group()
  body.userData.rig = actor(body, '女人', 0)
  return body
}
