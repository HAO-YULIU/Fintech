import * as T from 'three'
import data from './head.json' with { type: 'json' }
import { lights } from './lens.js'
import { tween } from './shots.js'

// Mesh measurements in quarter millimetres and per-cast UVs in UNORM16.
// The texture atlas is the original set of approved in-game character sheets.
const parts = {
  紀映禾: 'heroine1',
  媽媽: 'mother0',
  女人: 'mother1',
  蘇以棠: 'pair1',
  游昀蓁: 'students0',
  莊柏勻: 'memory7',
  邵承岳: 'students2',
  江沛瑄: 'students3',
  外婆: 'elders0',
  邱春綢: 'elders0',
  廖孟珊: 'elders1',
  賴文欽: 'elders2',
  石添福: 'elders3',
  洪凱浚: 'memory4',
  邵知芸: 'memory5',
  男人: 'memory6',
  米米: 'memory0',
  張祐丞: 'memory1',
  林巧茵: 'memory2',
  吳采霖: 'memory3',
}
function unpack(s, type = Uint16Array) {
  const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
  return new type(b.buffer)
}
const neutral = Float32Array.from(unpack(data.pos, Int16Array), (v) => v / 4000)
const tri = Array.from(unpack(data.indices))
const atlases = new Map()
function sheet(name) {
  if (!atlases.has(name)) {
    const tex = new T.TextureLoader().load('/media/' + name + '.webp')
    atlases.set(name, tex)
  }
  return atlases.get(name)
}
export function warmFaces(opening) {
  for (const f of opening
    ? ['mother']
    : ['heroine', 'pair', 'elders', 'students', 'memory'])
    sheet(f)
}

const vertexShader = `
attribute vec3 feature;
varying vec3 world,normalW,part,local;
varying vec2 st;
void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 normalW=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 local=position;
 part=feature;
 st=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragmentShader = `
