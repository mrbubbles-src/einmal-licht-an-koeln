// The entire game is playable offline. All tones, textures and the short
// stereo room response are synthesised here when the browser permits playback.
export type Voice = 'felt' | 'box' | 'bass' | 'harp' | 'glass' | 'bronze'

// Frequency ratio, relative level and relative decay time. The beat between
// the detuned pairs is what gives the struck notes their moving tail.
const partials: Record<Voice, number[][]> = {
  felt: [
    [1, 1, 1],
    [2.001, 0.306, 0.62],
    [3.005, 0.148, 0.49],
    [4.023, 0.043, 0.22],
    [6.055, 0.052, 0.11],
  ],
  box: [
    [1, 1, 1],
    [2.007, 0.26, 0.56],
    [3.037, 0.059, 0.537],
    [5.396, 0.207, 0.28],
    [8.712, 0.035, 0.057],
  ],
  bass: [
    [1, 1, 1],
    [1.999, 0.56, 0.864],
    [3.008, 0.245, 0.37],
    [4, 0.166, 0.35],
    [5, 0.082, 0.154],
  ],
  harp: [
    [1, 1, 1],
    [2.001, 0.48, 0.698],
    [3.005, 0.18, 0.39],
    [4.008, 0.082, 0.22],
    [7.014, 0.06, 0.154],
  ],
  glass: [
    [1, 1, 1],
    [1.003, 0.414, 0.81],
    [2.011, 0.231, 0.71],
    [3.012, 0.151, 0.54],
    [4.194, 0.118, 0.24],
  ],
  bronze: [
    [0.502, 0.41, 1],
    [1, 0.87, 0.91],
    [1.004, 0.34, 0.81],
    [1.196, 0.58, 0.7],
    [1.501, 0.311, 0.57],
    [2.004, 0.46, 0.52],
    [2.692, 0.139, 0.43],
    [3.171, 0.153, 0.32],
    [4.14, 0.085, 0.18],
    [5.46, 0.103, 0.08],
  ],
}
const hz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)
const floor = 0.00001

