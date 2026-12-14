import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Director } from '../src/director.js'
import {
  duration,
  introLength,
  openingShots,
  shots,
  shotAt,
  tween,
} from '../src/shots.js'
import { steps } from '../src/route.js'

const lines = JSON.parse(
  readFileSync(new URL('../src/lines.json', import.meta.url), 'utf8'),
)

test('opening and story have ordered cues independent of the path into a scene', () => {
  assert.equal(shotAt(0, true)[2], 'record')
  assert.equal(shotAt(introLength - 0.001, true)[2], 'black')
  for (const [intro, list] of [
    [true, openingShots],
    [false, shots],
  ]) {
    for (const [i, shot] of list.entries()) {
      assert.ok(!i || shot[0] > list[i - 1][0])
      assert.equal(shotAt(shot[0], intro), shot)
    }
  }
  assert.equal(tween(2, 4, 1), 0)
  assert.equal(tween(2, 4, 5), 1)
  assert.equal(tween(2, 4, 3), 0.5)
  for (const step of steps) {
    for (const range of [step[3], step[5]])
      if (range?.length) {
        assert.ok(shotAt(range[0]) && lines[range[1]])
      }
  }
  for (let i = 1; i < lines.length; i++) {
    assert.ok(duration(lines[i]) > 2 && Number.isFinite(duration(lines[i])))
    assert.ok(shotAt(i))
  }
  assert.equal(new Set([374, 397, 418, 438].map((n) => shotAt(n)[2])).size, 4)
})

test('every shot builds a 3D set and camera, animates and releases its geometry', (t) => {
  // Exercise the actual geometry and skeletal animation without a browser GPU.
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const director = new Director({ domElement: { width: 390, height: 844 } })
  let poses
  director.lens.render = (scene, q) => {
    scene.updateMatrixWorld()
    assert.ok(
      [...q.from, ...q.to, q.span, q.power, q.fade].every(Number.isFinite),
    )
    assert.ok(q.span > 0)
    poses = []
    scene.traverse((m) => {
      if (m.isMesh) {
        assert.ok(m.matrixWorld.elements.every(Number.isFinite))
        poses.push(...m.matrixWorld.elements)
      }
    })
    assert.ok(poses.length > 0)
  }
  for (const [intro, list] of [
    [true, openingShots],
    [false, shots],
  ]) {
    for (const [at, , , speaker] of list) {
      const n = intro ? 0 : at
      director.draw({ n, t: at, intro, speaker, u: 0 })
      const before = poses
      director.draw({ n, t: at + 0.73, intro, speaker, u: 0.5 })
      if (speaker) assert.notDeepEqual(poses, before, 'static cast at ' + at)
    }
  }
  director.stop()
  assert.equal(director.take, null)
  assert.equal(director.shot, null)
})

test('children have distinct faces and articulated sleeves during the reunion', (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const director = new Director({ domElement: { width: 844, height: 390 } })
  director.lens.render = () => {}
  director.draw({ n: 478, t: 0, u: 0 })
  const { actors } = director.take
  assert.equal(actors.length, 4)
  const faces = actors.map((actor) => {
    let coordinates
    actor.head.traverse((node) => {
      if (node.geometry?.attributes.feature)
        coordinates = node.geometry.attributes.uv.array
    })
    assert.ok(coordinates?.every(Number.isFinite))
    return coordinates[0]
  })
  assert.equal(new Set(faces).size, 4)
  const sleeve = actors[0].limbs[0].arm.children.find((o) => o.userData.move)
  const pos = sleeve.geometry.attributes.position
  const initial = pos.array.slice()
  director.draw({ n: 479, t: 3, u: 0.5 })
  assert.notDeepEqual(pos.array, initial)
  for (const actor of actors)
    actor.base.traverse((o) => {
      if (o.isMesh)
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  director.clear()
})