uniform sampler2D photo;
uniform vec3 key,haze;
uniform vec2 gaze;
uniform float power,sun,storm,ghost,gain;
varying vec3 world,normalW,part,local;
varying vec2 st;
void main(){
 vec3 N=normalize(normalW);
 vec3 v=cameraPosition-world,L=key-world;
 float s=dot(L,L),d=length(v);
 v=normalize(v);L=normalize(L);
 vec3 b=texture2D(photo,st).rgb*gain;
 vec3 back=normalize(vec3(.47,.46,-.8));
 float diffuse=smoothstep(-.4,1.,dot(L,N));
 float rim=pow(1.-clamp(dot(N,v),0.,1.),3.);
 float gleam=pow(max(0.,dot(N,normalize(v+L))),33.);
 float brow=1.-smoothstep(.018,.073,local.y);
 vec3 base=mix(b,b*vec3(.84,1.03,1.08),ghost);
 base=mix(base,vec3(.63,.47,.42),.87*smoothstep(.0,.42,-part.z));
 base*=mix(vec3(1.06,.972,.94),vec3(.84,.99,1.),ghost);
 vec3 light=vec3(.285,.34,.39)+sun*.245;
 light+=vec3(1.,.79,.60)*(.23+.78*diffuse)*power/(.77+.33*s);
 light+=vec3(.4,.59,.7)*max(0.,dot(N,back))*(1.+storm);
 if(sun<0.)light*=vec3(.69,.90,1.03);
 vec3 col=base*light*(.49+.51*brow)+.027*gleam*power;
 col+=rim*vec3(.07,.12,.16)*max(0.,N.y+.46);
 col*=1.-.33*smoothstep(.052,.08,abs(local.x))-.32*smoothstep(.076,.115,-local.y);
 col*=1.-.26*smoothstep(.12,.75,-part.z);
 if(part.z>.5){
   if(part.z<1.5){
     vec2 p=(local.xy-part.xy)*1000.-gaze;
     p.y*=.96;
     float r=length(p);
     float fiber=.72+.25*sin(atan(p.y,p.x)*41.+r*.64)+.15*sin(atan(p.y,p.x)*78.);

     float iris=1.-smoothstep(5.65,6.09,r);
     float sparkle=1.-smoothstep(.16,.72,length(p-vec2(-1.54,1.68)));
     float pupil=1.-smoothstep(2.8,3.35,r);
     float ring=smoothstep(5.2,5.8,r);
     vec3 sclera=mix(vec3(.58,.50,.45),vec3(.71,.77,.71),ghost);
     vec3 eye=mix(sclera,vec3(.216,.137,.081)*fiber*(1.-.88*pupil)*(1.-.63*ring),iris);
     col=eye*light*(.23+.66*sin(st.y*2.83))+.74*sparkle;
   } else {
     float teeth=smoothstep(.02,.07,st.y)*(1.-smoothstep(.21,.28,st.y));
     col=mix(vec3(.049,.009,.012),vec3(.31,.257,.211),teeth*(1.-ghost))*light;
   }
 }
 // Compress highlights while retaining detail on the window-facing cheek.
 vec3 high=max(col-.62,vec3(0.));
 col=min(col,vec3(.62))+high/(1.+2.75*high);
 gl_FragColor=vec4(mix(col,haze,1.-exp(-d*d*.0115)),1.);
}`

// Articulated lower jaw, lids, eyeballs, smile and brow controls. The eye and
// mouth interiors have their own surfaces behind the moving rims.
export function expression(parent, name, kid, ghost) {
  const id = parts[name] || 'heroine0'
  const template = neutral.slice()
  const male = /岳|浚|勻|欽|福|男人|祐丞/.test(name)
  const senior = /外婆|春綢|添福/.test(name)
  const wide = /勻|米米|蓁|欽/.test(name)
  // Sculpt the jaw, forehead and cheek volume while retaining eyelid topology.
  for (let i = 0; i < template.length; i += 3) {
    const y = template[i + 1],
      cheek = tween(0.008, 0.067, -y)
    template[i] *=
      1 +
      (male ? 0.036 : 0) +
      cheek * (wide ? 0.096 : male ? 0.055 : ghost ? -0.049 : -0.026)
    template[i + 1] *= kid ? (y < 0 ? 0.86 : 1.12) : senior ? 1.04 : 1
    template[i + 2] +=
      (kid ? 0.005 : senior ? -0.003 : 0) *
      cheek *
      (1 - tween(0.062, 0.105, -y))
  }
  const atlas = sheet(id.slice(0, -1))
  const uv = Array.from(unpack(data.uv[id]), (v, i) =>
    i % 2 ? 1 - v / 65535 : v / 65535,
  )
  const xyz = Array.from(template),
    feature = Array(xyz.length).fill(0)
  const indices = tri.slice(),
    edges = []
  const { eyes, lips } = data
  for (const [j, [top, bot]] of [
    [eyes[0], eyes[1]],
    [eyes[2], eyes[3]],
    lips,
  ].entries()) {
    const center = top[4] * 3
    const start = xyz.length / 3
    for (let i = 0; i < top.length; i++) {
      for (let row = 0; row <= 1; row++) {
        const dst = xyz.length / 3,
          src = row ? bot[i] : top[i]
        xyz.push(...template.slice(3 * src, 3 * src + 3))
        feature.push(
          (template[center] + template[bot[4] * 3]) / 2,
          (template[center + 1] + template[bot[4] * 3 + 1]) / 2,
          j === 2 ? 2 : 1,
        )
        edges.push([dst * 3, src * 3])
        uv.push(i / (top.length - 1), row)
      }
      if (i) {
        const n = start + i * 2
        indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    }
  }
  // Turn the portrait around the jaw and behind the temples. Edge vertices
  // inherit skin deformation with a gradual falloff under the hair.
  const border = []
  let ring = data.outline
  for (const band of [0.25, 0.56, 0.83, 1]) {
    const next = data.outline.map((i, j) => {
      const k = i * 3,
        x = template[k],
        y = template[k + 1],
        z = template[k + 2]
      const crown = tween(0, 0.043, y)
      const neck = tween(0.045, 0.1, -y)
      const dst = xyz.length / 3
      xyz.push(
        x * (1 + 0.15 * Math.sin(Math.PI * band) - 0.23 * band * neck),
        y + band * (0.053 * crown + 0.03 * neck),
        z - band * (0.055 - 0.034 * crown + 0.028 * neck),
      )
      uv.push(uv[i * 2], uv[i * 2 + 1])
      feature.push(0, 0, -band)
      border.push([dst * 3, k, 1 - band])
      return dst
    })
    for (let j = 0; j < next.length; j++) {
      const a = (j + 1) % next.length
      indices.push(ring[j], ring[a], next[j], next[j], ring[a], next[a])
    }
    ring = next
  }
  const geometry = new T.BufferGeometry()
  const pos = new T.Float32BufferAttribute(xyz, 3)
  pos.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', pos)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('feature', new T.Float32BufferAttribute(feature, 3))
  geometry.setIndex(indices)
  const gaze = new T.Vector2()
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    uniforms: {
      ...lights,
      photo: { value: atlas },
      gain: {
        value: id.startsWith('memory')
          ? 1.03
          : ghost
            ? 2.33
            : id === 'heroine1'
              ? 1.67
              : id === 'elders3'
                ? 1.59
                : 1.34,
      },
      gaze: { value: gaze },
      ghost: { value: +ghost },
    },
  })
  const mesh = new T.Mesh(geometry, material)
  parent.add(mesh)
  if (kid) mesh.scale.x = 1.02
  const low = new Set(lips[1]),
    high = new Set(lips[0])
  const weights = []
  for (let i = 0; i < template.length / 3; i++) {
    const x = Math.abs(template[3 * i]),
      y = template[3 * i + 1]
    const lower = low.has(i) ? 1 : high.has(i) ? 0 : tween(0.067, 0.078, -y)
    weights.push([
      lower * (1 - tween(0.023, 0.067, x)),
      (1 - tween(0.001, 0.021, Math.abs(y + 0.071))) *
        tween(0.008, 0.022, x) *
        (1 - tween(0.021, 0.048, x)),
      (1 - tween(0.002, 0.022, Math.abs(y - 0.012))) * tween(0.001, 0.022, x),
    ])
  }
  return (blink, jaw, smile, brows, horizontal, vertical) => {
    const a = pos.array
    gaze.set(horizontal, vertical)
    for (let i = 0; i < weights.length; i++) {
      const [hinge, corner, forehead] = weights[i],
        p = i * 3
      a[p] = template[p] + Math.sign(template[p]) * 0.0037 * smile * corner
      a[p + 1] =
        template[p + 1] -
        jaw * hinge +
        smile * 0.0045 * corner +
        forehead * brows * 0.0038
      a[p + 2] = template[p + 2] - jaw * hinge * 0.32
    }
    for (let side of [0, 2]) {
      const top = eyes[side],
        bot = eyes[side + 1]
      for (let i = 1; i < top.length - 1; i++) {
        let h = 3 * top[i],
          l = 3 * bot[i]
        let dy = (a[h + 1] - a[l + 1]) * blink
        a[h + 1] -= dy * 0.79
        a[l + 1] += dy * 0.21
        a[h + 2] += 0.0015 * blink
      }
    }
    for (const [dst, src] of edges) {
      a[dst] = a[src]
      a[dst + 1] = a[src + 1]
      a[dst + 2] = a[src + 2] - 0.00009
    }
    for (const [dst, src, w] of border) {
      for (let j = 0; j < 3; j++)
        a[dst + j] = xyz[dst + j] + (a[src + j] - template[src + j]) * w
    }
    pos.needsUpdate = true
    geometry.computeVertexNormals()
  }
}