export class Orchestra {
  readonly ctx: AudioContext
  readonly score: GainNode
  readonly sound: GainNode
  readonly voice: GainNode
  private gate: GainNode
  private noise: AudioBuffer
  private strings: PeriodicWave
  private standby = 0

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    const master = ctx.createDynamicsCompressor()
    master.threshold.value = -15
    master.ratio.value = 3
    master.knee.value = 9
    master.release.value = 0.24
    master.attack.value = 0.006
    const room = ctx.createConvolver()
    const response = ctx.createBuffer(2, Math.round(ctx.sampleRate * 2.15), ctx.sampleRate)
    for (let i = 0; i < 2; i++) {
      const channel = response.getChannelData(i)
      let previous = 0
      for (let j = Math.round(0.018 * ctx.sampleRate); j < response.length; j++) {
        previous = previous * 0.394 + (Math.random() * 2 - 1) * 0.606
        channel[j] = previous * (1 - j / response.length) ** 3.65
      }
    }
    room.buffer = response
    const wet = ctx.createGain(),
      mix = ctx.createGain()
    wet.gain.value = 0.304
    this.gate = ctx.createGain()
    this.gate.gain.value = 0
    this.score = ctx.createGain()
    this.sound = ctx.createGain()
    this.voice = ctx.createGain()
    this.voice.connect(master)
    this.score.connect(mix)
    this.sound.connect(mix)
    mix.connect(room).connect(wet).connect(master)
    mix.connect(master).connect(this.gate).connect(ctx.destination)
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate)
    const n = this.noise.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
    this.strings = ctx.createPeriodicWave(
      new Float32Array(9),
      new Float32Array([0, 1, 0.445, 0.393, 0.23, 0.14, 0.08, 0.059, 0.027])
    )
  }
  // Observe only the game mix during the sound test. No microphone or
  // device output is accessible here. Some WebViews restrict analysis.
  monitorOutput() {
    try {
      const meter = this.ctx.createAnalyser()
      meter.fftSize = 8192
      const samples = new Float32Array(meter.fftSize)
      this.gate.connect(meter)
      return {
        signal: () => {
          try {
            meter.getFloatTimeDomainData(samples)
            return samples.some((sample) => Math.abs(sample) > 0.000001)
          } catch {
            return undefined
          }
        },
        disconnect: () => this.gate.disconnect(meter),
      }
    } catch {
      return undefined
    }
  }
  play(value: boolean, leavingMobile = false) {
    clearTimeout(this.standby)
    if (value && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
    const now = this.ctx.currentTime
    const gain = this.gate.gain
    if (value) {
      // Only a preceding fade can have scheduled a future zero.
      if (this.standby) gain.cancelScheduledValues(now)
      this.standby = 0
      gain.setTargetAtTime(1, now, 0.018)
      return
    }
    // Mobile browsers can freeze JS timers in the app switcher. Schedule
    // silence on the final mix (including reverb) while we still have time.
    const fade = leavingMobile ? 0.04 : 0.18
    gain.setTargetAtTime(0, now, fade / 10)
    gain.setValueAtTime(0, now + fade)
    this.standby = window.setTimeout(() => {
      if (this.ctx.state === 'running') void this.ctx.suspend().catch(() => {})
    }, leavingMobile ? 60 : 180)
  }
  mix(music: number, effects: number, initial = false, fade = 0.029) {
    // Set both gains before opening the gate, including on the very first tap.
    if (initial) {
      this.score.gain.value = music
      this.sound.gain.value = effects
      this.voice.gain.value = effects
      return
    }
    this.score.gain.setTargetAtTime(music, this.ctx.currentTime, fade)
    this.sound.gain.setTargetAtTime(effects, this.ctx.currentTime, 0.029)
    this.voice.gain.setTargetAtTime(effects, this.ctx.currentTime, 0.029)
  }
  private pan(amount: number, bus: AudioNode) {
    const field = this.ctx.createStereoPanner()
    field.pan.value = Math.min(0.94, Math.max(-0.94, amount))
    field.connect(bus)
    return field
  }
  pluck(
    voice: Voice,
    pitch: number,
    when: number,
    volume: number,
    duration: number,
    pan = 0,
    bus = this.sound
  ) {
    const c = this.ctx,
      start = c.currentTime + when
    const field = this.pan(pan, bus)
    const freq = hz(pitch)
    for (const [ratio, strength, decay] of partials[voice]) {
      if (freq * ratio > Math.min(13500, c.sampleRate * 0.45)) continue
      const note = c.createOscillator(),
        env = c.createGain()
      note.frequency.value = freq * ratio
      const peak = volume * strength
      const attack = voice === 'bass' ? 0.027 : voice === 'bronze' ? 0.016 : 0.006
      const end = start + duration * decay
      env.gain.setValueAtTime(floor, start)
      env.gain.linearRampToValueAtTime(peak, start + attack)
      env.gain.exponentialRampToValueAtTime(peak * 0.145, start + duration * decay * 0.444)
      env.gain.exponentialRampToValueAtTime(floor, end)
      note.connect(env).connect(field)
      note.start(start)
      note.stop(end + 0.021)
    }
  }

  // Breathed bow strokes with slightly different pitch on either side.
  bow(pitch: number, when: number, level: number, duration: number, pan: number) {
    const c = this.ctx,
      t = c.currentTime + when
    for (const side of [-1, 1]) {
      const note = c.createOscillator(),
        env = c.createGain()
      note.setPeriodicWave(this.strings)
      note.frequency.value = hz(pitch)
      note.detune.setValueAtTime(side * 5.7 - 4, t)
      note.detune.linearRampToValueAtTime(side * 3.1, t + 0.35)
      note.detune.linearRampToValueAtTime(side * 5.7, t + duration)
      env.gain.setValueAtTime(floor, t)
      env.gain.linearRampToValueAtTime(level * 0.68, t + duration * 0.24)
      env.gain.linearRampToValueAtTime(level * 0.526, t + duration * 0.703)
      env.gain.exponentialRampToValueAtTime(floor, t + duration)
      note.connect(env).connect(this.pan(pan + side * 0.258, this.score))
      note.start(t)
      note.stop(t + duration + 0.01)
    }
  }
  air(from: number, to: number, when: number, duration: number, volume: number, pan = 0, bus = this.sound) {
    const c = this.ctx,
      t = c.currentTime + when
    const source = c.createBufferSource(),
      filter = c.createBiquadFilter(),
      env = c.createGain()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.Q.value = 1.28
    filter.frequency.setValueAtTime(from, t)
    filter.frequency.exponentialRampToValueAtTime(to, t + duration)
    env.gain.setValueAtTime(floor, t)
    env.gain.linearRampToValueAtTime(volume, t + duration * 0.327)
    env.gain.exponentialRampToValueAtTime(floor, t + duration)
    source.connect(filter).connect(env).connect(this.pan(pan, bus))
    source.start(t, Math.random() * Math.max(0, 2.95 - duration))
    source.stop(t + duration + 0.02)
  }
  horn() {
    const c = this.ctx,
      t = c.currentTime + 0.072
    for (const [pitch, level] of [
      [50, 0.112],
      [57, 0.071],
      [62, 0.039],
      [69, 0.016],
    ]) {
      const o = c.createOscillator(),
        env = c.createGain()
      const f = hz(pitch)
      o.frequency.setValueAtTime(f * 0.923, t)
      o.frequency.linearRampToValueAtTime(f, t + 0.089)
      o.frequency.linearRampToValueAtTime(f * 0.977, t + 0.68)
      env.gain.setValueAtTime(floor, t)
      env.gain.linearRampToValueAtTime(level, t + 0.068)
      env.gain.linearRampToValueAtTime(level * 0.62, t + 0.418)
      env.gain.exponentialRampToValueAtTime(floor, t + 0.98)
      o.connect(env).connect(this.pan(0.25, this.sound))
      o.start(t)
      o.stop(t + 1)
    }
    this.air(471, 1368, 0.06, 1.56, 0.063, 0.17)
  }
}
