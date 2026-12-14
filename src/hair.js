import {
  CatmullRomCurve3,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
} from 'three'
import { mesh, ball, wire, group, weld, box } from './lens.js'

const { sin, cos, PI } = Math
// Each lock is a flattened, tapered cross section swept along a guide.
// A stable seed keeps flyaways and highlights identical between camera cuts.
export function groom(base, parent, name, hair, ghost, male, old, kid) {
  let seed = name.charCodeAt(name.length - 1)
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const locks = []
  function bundle(root, c, points, radius, thickness = 0.38, axis = [1, 0, 0]) {
    const path = new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
    path.arcLengthDivisions = 32
    const steps = points.length * 2,
      sides = 7
    const pos = [],
      tri = [],
      dark = []
    const right = new Vector3(...axis)
    const centers = path.getPoints(steps)
    for (let i = 0; i <= steps; i++) {
      const f = i / steps,
        center = centers[i]
      const tangent = centers[Math.min(steps, i + 1)]
        .clone()
        .sub(centers[Math.max(0, i - 1)])
        .normalize()
      const front = right.clone().cross(tangent).normalize()
      right.crossVectors(tangent, front).normalize()
      const w =
        radius * (0.56 + 0.44 * Math.min(1, f * 5)) * (1 - 0.995 * f ** 3)
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * PI) / sides
        const v = center
          .clone()
          .addScaledVector(right, w * cos(a))
          .addScaledVector(front, -w * thickness * sin(a))
        pos.push(v.x, v.y, v.z)
        dark.push(
          (0.64 + 0.36 * Math.abs(sin(a))) * (0.66 + 0.34 * Math.sin(PI * f)),
        )
        if (i) {
          const m = (i - 1) * sides + j,
            n = (i - 1) * sides + ((j + 1) % sides)
          tri.push(m, n, m + sides, n, n + sides, m + sides)
        }
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setIndex(tri)
    g.computeVertexNormals()
    mesh(root, g, c, 0, 0, 0, 6)
    const dye = g.attributes.dye
    dark.forEach((v, i) =>
      dye.setXYZ(i, dye.getX(i) * v, dye.getY(i) * v, dye.getZ(i) * v),
    )
  }
  const bob = /蘇以棠|林巧茵|邵知芸/.test(name)

  const tied = /紀映禾|媽媽|廖孟珊|吳采霖|米米|游昀蓁/.test(name)
  const curl = old || /柏勻|游昀蓁/.test(name)
  const tint = () =>
    old
      ? rand() < 0.46
        ? 0x8a8580
        : 0x504a42
      : rand() < 0.24
        ? ghost
          ? 0x28231f
          : 0x2a211c
        : hair
  const part = male ? -0.026 : /紀映禾|邵知芸/.test(name) ? -0.008 : 0.009
  ball(base, hair, 0, 0.034, -0.014, 0.086, 0.079, 0.1, 6, 24)
  ball(
    base,
    hair,
    0,
    male ? 0.001 : -0.019,
    -0.064,
    0.084,
    male ? 0.078 : 0.106,
    0.064,
    6,
  )
  for (const side of [-1, 1]) {
    const moving = group(base, 0, 0.06, 0)
    locks.push(moving)
    for (let i = 0; i < 24; i++) {
      const f = i / 23,
        a = 0.93 + f * 2.21
      const x = side * sin(a) * (0.083 + 0.009 * rand()),
        z = 0.1 * cos(a) - 0.009
      const end = male
        ? -0.024 - 0.06 * f
        : ghost
          ? -0.235 - 0.25 * rand()
          : bob
            ? -0.155 - 0.039 * rand()
            : tied
              ? -0.095 - 0.042 * f
              : -0.18 - 0.146 * rand()
      const lift = rand() * 0.009
      const pts = [
        [part, 0.107, 0.016 - 0.064 * f],
        [x * 0.57, 0.098 + lift, z * 0.73],
        [x * 0.89, 0.069 + lift, z * 1.06],
        [x, 0.025, z],
        [x * (curl ? 1.15 : 1.02), -0.01, z - 0.006],
        [x * (tied ? 0.93 : 1.05), end * 0.66, z + (ghost ? 0.066 : -0.016)],
        [
          x * (tied ? 0.76 : 0.92),
          end,
          ghost ? z + 0.085 * rand() : z - (tied ? 0.08 : 0.016),
        ],
      ]
      if (male) {
        pts[3][0] *= 0.92
        pts[4][0] *= 0.91
        pts[3][2] -= 0.014
        pts[4][1] = -0.009 - 0.048 * f + rand() * 0.011
        pts[4][2] -= 0.028
        pts.splice(5)
      }
      if (curl)
        for (let j = 1; j < pts.length; j++)
          pts[j][0] += 0.012 * sin(i * 2 + j * 3)
      bundle(base, tint(), pts, 0.012 + rand() * 0.007, 0.59, [
        cos(a),
        0,
        -side * sin(a),
      ])
      if (i % 2 === 0)
        wire(
          base,
          tint(),
          pts.map(([x, y, z]) => [x * 1.13, y + 0.004, z * 1.13]),
          0.00065,
          6,
          true,
        )
    }
    // Parting, fine baby hairs and longer loose strands.
    for (let i = 0; i < 24; i++) {
      const r = i / 24,
        loose = i % 3 === 0
      const drop = ghost
        ? 0.028 + rand() * 0.1
        : loose && !old
          ? 0.04 + rand() * 0.083
          : 0.008 + rand() * 0.022
      const x = side * (0.059 + 0.024 * r)
      const y = 0.045 - drop
      const pts = [
        [part + side * r * 0.01, 0.102, 0.015],
        [
          part + side * (0.009 + 0.034 * r),
          0.094 + rand() * 0.014,
          0.064 - 0.025 * r,
        ],
        [
          part * 0.55 + side * (0.019 + 0.043 * r),
          0.071 + rand() * 0.011,
          0.096 - r * r * 0.022,
        ],
        [x * 0.66, 0.042 - 0.019 * r, 0.104 - 0.021 * r],
        [x, 0.022 - 0.027 * r, 0.081 - 0.035 * r],
        [x + side * (0.01 * rand() - 0.006), y, 0.083 - 0.025 * r],
      ]
      if (male) {
        const sweep = /洪凱|柏勻|欽|添福/.test(name)
        const w = side * (sweep ? 0.022 + 0.052 * r : 0.071 * r)
        pts[2][0] = part * 0.61 + w * 0.55
        pts[2][1] += 0.009 * rand()
        pts[3] = [
          w * 0.81 - 0.003,
          0.061 - 0.016 * r + 0.009 * rand(),
          0.1 - 0.025 * r * r,
        ]
        pts[4] = [w, 0.038 - 0.013 * r + 0.011 * rand(), 0.094 - 0.027 * r * r]
        pts[5] = [
          w + 0.008 * side + 0.006 * rand(),
          sweep ? 0.029 - 0.037 * r + 0.017 * rand() : 0.008 + 0.024 * rand(),
          0.088 - 0.028 * r * r,
        ]
        bundle(base, tint(), pts, 0.006 + 0.006 * rand(), 0.74)
        continue
      }
      if (loose) {
        for (const p of pts) p[1] -= 0.06
        pts[4][0] *= 0.84
        pts[4][2] += 0.011
        pts[3][0] *= 0.68
        pts[3][2] += 0.006
        pts[3][1] -= 0.013 * rand()
      }
      bundle(loose ? moving : base, tint(), pts, loose ? 0.0026 : 0.009, 0.5)
    }
    if (name === '米米' || name === '林巧茵')
      ball(base, hair, side * 0.086, 0.074, -0.06, 0.039, 0.04, 0.046, 6)
    if (name === '蘇以棠' && side === 1)
      box(
        base,
        0xce983b,
        0.084,
        0.025,
        0.064,
        0.008,
        0.008,
        0.05,
        0.003,
      ).rotation.x = 0.38
    if (ghost)
      for (let i = 0; i < 16; i++) {
        const x = side * (0.007 + 0.062 * rand())
        wire(
          moving,
          tint(),
          [
            [0.005 * side, 0.054, 0.051],
            [x * 0.71, -0.014, 0.099],
            [x, -0.081, 0.111],
            [x + 0.015 * sin(i), -0.233, 0.124],
            [x + 0.021 * cos(i), -0.38 - rand() * 0.17, 0.158],
          ],
          0.0004 + 0.001 * rand(),
          6,
          true,
        )
      }
    if (!male)
      for (let i = 0; i < 10; i++) {
        const r = rand(),
          length = 0.038 + rand() * 0.067
        wire(
          moving,
          tint(),
          [
            [part, 0.038, 0.06],
            [part + side * r * 0.029, 0.016, 0.093],
            [side * (0.016 + r * 0.042), -0.028 + r * 0.015, 0.105 - r * 0.011],
            [side * (0.054 + r * 0.015), -0.072, 0.09 - r * 0.012],
            [side * (0.06 + r * 0.014), -0.07 - length, 0.074],
          ],
          0.00042 + 0.00055 * rand(),
          6,
          true,
        )
      }
    weld(moving)
  }
  if (tied || (old && !male))
    ball(base, hair, 0, -0.055, -0.118, 0.057, 0.049, 0.051, 6)
  if (name === '紀映禾' || name === '媽媽') {
    for (let j = 0; j < 3; j++) {
      const pts = []
      for (let i = 0; i < 24; i++) {
        const a = i * 1.25 + j * 2.094,
          r = 0.016 * (1 - i * 0.021)
        pts.push([
          0.11 + r * sin(a),
          0.62 - i * 0.015,
          -0.122 + 0.276 * Math.min(1, i / 9) + r * cos(a),
        ])
      }
      bundle(parent, tint(), pts, 0.021, 0.86)
    }
  } else if (tied && name !== '米米')
    for (let i = 0; i < 9; i++) {
      bundle(
        base,
        tint(),
        [
          [0, -0.038, -0.114],
          [0.03 * cos(i), -0.095, -0.15],
          [0.038 * sin(i), -0.16, -0.14],
          [0.05 * sin(i), -0.26 - rand() * 0.05, -0.134],
        ],
        0.023,
        0.78,
      )
    }
  return locks
}
