import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  Quaternion,
} from 'three'
import { mesh, wire, ball, group } from './lens.js'
import { tween } from './shots.js'
const { sin, cos, PI } = Math

// Cut a garment from cross sections. Fold coordinates stay attached to the
// pattern as a joint bends. The seam at the back shares vertices.
function cut(parent, color, mode, rows, sides, point, closed = true) {
  const pos = [],
    indices = [],
    shade = []
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < sides; j++) {
      const [x, y, z, ao = 1] = point(i, j / (closed ? sides : sides - 1))
      pos.push(x, y, z)
      shade.push(ao)
      if (i && (closed || j < sides - 1)) {
        const a = (i - 1) * sides + j,
          b = (i - 1) * sides + ((j + 1) % sides)
        indices.push(a, b, a + sides, b, b + sides, a + sides)
      }
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const obj = mesh(parent, geo, color, 0, 0, 0, mode)
  const dye = geo.attributes.dye
  shade.forEach((k, i) =>
    dye.setXYZ(i, dye.getX(i) * k, dye.getY(i) * k, dye.getZ(i) * k),
  )
  return obj
}

export function dress(chest, name, skin, color, breadth, short, ghost, kid) {
  const flower = ghost || /媽媽|外婆|春綢/.test(name)
  const mode = flower ? 7 : 4
  const outer = !short
  // Waist, rib cage, shoulder seam and neckline.
  const sections = [
    [-0.1, 0.174, 0.126],
    [-0.092, 0.175, 0.128],
    [-0.077, 0.171, 0.124],
    [-0.038, 0.168, 0.124],
    [0.008, 0.166, 0.12],
    [0.034, 0.161, 0.117],
    [0.058, 0.156, 0.113],
    [0.083, 0.154, 0.11],
    [0.12, 0.15, 0.106],
    [0.17, 0.15, 0.108],
    [0.21, 0.155, 0.111],
    [0.25, 0.162, 0.117],
    [0.29, 0.174, 0.12],
    [0.34, 0.181, 0.128],
    [0.37, 0.183, 0.127],
    [0.401, 0.19, 0.12],
    [0.427, 0.199, 0.111],
    [0.457, 0.192, 0.101],
    [0.473, 0.174, 0.092],
    [0.486, 0.144, 0.084],
    [0.501, 0.098, 0.073],
    [0.512, 0.065, 0.061],
    [0.516, 0.044, 0.045],
  ]
  const seams = [[], []]
  function body(i, u, jacket) {
    const [y, w, d] = sections[i]
    const hem = tween(0.32, 0.51, y)
    const gap = 0.247 + 0.068 * cos(y * 13) + 0.23 * hem
    const a = jacket ? gap + u * (PI * 2 - 2 * gap) : u * PI * 2
    const fold =
      0.005 * sin(a * 9 + 0.8 * sin(y * 11)) +
      0.003 * sin(17 * a + y * 6) +
      0.0025 * sin(63 * y + sin(4 * a) * 2)
    const opening = jacket ? Math.exp(-Math.min(u, 1 - u) * 34) : 0
    const drape =
      fold * (1 - 0.68 * hem) + (jacket ? 0.01 + 0.008 * opening : 0)
    const x = (w * breadth + drape) * sin(a)
    const z = (d + drape) * cos(a) + 0.009 * sin(6 * y)
    const h =
      y +
      0.006 * sin(a * 5 + y * 7) * (1 - hem) -
      0.026 * hem * Math.max(0, cos(a)) ** 3
    const shade =
      (0.94 +
        fold * 13 -
        0.29 * hem -
        0.15 * Math.abs(sin(a)) ** 8 -
        0.19 * opening) *
      (i === 2 ? 0.75 : 1)
    if (jacket && (u === 0 || u === 1)) seams[+!!u].push([x, h, z + 0.002])
    return [x, h, z, shade]
  }
  cut(
    chest,
    outer ? 0xcdbfae : color,
    outer ? 4 : mode,
    sections.length,
    52,
    (i, u) => body(i, u, false),
  )
  if (outer) {
    cut(
      chest,
      color,
      4,
      sections.length - 1,
      57,
      (i, u) => body(i, u, true),
      false,
    )
    for (const seam of seams) {
      wire(chest, 0x372527, seam, 0.0036, 4)
      wire(
        chest,
        0xb09b7c,
        seam.map(([x, y, z]) => [x + 0.004 * Math.sign(x), y, z + 0.002]),
        0.0011,
        4,
      )
    }
    if (/紀映禾|承岳|昀蓁/.test(name)) {
      const edge = []
      cut(
        chest,
        color,
        4,
        14,
        49,
        (i, u) => {
          const t = i / 13,
            a = 0.29 + u * (2 * PI - 0.58)
          const front = Math.max(0, cos(a))
          const r =
            0.158 -
            0.047 * t +
            0.015 * sin(PI * t) +
            0.008 * sin(12 * a + 6 * t)
          const x = r * sin(a),
            y =
              0.403 +
              t * 0.142 -
              0.088 * front ** 3 +
              0.013 * sin(5 * a + t * 4)
          const z = (0.157 + 0.012 * sin(9 * a - 7 * t)) * cos(a) - 0.017 * t
          if (i === 13) edge.push([x, y, z])
          return [x, y, z, 0.77 + 0.18 * t + 0.09 * sin(6 * t + 9 * a)]
        },
        false,
      )
      wire(chest, color, edge, 0.006, 4)
      for (const s of [-1, 1]) {
        const p = [
          [0.061 * s, 0.437, 0.132],
          [0.069 * s, 0.388, 0.16],
          [0.062 * s, 0.316, 0.154],
          [0.069 * s, 0.25, 0.144],
        ]
        wire(chest, 0x382c28, p, 0.0027, 4)
        ball(chest, 0x745e48, s * 0.069, 0.251, 0.144, 0.0034, 0.008, 0.0034)
      }
    }
  }
  // Neck flares into the clavicle, with a soft chin shadow.
  const neck = [
    [0.425, 0.078, 0.061],
    [0.458, 0.069, 0.055],
    [0.487, 0.058, 0.053],
    [0.52, 0.05, 0.051],
    [0.554, 0.045, 0.049],
    [0.585, 0.047, 0.05],
    [0.618, 0.052, 0.055],
    [0.65, 0.053, 0.057],
  ]
  cut(chest, skin, 5, neck.length, 28, (i, u) => {
    const [y, w, d] = neck[i],
      a = 2 * PI * u
    return [
      w * sin(a),
      y,
      d * cos(a) + 0.004,
      0.77 - 0.35 * tween(0.496, 0.59, y) + 0.06 * cos(5 * a),
    ]
  })
  const collar = []
  for (let i = 0; i <= 32; i++) {
    const [x, y, z] = body(20, i / 32, false)
    collar.push([x, y, z + 0.001])
  }
  wire(chest, outer ? 0xb3a590 : color, collar, 0.004, 4)
  if (!kid && (!outer || !/紀映禾|承岳|昀蓁/.test(name))) {
    for (const s of [-1, 1]) {
      cut(
        chest,
        color,
        mode,
        8,
        9,
        (i, u) => {
          const f = i / 7
          const r = s > 0 ? u : 1 - u
          return [
            s * (0.068 - 0.048 * f + (0.003 + 0.072 * f) * r),
            0.427 + 0.075 * f - 0.016 * r,
            0.137 - 0.056 * f - 0.012 * r + 0.006 * sin(f * PI),
            0.84 + 0.14 * f,
          ]
        },
        false,
      )
    }
    if (!outer)
      for (let i = 0; i < 5; i++)
        ball(
          chest,
          0xb8a78b,
          0.004,
          0.418 - i * 0.068,
          [0.125, 0.143, 0.133, 0.126, 0.118][i],
          0.006,
          0.006,
          0.002,
        )
  }
  return mode
}

