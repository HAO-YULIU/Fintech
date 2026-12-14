import { bounds } from './route.js'
export function layout(zone) {
  const blocks = [],
    [X, Z] = bounds[zone]
  function add(kind, x, z, w, d, h = 2.95, meta) {
    blocks.push({ kind, x, z, w, d, h, meta })
  }
  if (zone === 'court') {
    add('temple', 0, -14, 14, 4, 5)
    add('incense', 0, -11.4, 2, 1.1, 1)
    for (let x of [-6.1, -3.5, 3.5, 6.1]) add('column', x, -9.4, 0.6, 0.6, 4)
    for (let x of [-16, 16]) {
      for (let j = 0; j < 3; j++)
        add(
          'wing',
          x,
          -10 + j * 10,
          1.8,
          9.8,
          4,
          (x < 0
            ? ['邱家', '廟務室', '布告欄']
            : ['膳房', '活動中心', '慈安樓'])[j],
        )
      for (let z of [-14, -6, 4, 14])
        add('column', x * 0.78, z, 0.45, 0.45, 3.65)
    }
    for (let x of [-7, -2.35, 2.35, 7])
      for (let z of [-2, 4, 10])
        add(
          'table',
          x,
          z,
          2.75,
          2.75,
          0.9,
          (z === -2 ? 1 : z === 4 ? 5 : 9) + Math.round((x + 7) / 4.67),
        )
    add('wing', 11, -15, 8, 1.4, 3.6, '膳房')
    add('wing', -11, -15, 8, 1.4, 3.6, '西側殿')
    add('sign', -11.7, 9, 0.38, 3, 2.3, '值日表')
    add('files', 14, -2, 1.2, 3, 0.9)
    add('files', -14, 2, 1.2, 3, 0.9)
    for (let x of [-3, 3]) add('column', x, 15, 0.8, 0.8, 4.6)
  }
  if (zone === 'inn' || zone === 'old') {
    const dorm = zone === 'inn'
    for (let s of [-1, 1]) {
      const gaps = dorm ? (s < 0 ? [-7] : []) : s < 0 ? [-8, 6] : [-6, 4, 12]
      let left = -X
      for (let gap of [...gaps, X + 1.25]) {
        let end = gap - 1.25
        add('wall', (left + end) / 2, s * 2, end - left, 0.16)
        left = gap + 1.25
      }
      add('wall', 0, s * 8.8, 2 * X, 0.25)
    }
    add('wall', -X, 0, 0.2, 18)
    add('wall', X, 0, 0.2, 18)
    if (dorm) {
      add('wall', -11, -5, 0.2, 6)
      add('wall', -3, -5, 0.2, 6)
      for (let x of [-10.2, -3.9]) add('bed', x, -6.9, 1.36, 3, 0.62)
      add('water', 9, -1.46, 0.8, 0.72, 1.7)
      add('bars', 14, 0, 0.2, 4)
    } else {
      add('wall', -2, -5.3, 0.25, 6.6)
      add('files', -10, -8, 3, 1, 0.85)
      add('shelf', -5, -8, 2, 1.2, 2.3)
      add('shelf', 4, -8, 3, 1.2, 2.6)
      add('files', 10, -6, 2, 1, 0.9)
      add('bed', -7, 7.6, 3, 1.75, 0.72)
      add('shelf', 2, 8, 3, 1.25, 1)
      add('wall', 11, 6, 0.2, 4.8)
      add('bars', 16, 0, 0.2, 4)
    }
  }
  if (zone === 'home') {
    for (let s of [-1, 1]) {
      add('wall', s * 6.9, 0, 0.2, 14)
      add('wall', 0, s * 6.9, 14, 0.2)
    }
    add('wall', 1, -4, 0.2, 6)
    add('wall', 1, 4, 0.2, 5)
    add('files', 5, -3, 1.4, 3, 0.8)
    add('files', -4.7, 1, 2.2, 2, 0.9)
    add('shelf', 5, 6, 3, 1, 2.5)
    add('bed', 4, -6, 3, 1.4, 0.6)
  }
  if (zone === 'tea') {
    add('hut', 0, -19, 9, 3, 3.3)
    for (let j = 0; j < 4; j++) {
      let z = 7 - j * 5
      add('hedge', 0, z, j === 2 ? 9 : 6, 3.1, 1.25)
      for (let s of [-1, 1])
        add(
          'hedge',
          s * (j % 2 === 0 ? 12 : 13),
          z,
          j % 2 === 0 ? 8 : 6,
          3.3,
          1.45,
        )
    }
    for (let s of [-1, 1]) add('hedge', s * 10, 14, 12, 3.7, 1.4)
  }
  function clear(x, z, r = 0.32) {
    if (Math.abs(x) > X - r || Math.abs(z) > Z - r) return false
    return !blocks.some(
      (o) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r,
    )
  }
  function walk(a, dx, dz) {
    if (clear(a.x + dx, a.z)) a.x += dx
    if (clear(a.x, a.z + dz)) a.z += dz
  }
  // Shared navigation for the spirit, journal and hints. No path crosses a wall.
  function line(a, b) {
    let count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 5)
    for (let k = 1; k <= count; k++)
      if (
        !clear(
          a.x + ((b.x - a.x) * k) / count,
          a.z + ((b.z - a.z) * k) / count,
          0.31,
        )
      )
        return false
    return true
  }
  const cols = 4 * X + 1,
    size = cols * (4 * Z + 1),
    pass = new Uint8Array(size)
  const cell = (n) => ({
    x: (n % cols) * 0.5 - X,
    z: Math.floor(n / cols) * 0.5 - Z,
  })
  for (let n = 0; n < size; n++) {
    const p = cell(n)
    pass[n] = +clear(p.x, p.z, 0.34)
  }
  function near(p) {
    let id = Math.round((p.x + X) * 2) + cols * Math.round((p.z + Z) * 2)
    if (pass[id]) return id
    let min = Infinity,
      best = 0
    pass.forEach((yes, n) => {
      if (yes) {
        const c = cell(n),
          d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2
        if (d < min) {
          best = n
          min = d
        }
      }
    })
    return best
  }
  function path(a, b) {
    const start = near(a),
      end = near(b),
      q = [start],
      prev = new Int16Array(size).fill(-1)
    prev[start] = start
    for (let n of q) {
      if (n === end) break
      for (let d of [cols, -cols, 1, -1])
        if (pass[n + d] && prev[n + d] === -1) {
          q.push(n + d)
          prev[n + d] = n
        }
    }
    if (prev[end] < 0) return []
    const arr = []
    for (let n = end; n !== start; n = prev[n]) arr.push(cell(n))
    arr.push(cell(start))
    return arr.reverse()
  }
  return { blocks, clear, walk, line, path, X, Z }
}
