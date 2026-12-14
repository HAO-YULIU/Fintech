import test from 'node:test'
import assert from 'node:assert/strict'
import { layout } from '../src/layout.js'
import {
  points,
  steps,
  portals,
  nextExit,
  runs,
  zones,
  chapter,
  relics,
  victory,
} from '../src/route.js'
import { puzzle, initial, press, solve } from '../src/puzzles.js'
import fs from 'node:fs'
const worlds = Object.fromEntries(Object.keys(zones).map((z) => [z, layout(z)]))
test('reachable portals and objective markers in all chapters', () => {
  const text = JSON.parse(fs.readFileSync('src/lines.json'))
  for (const [i, [k, c, , first, , second]] of steps.entries()) {
    assert.ok(chapter[c])
    for (const j of [...first, ...second]) assert.ok(text[j])
    const [zone, x, z] = points[k],
      nav = worlds[zone]
    for (const room in worlds) {
      const doors = portals(room, i)
      if (room !== zone && doors.length) assert.ok(nextExit(room, zone, i))
      for (let e of doors)
        assert.ok(worlds[room].clear(e.x, e.z), 'blocked entrance ' + e.label)
    }
    const entrances = portals(zone, i)
    if (!entrances.length) entrances.push({ x: 0, z: 12 })
    assert.ok(nav.clear(x, z), k + ' is obstructed')
    for (let from of entrances) {
      const route = nav.path(from, { x, z })
      assert.ok(route.length, 'no route to ' + k)
      assert.ok(route.every((q) => nav.clear(q.x, q.z)))
    }
  }
})
test('chases start inside walkable space and can reach safety', () => {
  for (const [i, [room, x, z, , gx, gz]] of Object.entries(runs)) {
    const w = worlds[room],
      [_, tx, tz] = points[steps[i][0]]
    assert.ok(w.clear(x, z) && w.clear(gx, gz))
    assert.ok(w.path({ x, z }, { x: gx, z: gz }).length)
    assert.ok(w.path({ x, z }, { x: tx, z: tz }).length)
  }
})
test('all difficulty variants have a reachable answer with actual controls', () => {
  for (const [, , , before, k] of steps) {
    if (!k || ['run', 'end', 'return'].includes(k)) continue
    for (let d = 0; d < 3; d++) {
      let q = puzzle(k, d),
        v = initial(q)
      assert.ok(!solve(q, v))
      if (q.type === 'tiles') {
        let ok = false
        for (let n = 0; n < 2 ** q.n; n++) {
          let a = v
          for (let i = 0; i < q.n; i++) if ((n >> i) & 1) a = press(q, a, i)
          if (solve(q, a)) {
            ok = true
            break
          }
        }
        assert.ok(ok, k)
      } else {
        for (const [i, n] of q.answer.entries()) {
          if (q.type === 'dial') {
            for (let j = 0; j < n; j++) v = press(q, v, i)
          } else {
            assert.ok(q.cards[n])
            v = press(q, v, n)
          }
        }
        assert.ok(solve(q, v), k)
      }
    }
  }
})
test('fourth ending needs the interview, original tape and all three belongings', () => {
  const s = { i: 26, notes: [17, 22], items: Object.keys(relics) }
  assert.ok(victory(s))
  for (let k of s.items)
    assert.ok(!victory({ ...s, items: s.items.filter((v) => v !== k) }))
  for (let k of s.notes) assert.ok(!victory({ ...s, notes: [k] }))
})
