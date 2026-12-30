// Automated flights can play several thousand notes in a few seconds.
// Keep the real audio clock, instruments and user settings in these pages.
// Intercept only the final Web Audio connection, before any game code runs.
export function silentOutput({ measure = false, readOnlySession = false } = {}) {
  const connect = AudioNode.prototype.connect
  const sample = (window.sample = { contexts: [], routes: [], peak: 0, outputPeak: 0 })
  AudioNode.prototype.connect = function (node, ...args) {
    if (node !== this.context.destination) return connect.call(this, node, ...args)
    const ctx = this.context
    const silent = ctx.createGain()
    silent.gain.value = 0
    sample.contexts.push(ctx)
    if (!measure) {
      connect.call(this, silent, ...args)
      connect.call(silent, node)
      return node
    }
    const before = ctx.createAnalyser()
    const after = ctx.createAnalyser()
    connect.call(this, before, ...args)
    connect.call(before, silent)
    connect.call(silent, after)
    connect.call(after, node)
    const pcm = new Float32Array(before.fftSize)
    const peak = (meter) => {
      meter.getFloatTimeDomainData(pcm)
      return Math.max(Math.max(...pcm), -Math.min(...pcm))
    }
    const timer = setInterval(() => {
      if (ctx.state === 'closed') return clearInterval(timer)
      // Suspended analysers retain the last rendered buffer. It is not a
      // fresh sample of either the music or the silent destination.
      if (ctx.state !== 'running') return
      sample.peak = Math.max(sample.peak, peak(before))
      sample.outputPeak = Math.max(sample.outputPeak, peak(after))
    }, 23)
    return node
  }

  // The browser tests must not take over media playback on the host.
  let route = 'auto'
  Object.defineProperty(navigator, 'audioSession', {
    configurable: true,
    value: {
      get type() {
        return route
      },
      set type(value) {
        if (readOnlySession) throw new Error('read-only ' + value)
        route = value
        sample.routes.push(value)
      },
    },
  })
}

export async function quietPage(browser, options, audio = {}) {
  const page = await browser.newPage(options)
  await page.addInitScript(silentOutput, audio)
  return page
}
