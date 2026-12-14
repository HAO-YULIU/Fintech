// Menu clicks are valid only after a deliberate tap on the same mounted button.
// Safari may dispatch a compatibility click after a touch is released.
export class MenuTap {
  reset() {
    this.down = null
    this.released = null
  }
  start(e, button, busy) {
    this.reset()
    if (!button || busy || e.isPrimary === false || e.button !== 0) return
    this.down = { button, id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  move(e) {
    const p = this.down
    if (
      p &&
      p.id === e.pointerId &&
      Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10
    )
      this.reset()
  }
  end(e, over) {
    this.move(e)
    const p = this.down
    if (p && p.id === e.pointerId) {
      if (p.button === over) this.released = { button: over, time: e.timeStamp }
      this.down = null
    }
  }
  accept(e, button) {
    const tap = this.released
    this.reset()
    if (!e.detail && !e.pointerType) return true // keyboard or accessibility activation
    return (
      tap?.button === button &&
      e.timeStamp >= tap.time &&
      e.timeStamp - tap.time < 800
    )
  }
}
