import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const pi = Math.PI
export function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
const paint = new T.ShaderMaterial({
  uniforms: {
    clock: { value: 0 },
    key: { value: new T.Vector3() },
    power: { value: 1 },
    sun: { value: 0 },
    haze: { value: new T.Color() },
    storm: { value: 0 },
  },
  vertexShader: `
attribute vec4 dye;
varying vec4 pigment;
varying vec3 vPos, vNormal, rest;
void main(){
 pigment=dye;rest=position;
 vPos=(modelMatrix*vec4(position,1.)).xyz;
 vNormal=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
}`,
  fragmentShader: `
varying vec4 pigment;
varying vec3 vPos, vNormal, rest;
uniform float clock,power,sun,storm;
uniform vec3 key,haze;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
 q+=dot(q,q.yxz+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 N=normalize(vNormal),V=cameraPosition-vPos,L=key-vPos;
 float dist=length(V),s=dot(L,L);
 V=normalize(V);L=normalize(L);
 vec3 back=normalize(vec3(.47,.46,-.8));
 float rim=pow(1.-max(.0,dot(N,V)),2.6);
 float damp=clamp((vPos.y+.1)*2.,.49,1.);
 float mode=pigment.w;
 vec3 c=pigment.rgb;
 vec2 uv=vPos.xy+vPos.z*vec2(.46,.73);
 if(mode>1.5&&mode<3.5){
  uv=abs(N.y)>.55?vPos.xz:(abs(N.x)>.56?vPos.zy:vPos.xy);
  vec2 p=mode>2.5?uv*vec2(9.,1.3):uv*4.7;
  float stain=noise(p)*.42+noise(p*5.)*.24+noise(p*21.)*.18;
  c*=.54+stain;
 }
 vec3 lit=c*(vec3(.14,.2,.24)+sun*.28)*(.72+.3*N.y);
 vec3 cool=mix(vec3(.40,.73,.84),vec3(.78,.88,.97),sun);
 float spec=pow(max(0.,dot(normalize(L+V),N)),45.);
 lit+= (c*(.13+max(.0,dot(N,L)))+spec*.14)*vec3(1.,.66,.43)*power/(.62+s*.36);
 lit+=(.15*rim+c*(.39+.46*sun)+.13*pow(max(.0,dot(N,normalize(V+back))),18.))*cool*max(.0,dot(N,back))*(1.+storm);
 lit+=storm*vec3(.12,.18,.2)*c;
 if(mode>3.5){
   vec2 st=rest.xy+rest.z*vec2(.53,.29);
   float keyLight=power/(.78+.37*s);
   float wrap=smoothstep(-.47,1.,dot(N,L));
   float edge=max(0.,dot(N,back));
   vec3 sky=vec3(.255,.32,.37)+sun*.24;
   vec3 bounce=vec3(.93,.725,.58)*keyLight;
   if(mode>5.5&&mode<6.5){
     float streak=noise(vec2(st.x*790.,st.y*81.));
     float sheen=pow(1.-abs(dot(normalize(V+L),N)-.57),8.);
     lit=c*(sky+.72*wrap*bounce+.32*cool*edge)*(.7+.55*streak);
     lit+=cool*(.013+.067*sheen+.041*rim)*(.44+.74*streak)*(.5+edge);
   }else if(mode>4.5&&mode<5.5){
     float pore=noise(st*530.)-.5;
     lit=c*(sky+(.23+.72*wrap)*bounce+.34*edge*cool)*(.96+.07*pore);
     lit+=vec3(.08,.031,.018)*(1.-wrap)*keyLight+.022*spec;
   }else{
     float fold=noise(st*vec2(74.,14.))-.5;
     float nap=noise(st*393.);
     if(mode>6.5){
       vec2 tile=st*24.;
       tile.x+=.46*floor(tile.y);
       vec2 p=fract(tile)-.5;
       p+=.27*(hash(floor(tile))-.5);
       float rad=length(p);
       float petal=sin(atan(p.y,p.x)*5.+hash(floor(tile))*6.);
       c=mix(c,c*vec3(.71,.45,.42),.8*(1.-smoothstep(.11,.17,rad-.052*petal)));
       c*=.82+.22*noise(st*37.);
     }
     float fresnel=.063*rim+.02*spec;
     lit=c*(sky*(.74+.23*N.y)+bounce*(.12+.91*wrap)+cool*.45*edge);
     lit=lit*(.81+.22*nap+.24*fold)+fresnel*cool*(.37+edge);
   }
   lit+=storm*(.11+.21*edge)*cool;
 }
 lit*=damp;
 if(sun<0.)lit*=vec3(.55,.79,.92);
 if(mode>.5&&mode<1.5) lit=c*(.88+.12*power)*(sun<0.?.46:1.);
 float fog = 1.-exp(-dist*dist*.0115);
 lit=mix(lit,haze,fog);
 gl_FragColor=vec4(lit,1.);
}`,
})
export const lights = paint.uniforms
export function mesh(root, geo, c, x, y, z, kind = 0) {
  const tint = new T.Color(c).convertLinearToSRGB()
  const count = geo.attributes.position.count,
    colors = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    let j = i * 4
    colors[j] = tint.r
    colors[j + 1] = tint.g
    colors[j + 2] = tint.b
    colors[j + 3] = kind
  }
  geo.setAttribute('dye', new T.BufferAttribute(colors, 4))
  geo.deleteAttribute('uv')
  const m = new T.Mesh(geo, paint)
  m.position.set(x, y, z)
  root.add(m)
  return m
}
export function box(root, c, x, y, z, w, h, d, r = 0, kind = 0) {
  return mesh(
    root,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
    kind,
  )
}
export function ball(root, c, x, y, z, w, h, d, k = 0, sides = 16) {
  return mesh(
    root,
    new T.SphereGeometry(1, sides, Math.max(6, (sides * 0.65) | 0)).scale(
      w,
      h,
      d,
    ),
    c,
    x,
    y,
    z,
    k,
  )
}
export function tube(root, c, x, y, z, r, h, r2 = r, k = 0, sides = 24) {
  return mesh(root, new T.CylinderGeometry(r, r2, h, sides), c, x, y, z, k)
}
export function wire(root, c, pts, r, k = 0, taper = false) {
  const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
  const geo = new T.TubeGeometry(path, pts.length * 3, r, 6, false)
  if (taper) {
    const { position, normal, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      const d = r * 0.98 * uv.getX(j) ** 6
      position.setXYZ(
        j,
        position.getX(j) - d * normal.getX(j),
        position.getY(j) - d * normal.getY(j),
        position.getZ(j) - d * normal.getZ(j),
      )
    }
  }
  return mesh(root, geo, c, 0, 0, 0, k)
}
// Merge rigid parts in joint space. Articulated children retain their pivots.
export function weld(root) {
  const rigid = root.children.filter(
    (m) => m.material === paint && !m.userData.move,
  )
  if (rigid.length < 2) return
  const indexed = rigid.every((m) => m.geometry.index)
  const geos = rigid.map((m) => {
    m.updateMatrix()
    const g =
      !indexed && m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    root.remove(m)
    return g.applyMatrix4(m.matrix)
  })
  const g = mergeGeometries(geos, false)
  root.add(new T.Mesh(g, paint))
}
// Cross sections are [height, half-width, depth, centre-offset].
export function form(root, c, sections, sides = 24) {
  const xyz = [],
    indices = []
  sections.forEach(([y, w, d, z = 0], i) => {
    for (let j = 0; j < sides; j++) {
      const a = (2 * pi * j) / sides
      xyz.push(w * Math.sin(a), y, z + d * Math.cos(a))
      if (i > 0) {
        const u = (i - 1) * sides + j,
          v = (i - 1) * sides + ((j + 1) % sides)
        indices.push(u, v, u + sides, v, v + sides, u + sides)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(root, g, c, 0, 0, 0)
}
export function dispose(root) {
  root.traverse((o) => {
    if (o.isMesh || o.isLineSegments || o.isPoints) {
      o.geometry.dispose()
      if (o.material !== paint) {
        o.material.map?.dispose()
        o.material.dispose()
      }
    }
  })
  root.removeFromParent()
}
// Film pass: camera-space focus plane, soft discs of confusion and grain.
// The target and depth attachment are shared between all shots.
const finish = `
uniform sampler2D picture,zbuf;
uniform float time,aspect,focus,aperture,fade;
varying vec2 loc;
float depth(vec2 p){return .025/(1.-texture2D(zbuf,p).r*(1.-.025/55.));}
void main(){
 vec2 uv=loc;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+mod(floor(time*24.),49.),vec2(.06711056,.00583715))));
 float d=depth(uv);
 float blur=clamp(abs(1.-focus/d)*aperture-.00065,0.,.022);
 vec3 col=texture2D(picture,uv).rgb;
 if(blur>.00045){
  vec2 v=vec2(blur,0.);
  float wt=1.;
  for(int i=1;i<=12;i++){
   v=mat2(-.73737,.67549,-.67549,-.73737)*v;
   vec2 p=uv+v*vec2(1./aspect,1.)*sqrt(float(i)/12.);
   vec3 b=texture2D(picture,p).rgb;
   float k=1.+5.*dot(b,b);
   col+=b*k;
   wt+=k;
  }
  col/=wt;
 }
 float lum=dot(col,vec3(.245,.64,.115));
 col=mix(vec3(lum),col,.86);
 col=col*1.12-.043;
 col+=vec3(-.012,.011,.018)*(1.-col.g);
 col*=vec3(.968,.953,.916);
 
 col+=vec3(.006,.016,.021)*(1.-col.g);
 col*=1.-.55*dot(uv-.5,uv-.5);
 gl_FragColor=vec4((col+(grain-.5)*.029)*fade,1.);
}`
export class Lens {
  constructor(gl) {
    this.gl = gl
    this.eye = new T.PerspectiveCamera(38, 1, 0.025, 55)
    this.rt = new T.WebGLRenderTarget(2, 2, {
      depthTexture: new T.DepthTexture(2, 2),
    })
    this.screen = new T.Scene()
    this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
    const u = (this.u = {
      picture: { value: this.rt.texture },
      zbuf: { value: this.rt.depthTexture },
      time: { value: 0 },
      aspect: { value: 1 },
      focus: { value: 1 },
      aperture: { value: 0.013 },
      fade: { value: 1 },
    })
    this.screen.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: u,
          vertexShader:
            'varying vec2 loc;void main(){loc=uv;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: finish,
        }),
      ),
    )
  }
  render(scene, params) {
    const { gl, eye, rt, u } = this
    const {
      from,
      to,
      span,
      roll = 0,
      at = to,
      aperture = 0.012,
      time,
      key,
      power,
      sun,
      haze,
      storm = 0,
      fade = 1,
    } = params
    const { width: w, height: h } = gl.domElement,
      aspect = w / h
    const scale = Math.min(1, Math.sqrt(1536000 / (w * h)))
    rt.setSize(Math.max(2, (w * scale) | 0), Math.max(2, (h * scale) | 0))
    eye.position.set(...from)
    eye.up.set(Math.sin(roll), Math.cos(roll), 0)
    eye.lookAt(...to)
    eye.aspect = aspect
    const d = eye.position.distanceTo(new T.Vector3(...to))
    eye.fov =
      (2 * Math.atan(span / (2 * d * Math.min(1, aspect / 0.89))) * 180) / pi
    eye.updateProjectionMatrix()
    eye.setViewOffset(w, h, 0, h * (aspect < 1 ? 0.086 : 0.07), w, h)
    const light = paint.uniforms
    light.clock.value = u.time.value = time
    light.key.value.set(...key)
    light.sun.value = sun
    light.storm.value = storm
    light.power.value = power
    light.haze.value.set(haze).convertLinearToSRGB()
    scene.background = light.haze.value
    u.aspect.value = aspect
    u.fade.value = fade
    u.focus.value = eye.position.distanceTo(new T.Vector3(...at))
    u.aperture.value = aperture
    gl.setRenderTarget(rt)
    try {
      gl.render(scene, eye)
    } finally {
      gl.setRenderTarget(null)
    }
    gl.render(this.screen, this.flat)
  }
  release() {
    this.rt.dispose()
  }
}