// Rings in the transition zone turn about the joint bisector. Keeping their
// radii instead of linearly blending positions avoids pinched elbows.
function joint(mesh, joint, span) {
  const geo = mesh.geometry,
    attr = geo.attributes.position,
    rest = attr.array.slice()
  const pivot = joint.position.clone(),
    v = new Vector3(),
    identity = new Quaternion(),
    q = new Quaternion()
  let y
  mesh.userData.move = true
  mesh.frustumCulled = false
  return () => {
    y = undefined
    for (let i = 0; i < attr.count; i++) {
      v.fromArray(rest, i * 3)
      if (v.y > pivot.y + span) continue
      if (v.y !== y) {
        y = v.y
        q.slerpQuaternions(
          identity,
          joint.quaternion,
          tween(-span, span, pivot.y - y),
        )
      }
      v.sub(pivot).applyQuaternion(q).add(pivot)
      attr.setXYZ(i, v.x, v.y, v.z)
    }
    attr.needsUpdate = true
    geo.computeVertexNormals()
  }
}

export function limbsFor(
  chest,
  pelvis,
  s,
  breadth,
  coat,
  pants,
  skin,
  mode,
  short,
  ghost,
) {
  const arm = group(chest, s * 0.168 * breadth, 0.422, 0),
    elbow = group(arm, 0, -0.277, 0)
  const hand = group(elbow, 0, -0.24, 0)
  const thigh = group(pelvis, s * 0.086, 0, 0),
    knee = group(thigh, 0, -0.407, 0)
  function rings(parent, shade, type, profile) {
    return cut(parent, shade, type, profile.length, 24, (i, u) => {
      const [y, r, d = r, ao = 1] = profile[i],
        a = u * PI * 2
      const f =
        type === 5
          ? 0
          : 0.0026 * sin(6 * a + 12 * y) + 0.002 * sin(3 * a + 53 * y)
      return [(r + f) * sin(a), y, (d + f) * cos(a), ao + f * 23]
    })
  }
  const top = [
    [-0.135, 0.057, 0.064],
    [-0.105, 0.056, 0.063],
    [-0.06, 0.062, 0.075],
    [-0.024, 0.063, 0.08],
    [0.003, 0.063, 0.078],
    [0.025, 0.06, 0.069],
    [0.046, 0.048, 0.055],
    [0.058, 0.028, 0.035],
    [0.06, 0.001, 0.001],
  ]
  if (short)
    rings(arm, coat, mode, [
      [-0.164, 0.055, 0.057, 0.76],
      [-0.161, 0.06, 0.065],
      [-0.153, 0.06, 0.065],
      [-0.15, 0.059, 0.064, 0.78],
      ...top,
    ])
  const sleeve = short
    ? [
        [-0.526, 0.023, 0.027],
        [-0.49, 0.024, 0.029],
        [-0.453, 0.026, 0.031],
        [-0.408, 0.031, 0.035],
        [-0.355, 0.038, 0.041],
        [-0.318, 0.039, 0.042],
        [-0.296, 0.037, 0.039],
        [-0.277, 0.036, 0.04],
        [-0.253, 0.038, 0.041],
        [-0.219, 0.041, 0.044],
        [-0.18, 0.045, 0.048, 0.87],
        [-0.129, 0.047, 0.05, 0.42],
      ]
    : [
        [-0.517, 0.035, 0.038, 0.61],
        [-0.514, 0.038, 0.042],
        [-0.49, 0.039, 0.042],
        [-0.486, 0.043, 0.046, 0.68],
        [-0.478, 0.05, 0.053],
        [-0.463, 0.052, 0.054],
        [-0.449, 0.048, 0.052, 0.74],
        [-0.428, 0.052, 0.053],
        [-0.385, 0.054, 0.059],
        [-0.354, 0.056, 0.06],
        [-0.337, 0.053, 0.057, 0.79],
        [-0.32, 0.056, 0.062],
        [-0.3, 0.055, 0.058],
        [-0.277, 0.053, 0.056],
        [-0.255, 0.055, 0.059],
        [-0.228, 0.053, 0.058, 0.81],
        [-0.211, 0.056, 0.061],
        [-0.177, 0.056, 0.062],
        ...top,
      ]
  const flex = joint(
    rings(arm, short ? skin : coat, short ? 5 : 4, sleeve),
    elbow,
    0.064,
  )
  const leg = joint(
    rings(thigh, pants, 4, [
      [-0.772, 0.049, 0.052],
      [-0.764, 0.05, 0.054],
      [-0.755, 0.049, 0.052, 0.72],
      [-0.732, 0.053, 0.056],
      [-0.714, 0.048, 0.053],
      [-0.64, 0.056, 0.06],
      [-0.56, 0.063, 0.069],
      [-0.507, 0.062, 0.068],
      [-0.464, 0.056, 0.063, 0.75],
      [-0.447, 0.061, 0.067],
      [-0.427, 0.063, 0.068],
      [-0.407, 0.062, 0.068],
      [-0.385, 0.063, 0.069],
      [-0.352, 0.063, 0.066, 0.81],
      [-0.335, 0.066, 0.073],
      [-0.246, 0.073, 0.079],
      [-0.143, 0.084, 0.096],
      [-0.05, 0.077, 0.097],
      [0.013, 0.073, 0.089],
    ]),
    knee,
    0.08,
  )
  rings(hand, skin, 5, [
    [-0.091, 0.012, 0.034],
    [-0.079, 0.016, 0.04],
    [-0.052, 0.02, 0.04],
    [-0.027, 0.021, 0.035],
    [0, 0.021, 0.028],
    [0.015, 0.02, 0.026],
  ])
  for (let i = 0; i < 4; i++) {
    const len = [0.054, 0.069, 0.078, 0.069][i],
      z = (i - 1.5) * 0.018
    const path = [
      [0, -0.071, z],
      [-s * 0.003, -0.093, z],
      [-s * 0.009, -0.086 - len * 0.52, z * 1.07],
      [-s * 0.018, -0.08 - len * 0.86, z * 1.13],
      [-s * 0.023, -0.08 - len, z * 1.14],
    ]
    wire(hand, skin, path, 0.0086, 5, true)
    ball(
      hand,
      skin,
      -s * 0.02,
      -0.078 - len,
      z * 1.13,
      0.006,
      0.009,
      0.007,
      5,
      8,
    )
  }
  wire(
    hand,
    skin,
    [
      [0, -0.028, 0.019],
      [-0.012 * s, -0.041, 0.038],
      [-s * 0.022, -0.061, 0.053],
      [-s * 0.029, -0.084, 0.056],
    ],
    0.013,
    5,
    true,
  )
  if (!ghost) {
    ball(knee, 0x19191b, 0, -0.411, 0.04, 0.056, 0.022, 0.12, 4)
    for (let i = 0; i < 4; i++)
      wire(
        knee,
        0x8c8373,
        [
          [-0.028, -0.417 + i * 0.008, 0.04 + i * 0.014],
          [0, -0.431 + i * 0.008, 0.04 + i * 0.014],
          [0.028, -0.417 + i * 0.008, 0.04 + i * 0.014],
        ],
        0.0025,
        4,
      )
  }
  return {
    arm,
    elbow,
    hand,
    thigh,
    knee,
    s,
    bend() {
      flex()
      leg()
    },
  }
}
