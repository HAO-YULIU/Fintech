import test from 'node:test'
import assert from 'node:assert/strict'
import { Haunt, bearing } from '../src/haunt.js'
import { layout } from '../src/layout.js'

const room = layout('inn')
const state = { i: 5, zone: 'inn' }
function walkthrough(soft, nav = room, chapter = state) {
  const h = new Haunt(),
    cues = [],
    frames = []
  const audio = { horror: (...args) => cues.push(args) }
  const p = { x: -7, z: 0, pitch: 0, yaw: Math.PI / 2 }
  for (let i = 0; i < 120; i++) {
    p.x += 0.08
    const f = h.update(chapter, p, nav, 0.04, audio, soft)
    if (f?.figure) {
      assert.ok(nav.line(p, f.figure))
      frames.push({ d: bearing(p, f.figure).distance, kick: f.kick })
    }
  }
  return { frames, cues }
}
test('a corridor rush closes in once, softer mode keeps its distance', () => {
  const hard = walkthrough(false),
    soft = walkthrough(true)
  assert.ok(hard.frames.some((f) => f.d < 1 && f.kick > 0))
  assert.ok(
    soft.frames.length &&
      soft.frames.every((f) => f.d >= 1.849 && f.kick === 0),
  )
  assert.deepEqual(
    hard.cues.map((a) => a[0]),
    ['scratch', 'wet', 'sting'],
  )
  assert.ok(hard.cues.every((a) => Math.abs(a[1]) <= 1))
})
test('no false trails through obstructions or during final listening puzzles', () => {
  assert.equal(
    walkthrough(false, { ...room, line: () => false }).cues.length,
    0,
  )
  const h = new Haunt(),
    sound = { horror: () => assert.fail('unexpected audio') }
  for (const i of [28, 29, 30]) {
    h.enter()
    for (let j = 0; j < 160; j++)
      assert.equal(
        h.update(
          { i, zone: 'old' },
          { x: Math.min(j * 0.1, 3), z: 0, yaw: 0, pitch: 0 },
          layout('old'),
          0.04,
          sound,
        ),
        null,
      )
  }
})
test('sound follows the listener when turning', () => {
  const p = { x: 0, z: 0, yaw: 0 },
    q = { x: 3, z: 0 }
  assert.equal(bearing(p, q).pan, 1)
  p.yaw = Math.PI
  assert.equal(bearing(p, q).pan, -1)
  p.yaw = -Math.PI / 2
  assert.ok(bearing(p, q).front < 0)
})
test('staring at a watcher makes her disappear until a new game', () => {
  const h = new Haunt(),
    s = { i: 1, zone: 'inn' },
    sound = { horror() {} }
  const p = { x: -13, z: 0, pitch: 0, yaw: Math.PI / 2 }
  function walk(i) {
    h.enter()
    p.x = -13
    s.i = i
    let shown = 0
    for (let j = 0; j < 100; j++) {
      p.x += 0.055
      const fx = h.update(s, p, room, 0.04, sound)
      if (fx?.figure) shown++
    }
    return shown
  }
  assert.ok(walk(4) > 0)
  assert.equal(walk(4), 0)
  h.reset()
  assert.ok(walk(4) > 0)
})

test('the wet trail appears one print per impact, never during the earlier visit', () => {
  const h = new Haunt(),
    p = { x: 5, z: 0, yaw: Math.PI / 2, pitch: 0 }
  const cues = [],
    audio = { horror: (...args) => cues.push(args) }
  assert.equal(h.update({ i: 1, zone: 'inn' }, p, room, 0.04, audio).tracks, 0)
  let fx
  for (let k = 0; k < 70; k++) {
    fx = h.update(state, p, room, 0.04, audio)
    assert.equal(fx.tracks, cues.length)
  }
  assert.equal(fx.tracks, 7)
  assert.ok(cues.every(([sound]) => sound === 'wet'))
})
