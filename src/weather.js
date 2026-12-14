// Repeated material swatches use mirrored coordinates with a guard band.
// The procedural base stays visible while the WebP loads or if it is unavailable.
export const surfaces = `
varying vec3 pos,norm,tint;
varying float mode;
uniform vec3 aim,haze;
uniform float flash,day,time,brightness,weather,ready,dread,cut;
uniform sampler2D grain,ao,patina;
uniform vec4 bulbs[10];
float noise(vec2 q){return texture2D(grain,q).r;}
vec3 sampleTile(vec2 q,vec2 cell){
 vec2 f=abs(fract(q*.5)*2.-1.);
 return texture2D(patina,cell*.5+.012+.476*f).rgb;
}
void main(){
 vec3 ray=pos-cameraPosition;
 float d=length(ray);
 vec3 rd=ray/max(.01,d);
 vec3 N=normalize(norm);
 vec2 uv=abs(N.y)>.55?pos.xz:vec2(abs(N.x)>.5?pos.z:pos.x,pos.y);
 float patches=noise(uv*.023);
 float moss=patches*.41+noise(uv*.12)*.29+noise(uv*.57)*.14;
 vec3 base=tint*(.69+.64*moss);
 bool stone=mode>1.5&&mode<2.5;
 bool tile=mode>2.5&&mode<3.5;
 bool dirt=mode>5.5&&mode<6.5;
 bool glossy=stone||tile||dirt;
 float wet=0.;
 vec3 specNormal=N;
 if(stone||tile){
   vec2 p=uv*(tile?vec2(3.6,4.5):vec2(1.12,1.52));
   vec2 border=abs(fract(p)-.5);
   float joint=.5-max(border.x,border.y);
   float bevel=smoothstep(.0,tile?.038:.018,joint);
   vec3 detail=sampleTile(uv*.52,vec2(0,1));
   base*=mix(vec3(1.),.31+detail*1.31,ready*(tile?.51:1.));
   base*=mix(.42,1.,bevel)*(.79+.24*noise(floor(p)*.126));
   wet=bevel*(tile?.37:mix(.25,.93,weather));
   wet*=smoothstep(.055,.558,moss);
   specNormal=normalize(N+vec3(detail.r-.47,0.,patches-.5)*.105);
 }else if(mode>3.5&&mode<4.5){
   vec3 timber=sampleTile(uv*vec2(.67,.41),vec2(0));
   base*=mix(vec3(1.),.26+timber*vec3(1.68,2.16,2.64),ready);
 }else if(mode>4.5&&mode<5.5){
   vec3 lime=sampleTile(uv*.32,vec2(1));
   float drip=noise(vec2(uv.x*.14,uv.y*.012));
   base*=mix(vec3(1.),lime*1.21,ready)*(.72+.28*drip);
   base*=.67+.33*smoothstep(0.,.45,abs(pos.y-1.42));
   base*=1.-.35*smoothstep(2.46,3.04,pos.y);
 }else if(dirt){
   base=mix(base,sampleTile(uv*.38,vec2(1,0))*(.64+.68*moss),ready);
   wet=.14;
 }else if(mode>6.5&&mode<7.5){
   float foliage=noise((pos.xy+pos.z*vec2(.61,.35))*.075);
   if(pos.y>2.&&foliage<.34)discard;
   base*=.54+.62*foliage+.29*noise(uv*.41);
 }
 vec3 light=mix(vec3(.18,.245,.29),vec3(.56,.645,.69),day)*(.71+.29*N.y);
 light+=max(dot(N,normalize(vec3(.3,.68,-.45))),0.)*vec3(.36,.34,.27)*(.18+day*.82);
 vec3 sheen=vec3(0);
 for(int i=0;i<10;i++){
   float w=bulbs[i].w;
   if(w<0.&&abs(bulbs[i].z)<.1)w*=smoothstep(-.34,.34,cut-bulbs[i].x);
   if(w==0.)continue;
   vec3 v=bulbs[i].xyz-pos;
   float dist2=dot(v,v);
   vec3 l=v*inversesqrt(max(.001,dist2));
   float pulse=w<0.?1.-.025*sin(time*11.+float(i)):.94+.06*sin(time*2.7+float(i));
   float b=abs(w)*(1.-.94*dread)*pulse/(.68+dist2);
   vec3 col=w<0.?vec3(.57,.81,.795):vec3(1.,.413,.143);
   light+=col*b*(.14+max(0.,dot(l,N)));
   if(glossy){
     float shine=max(0.,dot(reflect(rd,specNormal),l));
     sheen+=col*abs(w)*(.48*pow(shine,18.)+.92*pow(shine,104.))/(1.6+.063*dist2);
   }
 }
 float beam=dot(rd,aim);
 float cone=smoothstep(.865,.985,beam)+.43*smoothstep(.965,.998,beam);
 float torch=flash*cone*(.31+.69*max(dot(N,-rd),0.))/(1.22+.032*d*d);
 light+=vec3(1.,.935,.775)*torch;
 float contact=texture2D(ao,pos.xz/48.+.5).r;
 if(pos.y<.04)light*=mix(.24,1.,contact);
 vec3 c=base*light;
 if(glossy)c+=wet*(sheen+haze*pow(1.-abs(rd.y),4.)*.54)*mix(.41,1.,contact);
 if(mode>.5&&mode<1.5)c=base*(1.06+.022*sin(time*5.));
 if(mode>.5&&mode<1.5&&abs(pos.z)<.18&&abs(pos.y-2.723)<.04)
   c*=.035+.965*smoothstep(-.34,.34,cut-6.*floor(pos.x/6.+.5));
 if(mode>7.5){
   float shade=clamp(dot(N,-rd),0.,1.);
   c=tint*(.5+.71*shade)*(.85+.15*noise(uv*.42))+vec3(.31,.16,.03)*pow(shade,4.);
 }
 float fog=1.-exp(-d*d*mix(.00165,.00115,day)*(1.+.58*weather));
 c=mix(c,haze,fog);
 vec3 high=max(c-.64,vec3(0));
 c=min(c,vec3(.64))+high/(1.+high*2.8);
 float edge=1.-.42*(1.-beam);
 float tunnel=clamp((1.-beam)*2.25,0.,1.);
 c*=1.-dread*(.52+.32*tunnel);
 c=mix(c,vec3(dot(c,vec3(.25,.63,.12)))*vec3(.67,.87,.99),.64*dread);
 gl_FragColor=vec4(c*brightness*edge,1.);
}`

