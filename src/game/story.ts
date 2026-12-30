// Duration is the silent reading time and the span of the animated shot.
// Both recordings share the same cuts. Their breaths are already in the
// audio, so we add only brief holds for the wind, the flight and the ending.
export const storyKey = 'koeln.intro.v1'
export const scenes = [
  {
    speaker: 'mia',
    words: [
      'Oma, wie hast du denn ganz Köln auf den Küchentisch gekriegt?',
      'Gran, how did you fit all of Cologne on the kitchen table?',
    ],
    duration: 11.9,
    lead: 1.32,
    after: 0.06,
    still: 5.7,
    offset: 0,
    length: 5.4,
  },
  {
    speaker: 'oma',
    words: ['Ich hab’s gestrickt, Mia. Sogar den Rhein.', 'I knitted it, Mia. Even the Rhine.'],
    duration: 8.3,
    lead: 0.04,
    after: 0.05,
    still: 15.4,
    offset: 5.4,
    length: 4.9,
  },
  {
    speaker: 'mia',
    words: ['Und wie gehen die Lichter an?', 'How do we turn the lights on?'],
    duration: 7.1,
    lead: 0.04,
    after: 0.03,
    still: 23.5,
    offset: 10.3,
    length: 3.1,
  },
  {
    speaker: 'oma',
    words: [
      'Für jeden Wunsch, den wir vorlesen, leuchtet ein Fenster.',
      'Every time we read a wish out loud, a window lights up.',
    ],
    duration: 10.4,
    lead: 0.04,
    after: 0.13,
    still: 31.8,
    offset: 13.4,
    length: 6,
  },
  {
    speaker: 'mia',
    words: ['Ich wünsche mir … eine Waffel für uns zwei!', 'I wish for … a waffle we can share!'],
    duration: 9.2,
    lead: 0.05,
    after: 0.32,
    still: 42.85,
    offset: 19.4,
    length: 4.6,
  },
  {
    speaker: 'mia',
    words: ['Oma, der Wind! Der Dom ribbelt sich auf!', 'Gran, the wind! The cathedral’s coming undone!'],
    duration: 9.3,
    lead: 0.46,
    after: 0.12,
    still: 50.34,
    offset: 24,
    length: 4.2,
  },
  {
    speaker: 'oma',
    words: ['Mia, schau! Unsere Wünsche fliegen davon!', 'Look, Mia! Our wishes are flying away!'],
    duration: 10.2,
    lead: 0.58,
    after: 0.08,
    still: 63.38,
    offset: 28.2,
    length: 4.8,
  },
  {
    speaker: 'mia',
    words: [
      'Wenn mein Wunsch fliegen kann, kann mein Brief das auch!',
      'If my wish can fly, so can my letter!',
    ],
    duration: 10.9,
    lead: 0.04,
    after: 0.04,
    still: 74.9,
    offset: 33,
    length: 4.7,
  },
  {
    speaker: 'oma',
    words: ['Warte, Mia! Ich knote dir noch den Faden dran.', 'Wait, Mia! Let me tie this thread to it.'],
    duration: 9.4,
    lead: 0.04,
    after: 0.46,
    still: 82.64,
    offset: 37.7,
    length: 5.6,
  },
  {
    speaker: 'oma',
    words: [
      'Guck mal, Mia! Er näht die Häuser wieder zusammen!',
      'Look, Mia! It’s stitching the houses back together!',
    ],
    duration: 10.7,
    lead: 0.87,
    after: 0.15,
    still: 94.8,
    offset: 43.3,
    length: 5.6,
  },
  {
    speaker: 'mia',
    words: ['Einmal Licht an, Köln!', 'Lights on, Cologne!'],
    duration: 7.4,
    lead: 0.08,
    after: 1.1,
    still: 101.2,
    offset: 48.9,
    length: 3,
  },
] as const

export const starts = scenes.map((_, i) => scenes.slice(0, i).reduce((s, c) => s + c.duration, 0))

// Seconds to animation cues. Negative cues stage the family at the table.
// The wind, the paper hinges and the first stitch keep their own keyframes.
const animation = [
  [0, -4],
  [11.9, -3],
  [20.2, -2],
  [27.3, -1],
  [37.7, -0.4],
  [41.78, 0],
  [42.66, 0.104],
  [45.86, 0.756],
  [46.9, 0.797],
  [48.36, 1.08],
  [53.8, 1.73],
  [55.2, 1.803],
  [58.1, 2.21],
  [61.6, 2.577],
  [65.6, 2.635],
  [69.55, 3.024],
  [75, 3.36],
  [76.9, 3.39],
  [82.45, 3.736],
  [85.2, 3.79],
  [88.8, 4.27],
  [92, 4.66],
  [93.9, 4.844],
  [98.54, 4.9],
  [104.8, 4.922],
]
export function filmFrame(seconds: number) {
  for (let i = 1; i < animation.length; i++) {
    const [end, b] = animation[i]
    if (seconds <= end) {
      const [start, a] = animation[i - 1]
      return a + (b - a) * Math.max(0, (seconds - start) / (end - start))
    }
  }
  return animation[animation.length - 1][1]
}
export class Story {
  page = 0
  private elapsed = 0
  private rate = 1
  private motionScale = 1
  private clock = 0
  private exitTime = 0
  paused = false
  readonly firstFlight: boolean
  readonly still: boolean
  constructor(firstFlight: boolean, reduced: boolean) {
    this.firstFlight = firstFlight
    this.still = reduced
  }
  get line() {
    return scenes[this.page]
  }
  get speechTime() {
    return this.elapsed - this.line.lead
  }
  get caption() {
    return this.still || this.paused || this.speechTime >= 0
  }
  get fading() {
    return (
      !this.paused && !this.still && !this.last && this.elapsed >= this.line.duration - 0.32 * this.rate
    )
  }
  get ambient() {
    return this.still ? this.line.still : this.clock
  }
  private get shot() {
    if (this.still) return this.line.still
    return starts[this.page] + this.line.duration - (this.line.duration - this.elapsed) * this.motionScale
  }
  get seconds() {
    return this.shot + this.exitTime
  }
  get frame() {
    return filmFrame(this.shot)
  }
  // A device can grant playback after the reading clock has advanced.
  // Stretch the rest of the shot once so the whole sentence still fits.
  followVoice(remaining: number) {
    if (this.line.duration - this.elapsed < remaining + 0.02) this.retell()
    const left = this.line.duration - this.elapsed
    if (left < remaining + 0.02) return false
    this.rate = Math.max(1, left / (remaining + this.line.after))
    return true
  }
  readSilently() {
    this.rate = 1
  }
  retell() {
    if (this.speechTime <= 0) return
    // A language switch repeats this sentence, never the action. Stretch
    // the rest of the shot across the translation and keep breathing.
    this.motionScale *= (this.line.duration - this.elapsed) / (this.line.duration - this.line.lead)
    this.elapsed = this.line.lead
    this.readSilently()
  }
  get last() {
    return this.page === scenes.length - 1
  }
  advance(dt: number, exiting = false) {
    if (this.paused) return false
    this.clock += dt
    if (exiting) {
      this.exitTime += dt
      return false
    }
    for (;;) {
      const remaining = (this.line.duration - this.elapsed) / this.rate
      if (dt + 1e-8 < remaining) {
        this.elapsed += dt * this.rate
        return false
      }
      if (this.last) {
        this.elapsed = this.line.duration
        return true
      }
      dt = Math.max(0, dt - remaining)
      this.rate = this.motionScale = 1
      this.elapsed = 0
      this.page++
    }
  }
}
