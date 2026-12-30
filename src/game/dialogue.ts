import type { Orchestra } from './instruments.ts'
import type { Story } from './story.ts'

const tracks = [
  new URL('./dialogue/kitchen-de.mp3', import.meta.url).href,
  new URL('./dialogue/kitchen-en.mp3', import.meta.url).href,
]

// Drive the felt mouth from this language's actual syllables. Look a little
// ahead to account for the difference between displaying and hearing a cue.
function mouth(buffer: AudioBuffer, time: number) {
  const samples = buffer.getChannelData(0)
  const first = Math.max(0, Math.floor((time - 0.045) * buffer.sampleRate))
  const end = Math.min(samples.length, first + Math.round(0.083 * buffer.sampleRate))
  let sum = 0
  for (let n = first; n < end; n += 4) sum += samples[n] * samples[n]
  const rms = Math.sqrt((sum * 4) / Math.max(1, end - first))
  return Math.min(1, Math.sqrt(Math.max(0, rms - 0.008) * 5.97))
}

interface Take {
  gain: GainNode
  source: AudioBufferSourceNode
  start: number
}

export class Dialogue {
  private cache = new Map<number, AudioBuffer>()
  private loading = new Set<number>()
  private language = 0
  private attempted = false
  private page = -1
  private elapsed = 0
  private active?: Take

  enter(language: 0 | 1) {
    this.stop()
    this.language = language
    this.page = -1
    this.attempted = false
  }
  get playing() {
    return !!this.active
  }
  async prepare(ctx: AudioContext, language: number) {
    if (this.cache.has(language) || this.loading.has(language)) return
    this.attempted = true
    this.loading.add(language)
    try {
      const response = await fetch(tracks[language])
      if (!response.ok) return
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      this.cache.set(language, buffer)
    } catch {
      // The pictures and speech bubbles are complete on their own, even
      // when a browser blocks the decoder or a mobile connection drops.
    } finally {
      this.loading.delete(language)
    }
  }
  stop() {
    const take = this.active
    if (!take) return
    this.active = undefined
    const now = take.source.context.currentTime
    this.elapsed = Math.max(0, now - take.start)
    take.gain.gain.setTargetAtTime(0, now, 0.005)
    take.source.stop(now + 0.026)
  }
  private play(o: Orchestra, buffer: AudioBuffer, story: Story) {
    const source = o.ctx.createBufferSource(),
      gain = o.ctx.createGain()
    const { offset, length } = story.line
    const at = o.ctx.currentTime
    source.buffer = buffer
    gain.gain.value = 0
    gain.gain.setTargetAtTime(1, at, 0.006)
    source.connect(gain).connect(o.voice)
    const take = { source, gain, start: at - this.elapsed }
    this.active = take
    source.onended = () => {
      if (this.active === take) {
        this.elapsed = length
        this.active = undefined
      }
      source.disconnect()
      gain.disconnect()
    }
    source.start(at, offset + this.elapsed, length - this.elapsed)
  }

  update(story: Story, orchestra: Orchestra | undefined, audible: boolean) {
    if (story.page !== this.page) {
      this.stop()
      this.page = story.page
      this.elapsed = 0
    }
    const audio = this.cache.get(this.language)
    if (!audio && orchestra && !this.attempted)
      void this.prepare(orchestra.ctx, this.language)
    const { offset, length } = story.line
    const position = story.speechTime
    if (story.paused || !audible) {
      this.stop()
      if (!audible) story.readSilently()
    } else if (position >= 0 && orchestra && audio && !this.active && this.elapsed < length) {
      if (story.followVoice(length - this.elapsed)) this.play(orchestra, audio, story)
    }
    const t = this.active
      ? this.active.source.context.currentTime - this.active.start
      : story.paused && this.elapsed > 0
        ? this.elapsed
        : position
    if (story.still || this.elapsed >= length || t < 0 || t >= length) return 0
    if (audio) return mouth(audio, t + offset)
    return t < 0.24 || t > length - 0.42
      ? 0
      : Math.max(0, Math.sin(t * 16) * 0.32 + 0.328 + 0.17 * Math.sin(t * 33))
  }
}
