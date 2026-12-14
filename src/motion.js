import { tween } from './shots.js'

// Integrate a trapezoidal speed profile. Both camera and feet follow the same path.
export function travel(action, t) {
  const [length, seconds] =
    action === 'pass'
      ? [2.05, 6.8]
      : action === 'feet'
        ? [0.99, 4]
        : action === 'run'
          ? [3.8, 2.55]
          : [1.63, 3.95]
  const ramp = 0.42
  const speed = length / (seconds - ramp)
  const remaining = Math.max(0, seconds - t)
  const weight = Math.min(1, t / ramp, remaining / ramp)
  const distance =
    t < ramp
      ? (speed * t * t) / (2 * ramp)
      : remaining < ramp
        ? length - (speed * remaining ** 2) / (2 * ramp)
        : speed * (t - ramp / 2)
  return { weight, distance }
}

export const impact = 0.36
export function lunge(u) {
  return (
    0.06 * tween(0, 0.24, u) +
    0.94 * tween(impact, 0.51, u) +
    0.073 *
      Math.sin(15 * (u - 0.51)) *
      tween(0.51, 0.59, u) *
      (1 - tween(0.63, 0.95, u))
  )
}
export const knocks = [0.38, 0.77]
export function shudder(sec) {
  return knocks.reduce((sum, time) => {
    const d = Math.max(0, sec - time)
    return sum + Math.sin(51 * d) * Math.exp(-11 * d)
  }, 0)
}
