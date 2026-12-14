import test from 'node:test'
import assert from 'node:assert/strict'
import { MenuTap } from '../src/controls.js'
import { travel, shudder, lunge } from '../src/motion.js'

const button = {},
  event = {
    pointerId: 17,
    button: 0,
    isPrimary: true,
    clientX: 42,
    clientY: 22,
    detail: 1,
    timeStamp: 150,
  }
test('reject drags, secondary touches, joystick use, cancelled and stale taps', () => {
  const tap = new MenuTap()
  for (const [start, busy] of [
    [event, true],
    [{ ...event, isPrimary: false }, false],
  ]) {
    tap.start(start, button, busy)
    tap.end(event, button)
    assert.ok(!tap.accept(event, button))
  }
  for (const disrupt of [
    () => tap.move({ ...event, clientX: 60 }),
    () => tap.reset(),
    () => tap.start({ ...event, isPrimary: false }, button, false),
  ]) {
    tap.start(event, button, false)
    disrupt()
    tap.end(event, button)
    assert.ok(!tap.accept(event, button))
  }
  tap.start(event, button, false)
  tap.end(event, button)
  assert.ok(!tap.accept({ ...event, timeStamp: 990 }, button))
})
test('one deliberate tap activates only its original button, keyboard still works', () => {
  const tap = new MenuTap()
  for (const target of [{}, button]) {
    tap.start(event, button, false)
    tap.end(event, button)
    assert.equal(tap.accept(event, target), target === button)
    assert.ok(!tap.accept(event, target))
  }
  assert.ok(tap.accept({ detail: 0 }, button))
})
test('foot travel stops without reversing and impact cues settle', () => {
  for (const action of ['pass', 'run', 'arrive', 'feet']) {
    let last = 0
    for (let i = 0; i < 1200; i++) {
      const { weight, distance } = travel(action, i / 100)
      assert.ok(distance >= last && weight >= 0 && weight <= 1)
      last = distance
    }
    assert.equal(travel(action, 12).weight, 0)
  }
  assert.equal(lunge(1), 1)
  assert.equal(shudder(0.3), 0)
  assert.ok(Math.abs(shudder(3)) < 1e-8)
})
