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
const fragmentShader = `
varying vec3 pos,norm,tint;
varying float mode;
uniform vec3 aim,haze;
uniform float flash,day,time,brightness;
uniform sampler2D grain,ao;
uniform vec4 bulbs[10];
float noise(vec2 q){return texture2D(grain,q).r;}
void main(){
 vec3 ray=pos-cameraPosition; float d=length(ray); vec3 rd=ray/max(.01,d);
 vec3 N=normalize(norm);
 vec2 uv=abs(N.y)>.55?pos.xz:vec2(abs(N.x)>.5?pos.z:pos.x,pos.y);
 float moss=noise(uv*.034)*.35+noise(uv*.17)*.22+noise(uv*.7)*.13;
 vec3 base=tint*(.69+moss);
 if(mode>1.5&&mode<3.5){
  vec2 f=fract(uv*(mode>2.5?vec2(3.6,4.5):vec2(1.12,1.52)));
  float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
  base*=mix(.51,1.,smoothstep(0.,.024,edge));
  base*=.79+.27*noise(floor(uv*1.14)*.126);
 }
 if(mode>3.5&&mode<4.5)base*=.72+.34*noise(vec2(uv.x*.66,uv.y*.022));
 vec3 light=mix(vec3(.22,.29,.32),vec3(.74,.81,.84),day)*(.65+.35*N.y);
 light+=max(dot(N,normalize(vec3(.3,.68,-.45))),0.)*vec3(.42,.40,.32)*(.2+day*.8);
 float glint=0.;
 for(int i=0;i<10;i++){
  vec3 v=bulbs[i].xyz-pos; float w=bulbs[i].w;
  float b=abs(w)/(.45+dot(v,v));
  float l=max(0.,dot(normalize(v),N));
  vec3 col=w<0.?vec3(.64,.87,.83):vec3(1.,.49,.21);
  light+=col*b*(.21+l);
  glint+=b*pow(max(dot(reflect(rd,N),normalize(v)),.0),18.);
 }
 float beam=dot(rd,aim);
 light+=vec3(.99,.97,.84)*flash*(.5+.5*max(dot(N,-rd),0.))*(smoothstep(.78,.98,beam)+.45*smoothstep(.934,.99,beam))/(.66+.022*d*d);
 if(mode<.5||mode>1.5)light*=smoothstep(-.41,.15,pos.y)*.27+.77;
 if(pos.y<.04)light*=mix(.31,1.,texture2D(ao,pos.xz/48.+.5).r);
 vec3 c=base*light;
 if(mode>1.5&&mode<2.5)c+=vec3(.9,.49,.26)*glint*(.26+moss)+haze*pow(1.-abs(rd.y),5.)*.46*moss;
 if(mode>.5&&mode<1.5)c=base*(1.13+.02*sin(time*8.));
 float fog=1.-exp(-d*d*mix(.00145,.00068,day));
 c=mix(c,haze,fog);
 gl_FragColor=vec4(c*brightness,1.);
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
    this.u = Object.fromEntries(
      Object.entries({
        aim: new T.Vector3(),
        haze: new T.Color(),
        flash: 0,
        day: 0,
        time: 0,
        brightness: 1,
        grain,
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
        if (o.isMesh || o.isPoints) o.geometry.dispose()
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
    u.day.value = day * (out ? 1 : 0.56)
    const sky = day ? (out ? 0x94a5a0 : 0x666d63) : out ? 0x16252a : 0x0e1718
    u.haze.value.copy(raw(sky))
    scene.background = new T.Color(sky)
    scene.fog = new T.FogExp2(sky, day ? 0.029 : 0.043)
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
    const B = new T.BoxGeometry(),
      C = new T.CylinderGeometry(0.5, 0.5, 1, 12),
      S = new T.SphereGeometry(0.5, 10, 7),
      F = new T.ConeGeometry(0.5, 1, 7)
    const box = (...a) => piece(B.clone(), ...a),
      cyl = (...a) => piece(C.clone(), ...a),
      ball = (...a) => piece(S.clone(), ...a),
      cone = (...a) => piece(F.clone(), ...a)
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
      const red = 0xf53a16
      ball(x, y, z, 1.8 * r, 2.1 * r, 1.8 * r, red, 1)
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
        v(j * 0.2, 1.65, 0.047, 0.12, 0.54, 0.02, 0x829389)
      v(0.5, 1, 0.1, 0.12, 0.12, 0.15, 0xe2aa50, 1)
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
      zone === 'tea' ? 0 : 2,
    )
    if (!out) {
      box(0, 3.04, 0, 2 * X, 0.18, Z * 2, 0x7d8176)
      for (let x = -X + 2; x < X; x += 5)
        box(x, 2.84, 0, 0.22, 0.24, Z * 2, 0x636458)
    }
    for (const o of blocks) {
      const { x, z, w, d, h, kind, meta } = o
      switch (kind) {
        case 'wall':
          box(x, h / 2, z, w, h, d, 0xb1af95)
          box(x, 0.7, z, w + 0.02, 1.4, d + 0.02, 0x6f9382, 3)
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
          for (let j = -5; j <= 5; j++)
            box(j, 3.76, -9.19, 0.55, 0.46, 0.06, 0xb18242, 0, 0, PI / 4)
          sign('昭 安 宮', 0, 3.75, -9.05, 4.3)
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
          for (let k = 0; k < 22; k++) {
            let a = rand() - 0.5
            let b = 1.9 + rand() * 0.24
            box(a, b, z, 0.019, 0.8, 0.019, 0xc87337)
            ball(a, b + 0.4, z, 0.04, 0.04, 0.04, 0xff471d, 1)
          }
          break
        case 'table':
          cyl(x, 0.83, z, 2.25, 0.16, 2.25, 0xb32117)
          cyl(x, 0.71, z, 2.23, 0.18, 2.23, 0x891810)
          for (let j = 0; j < 10; j++) {
            let a = (2 * PI * j) / 10,
              s = Math.sin(a),
              c = Math.cos(a)
            cyl(x + s * 0.87, 0.96, z + c * 0.87, 0.23, 0.1, 0.23, 0xefe5ce)
            cyl(x + s * 0.87, 1.02, z + c * 0.87, 0.24, 0.035, 0.24, 0xffffff)
            if (meta === 8 && j === 0) continue
            const u = x + s * 1.32,
              v = z + c * 1.32
            cyl(u, 0.42, v, 0.51, 0.11, 0.51, 0xbd2819)
            for (const t of [-1, 1])
              box(u + 0.167 * t, 0.205, v, 0.064, 0.41, 0.29, 0x922117)
          }
          for (let j of [-1, 1])
            box(x + j * 0.64, 0.4, z, 0.11, 0.8, 0.92, 0x382b27)
          for (let a of [0, PI])
            sign(
              String(meta),
              x,
              1.15,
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
          box(x, 0.5, z, w, 0.93, d, 0x19391a)
          for (let j = 0; j < w * 5; j++)
            ball(
              x + (rand() - 0.5) * w,
              1 + rand() * 0.3,
              z + (rand() - 0.5) * d,
              1.5,
              0.81,
              1.15,
              rand() > 0.42 ? 0x4e6c32 : 0x314b24,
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
      for (let j = 0; j < 120; j++) {
        let a = rand() * PI * 2,
          k = 1 + rand() * 0.68,
          x = Math.sin(a) * X * 1.55 * k,
          z = Math.cos(a) * Z * 1.62 * k,
          h = 6 + rand() * 16
        cyl(x, h * 0.4, z, 0.42, h, 0.42, 0x29261c)
        for (let k = 0; k < 3; k++)
          ball(
            x + (rand() - 0.5) * 3,
            h * (0.6 + k * 0.14),
            z,
            4 + rand() * 3,
            4 + rand() * 5,
            5,
            rand() > 0.5 ? 0x253e33 : 0x172f26,
          )
      }
      for (let j = 0; j < 20; j++)
        cone(
          41 * Math.cos(j * 0.314),
          0,
          41 * Math.sin(j * 0.314),
          34,
          22 + 32 * rand(),
          30,
          0x30443a,
        )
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
            cone(x, 7, z, 3.22, 6, 4, 0x1d3927)
          }
        for (let j = 0; j < 8; j++)
          box(5.7, 0.025, 10 - j * 0.45, 2, 0.065, 0.39, 0x80644b, 4)
      }
    } else {
      const start = zone === 'home' ? -4 : -12
      for (let x = start; x < X; x += 6) {
        box(x, 2.75, 0, 1.7, 0.07, 0.26, 0xc5d8d3, 1)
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
        sign('202', -7, 2.53, -1.78, 1.44)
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
        for (let x of [9, 10, 11, 12])
          ball(x, 0.02, 0.22 * (x % 2), 0.25, 0.02, 0.12, 0x342a24)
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
    this.rain = null
    if (out) {
      const g = new T.BufferGeometry(),
        p = new Float32Array(1500 * 3)
      for (let j = 0; j < p.length; j += 3) {
        p[j] = (rand() - 0.5) * 2 * X
        p[j + 1] = rand() * 10
        p[j + 2] = (rand() - 0.5) * Z * 2
      }
      g.setAttribute('position', new T.BufferAttribute(p, 3))
      this.rain = new T.Points(
        g,
        new T.PointsMaterial({
          color: 0xbed5d6,
          size: 0.034,
          transparent: true,
          opacity: 0.46,
          depthWrite: false,
        }),
      )
      scene.add(this.rain)
    }
    return this.nav
  }
  draw(p, g, options, t, dt, bob, torch) {
    if (dt > 0.042) this.slow++
    else this.slow = Math.max(0, this.slow - 1)
    if (this.slow > 12 && this.quality > 0.61) {
      this.quality *= 0.8
      this.slow = 0
      this.resize()
    }
    this.cam.position.set(p.x, 1.57 + bob, p.z)
    this.cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    this.cam.getWorldDirection(this.u.aim.value)
    this.u.flash.value = torch ? 1 : 0
    this.u.time.value = t
    this.u.brightness.value = options.light
    if (this.rain) {
      const a = this.rain.geometry.attributes.position
      for (let i = 1; i < a.array.length; i += 3)
        a.array[i] = (a.array[i] + 10 - 8 * dt) % 10
      a.needsUpdate = true
    }
    const ga = this.ghost
    ga.visible = !!g
    if (g) {
      ga.position.set(g.x, 0.04 * Math.sin(t * 14), g.z)
      ga.rotation.y = Math.atan2(p.x - g.x, p.z - g.z)
      ga.userData.head.rotation.z = 0.38 + 0.09 * Math.sin(t * 6)
      ga.userData.arm.rotation.x = -0.6 - 0.67 * Math.sin(t * 9)
      ga.children[0].rotation.x = 0.42 * Math.sin(t * 12)
      ga.children[1].rotation.x = -0.42 * Math.sin(t * 12)
    }
    this.gl.render(this.scene, this.cam)
  }
}
function apparition() {
  const body = new T.Group()
  function limb(parent, x, y, z, w, h, d, c, rz = 0) {
    const a = new T.Mesh(
      new T.SphereGeometry(1, 14, 10),
      new T.MeshBasicMaterial({ color: c }),
    )
    a.scale.set(w, h, d)
    a.position.set(x, y, z)
    a.rotation.z = rz
    parent.add(a)
    return a
  }
  const skin = 0x8c9283,
    hair = 0x100e10
  for (let s of [-1, 1])
    limb(body, s * 0.112, 0.42, 0, 0.13, 0.52, 0.14, 0x211e1a)
  limb(body, 0, 1.04, 0, 0.29, 0.47, 0.18, 0x9a998b, -0.17)
  limb(body, 0, 1.36, 0, 0.37, 0.125, 0.158, 0x949183, -0.31)
  limb(body, 0.33, 1.05, 0.05, 0.079, 0.37, 0.088, skin, 0.05)
  const arm = new T.Group()
  body.add(arm)
  arm.position.set(-0.29, 1.38, 0.09)
  limb(arm, 0, -0.33, 0.05, 0.081, 0.39, 0.075, skin)
  for (let i = 0; i < 5; i++)
    limb(
      arm,
      (i - 2) * 0.025,
      -0.74,
      0.08,
      0.014,
      0.121,
      0.024,
      0x8f9786,
      0.12 * (i - 2),
    )
  const head = new T.Group()
  body.add(head)
  head.position.set(0.13, 1.6, 0.12)
  limb(head, 0, 0.03, -0.06, 0.219, 0.295, 0.202, hair)
  limb(head, 0, -0.02, 0, 0.17, 0.243, 0.181, 0xb6b2a1)
  for (let s of [-1, 1]) {
    limb(head, s * 0.069, 0.006, 0.163, 0.052, 0.032, 0.015, 0x281f20, s * 0.22)
    limb(head, s * 0.069, 0.003, 0.176, 0.028, 0.012, 0.012, 0x777660)
    limb(head, s * 0.067, 0.002, 0.186, 0.012, 0.014, 0.004, 0x0b0a09)
    limb(head, s * 0.065, 0.006, 0.191, 0.004, 0.004, 0.003, 0xffffff)
    for (let j = 0; j < 9; j++)
      limb(
        head,
        (0.12 + j * 0.011) * s,
        -0.19,
        0.14 - j * 0.02,
        0.022,
        0.36 + (j % 3) * 0.08,
        0.044,
        0.12 * s,
      )
  }
  limb(head, 0, -0.046, 0.171, 0.019, 0.05, 0.022, skin)
  limb(head, 0, -0.133, 0.16, 0.049, 0.059, 0.013, 0x311513)
  limb(head, 0, -0.132, 0.17, 0.039, 0.049, 0.011, 0x0a0809)
  body.userData = { arm, head }
  return body
}