export function rainfall(T, scene, X, Z, rand) {
  const geometry = new T.BufferGeometry()
  const coords = []
  for (let i = 0; i < 1250; i++) {
    const x = (rand() - 0.5) * 2 * X,
      y = rand() * 10,
      z = (rand() - 0.5) * 2 * Z
    coords.push(x, y, z, x + 0.013, y + 0.095 + rand() * 0.104, z + 0.009)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  const lines = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color: 0xb0cacc,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  )
  lines.frustumCulled = false
  scene.add(lines)
  return (dt) => {
    const a = geometry.attributes.position
    for (let i = 1; i < a.array.length; i += 6) {
      const step = -8.6 * dt + (a.array[i] < 8.6 * dt ? 10 : 0)
      a.array[i] += step
      a.array[i + 3] += step
    }
    a.needsUpdate = true
  }
}

// Jagged overlapping rings form cedar boughs. Build one indexed mesh per
// tree so it can join the same static geometry batches as the buildings.
export function cedar(T, rand) {
  const xyz = [],
    index = []
  for (let band = 0; band < 7; band++) {
    const y = 0.18 + band * 0.113,
      r = (1 - band * 0.12) * (0.88 + 0.2 * rand())
    const start = xyz.length / 3
    xyz.push(0.08 * Math.sin(band * 3), y + 0.14, 0)
    for (let j = 0; j < 26; j++) {
      const a = ((j + rand() * 0.4) * Math.PI) / 13 + band * 1.83
      const radius = r * (j % 2 ? 0.52 : 0.9) * (0.74 + rand() * 0.5)
      xyz.push(
        Math.sin(a) * radius,
        y + rand() * 0.095 - radius * 0.104,
        Math.cos(a) * radius,
      )
      index.push(start, start + j + 1, start + ((j + 1) % 26) + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute(
    'uv',
    new T.Float32BufferAttribute(new Float32Array((xyz.length / 3) * 2), 2),
  )
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function incense(T, scene, texture) {
  const points = new T.BufferGeometry()
  const p = new T.Float32BufferAttribute(new Float32Array(90 * 3), 3)
  const color = new T.Float32BufferAttribute(new Float32Array(90 * 3), 3)
  points.setAttribute('position', p)
  points.setAttribute('color', color)
  const smoke = new T.Points(
    points,
    new T.PointsMaterial({
      map: texture,
      vertexColors: true,
      depthWrite: false,
      transparent: true,
      size: 0.51,
      opacity: 0.21,
      blending: T.AdditiveBlending,
    }),
  )
  smoke.frustumCulled = false
  scene.add(smoke)
  return (t) => {
    for (let j = 0; j < 90; j++) {
      const h = (t * 0.29 + j * 0.0341) % 1,
        s = (j % 3) - 1
      const alpha = Math.sin(Math.PI * h) * 0.63
      const sway =
        h * (0.11 * Math.sin(10 * h - 2 * t + s) + 0.18 * Math.sin(5 * h + t))
      p.setXYZ(
        j,
        s * 0.291 + sway,
        2.35 + h * 1.39,
        -11.4 + 0.066 * Math.cos(h * 12 + s + t),
      )
      color.setXYZ(j, alpha * 0.81, alpha * 0.9, alpha)
    }
    p.needsUpdate = color.needsUpdate = true
  }
}
