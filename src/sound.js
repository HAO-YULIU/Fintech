// Only synthesized sources. Audio is unlocked by the first tap on iOS.
export class Sound {
  start(volume) {
    if (this.ctx) {
      this.ctx.resume().catch(() => {})
      this.volume(volume)
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const c = (this.ctx = new AC()),
      gain = (this.out = c.createGain())
    gain.connect(c.destination)
    gain.gain.value = volume * 0.68
    const b = (this.buffer = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)),
      a = b.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    this.bg = c.createGain()
    this.bg.connect(gain)
    this.bg.gain.value = 0.46
    const wind = c.createBufferSource()
    wind.buffer = b
    wind.loop = true
    this.filter = c.createBiquadFilter()
    this.filter.frequency.value = 530
    wind.connect(this.filter).connect(this.bg)
    wind.start()
    for (let f of [52, 52.22, 77.8, 104.13]) {
      const o = c.createOscillator(),
        g = c.createGain()
      g.gain.value = 0.046
      o.frequency.value = f
      o.connect(g).connect(this.bg)
      o.start()
    }
  }
  volume(v) {
    if (this.ctx)
      this.out.gain.setTargetAtTime(v * 0.68, this.ctx.currentTime, 0.04)
  }
  ambient(outside, run) {
    if (!this.ctx) return
    this.filter.frequency.setTargetAtTime(
      outside ? 1300 : 420,
      this.ctx.currentTime,
      0.7,
    )
    this.bg.gain.setTargetAtTime(
      run ? 0.18 : outside ? 0.45 : 0.3,
      this.ctx.currentTime,
      0.24,
    )
  }
  note(freq, end, duration, vol, pan = 0, offset = 0, noise = false) {
    if (!this.ctx) return
    let c = this.ctx,
      t = c.currentTime + offset,
      node = noise ? c.createBufferSource() : c.createOscillator(),
      g = c.createGain(),
      s = c.createStereoPanner()
    let tone = node
    if (noise) {
      node.buffer = this.buffer
      tone = c.createBiquadFilter()
      tone.type = 'bandpass'
      tone.Q.value = 0.76
      node.connect(tone)
    }
    tone.frequency.setValueAtTime(freq, t)
    tone.frequency.exponentialRampToValueAtTime(end, t + duration)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, duration * 0.2))
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    s.pan.value = Math.min(1, Math.max(-1, pan))
    tone.connect(g).connect(s).connect(this.out)
    node.start(t)
    node.stop(t + duration + 0.02)
  }
  tap() {
    this.note(700, 360, 0.085, 0.09)
  }
  step(pan = 0, v = 0.2, t = 0) {
    this.note(145, 45, 0.29, v, pan, t)
    this.note(830, 106, 0.23, v * 0.6, pan, t, true)
  }
  knock(pan = 0, t = 0) {
    this.note(370, 185, 0.23, 0.38, pan, t)
    this.note(1750, 360, 0.16, 0.36, pan, t, true)
  }
  ghost(pan = 0, v = 0.5) {
    this.note(690, 152, 0.94, 0.86 * v, pan, 0, true)
    this.note(199, 68, 0.71, 0.32 * v, pan)
    this.step(pan, 0.8 * v, 0.49)
    this.step(pan, 0.75 * v, 0.78)
  }
  shock() {
    this.note(133, 31, 1.8, 0.52)
    this.note(2100, 96, 0.97, 0.45, 0, 0, true)
    for (let f of [380, 404, 590, 811]) this.note(f, f * 1.72, 0.68, 0.083)
  }
  good() {
    ;[330, 494, 659].forEach((f, i) =>
      this.note(f, f * 0.991, 0.9, 0.12, 0, 0.12 * i),
    )
  }
}
