// Синтезатор номерної радіостанції «0000 кГц» та звуковий рушій фіналу (Web Audio API + Web Speech API).
// Без зовнішніх аудіофайлів: спільний розблокований AudioContext із компресором,
// чітко чутний ефірний шум, гудок UVB-76 та процедурний формантний «примарний голос».

let sharedAudioCtx = null
let sharedOutputNode = null
let activeUtterance = null
let speechDelayTimer = null

export function unlockRadioAudio() {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null

    try {
        if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
            sharedAudioCtx = new AudioCtx()
            const comp = sharedAudioCtx.createDynamicsCompressor()
            comp.threshold.value = -14
            comp.knee.value = 18
            comp.ratio.value = 4
            comp.attack.value = 0.01
            comp.release.value = 0.18
            comp.connect(sharedAudioCtx.destination)
            sharedOutputNode = comp
        }

        if (sharedAudioCtx.state === 'suspended') {
            const p = sharedAudioCtx.resume()
            if (p && typeof p.catch === 'function') p.catch(() => {})
        }

        // 1-семпловий тихий буфер для гарантованого розблокування аудіо в межах user gesture
        const silent = sharedAudioCtx.createBuffer(1, 1, sharedAudioCtx.sampleRate)
        const src = sharedAudioCtx.createBufferSource()
        src.buffer = silent
        src.connect(sharedAudioCtx.destination)
        src.start(0)
    } catch {
        // ignore unlock errors
    }

    return sharedAudioCtx
}

export function isAudioUnlocked() {
    return Boolean(sharedAudioCtx && sharedAudioCtx.state === 'running')
}

function getOutputNode(ctx) {
    return sharedOutputNode && sharedAudioCtx === ctx ? sharedOutputNode : ctx.destination
}

function scheduleFormantSyllable(ctx, dest, startAt, dur, pitchHz, f1, f2, gainAmt = 0.44) {
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const mix = ctx.createGain()
    const bp1 = ctx.createBiquadFilter()
    const bp2 = ctx.createBiquadFilter()
    const sum = ctx.createGain()
    const env = ctx.createGain()

    osc1.type = 'sawtooth'
    osc1.frequency.setValueAtTime(pitchHz, startAt)
    osc1.frequency.linearRampToValueAtTime(pitchHz * 0.94, startAt + dur)

    osc2.type = 'square'
    osc2.frequency.setValueAtTime(pitchHz * 1.007, startAt)
    osc2.frequency.linearRampToValueAtTime(pitchHz * 0.935, startAt + dur)

    mix.gain.value = 0.5

    bp1.type = 'bandpass'
    bp1.frequency.setValueAtTime(f1, startAt)
    bp1.Q.value = 5.5

    bp2.type = 'bandpass'
    bp2.frequency.setValueAtTime(f2, startAt)
    bp2.Q.value = 6.5

    sum.gain.value = 1.6

    env.gain.setValueAtTime(0.001, startAt)
    env.gain.linearRampToValueAtTime(gainAmt, startAt + Math.min(0.04, dur * 0.28))
    env.gain.setValueAtTime(gainAmt * 0.85, startAt + dur * 0.72)
    env.gain.exponentialRampToValueAtTime(0.001, startAt + dur)

    osc1.connect(mix)
    osc2.connect(mix)
    mix.connect(bp1)
    mix.connect(bp2)
    bp1.connect(sum)
    bp2.connect(sum)
    sum.connect(env)
    env.connect(dest)

    osc1.start(startAt)
    osc2.start(startAt)
    osc1.stop(startAt + dur + 0.03)
    osc2.stop(startAt + dur + 0.03)
}

export class NumbersStationSynth {
    constructor() {
        this.ctx = null
        this.masterGain = null
        this.analyser = null
        this.buzzTimer = null
        this.chimeTimer = null
        this.rafId = null
        this.running = false
    }

    start(canvasEl = null) {
        if (this.running) return
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return

        this.ctx = new AudioCtx()
        if (this.ctx.state === 'suspended') {
            const p = this.ctx.resume()
            if (p && typeof p.catch === 'function') p.catch(() => {})
        }

        this.masterGain = this.ctx.createGain()
        this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime)
        this.masterGain.gain.linearRampToValueAtTime(0.45, this.ctx.currentTime + 0.5)

        this.analyser = this.ctx.createAnalyser()
        this.analyser.fftSize = 256
        this.masterGain.connect(this.analyser)
        this.analyser.connect(this.ctx.destination)

        // 1. Фоновий шум ефіру (короткі хвилі)
        const bufferSize = this.ctx.sampleRate * 2
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
        const data = noiseBuffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.3
        }
        const noiseSource = this.ctx.createBufferSource()
        noiseSource.buffer = noiseBuffer
        noiseSource.loop = true

        const bandpass = this.ctx.createBiquadFilter()
        bandpass.type = 'bandpass'
        bandpass.frequency.value = 1150
        bandpass.Q.value = 1.4

        const noiseGain = this.ctx.createGain()
        noiseGain.gain.value = 0.28
        noiseSource.connect(bandpass)
        bandpass.connect(noiseGain)
        noiseGain.connect(this.masterGain)
        noiseSource.start()

        // 2. Ритмічний низький гудок (стиль UVB-76 / 4625 кГц)
        const triggerBuzz = () => {
            if (!this.ctx || !this.running) return
            const now = this.ctx.currentTime
            const osc = this.ctx.createOscillator()
            const osc2 = this.ctx.createOscillator()
            const g = this.ctx.createGain()
            const filter = this.ctx.createBiquadFilter()

            osc.type = 'sawtooth'
            osc.frequency.setValueAtTime(106, now)
            osc2.type = 'square'
            osc2.frequency.setValueAtTime(109.5, now)

            filter.type = 'lowpass'
            filter.frequency.value = 600

            g.gain.setValueAtTime(0.001, now)
            g.gain.linearRampToValueAtTime(0.28, now + 0.04)
            g.gain.setValueAtTime(0.28, now + 0.62)
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.72)

            osc.connect(filter)
            osc2.connect(filter)
            filter.connect(g)
            g.connect(this.masterGain)

            osc.start(now)
            osc2.start(now)
            osc.stop(now + 0.75)
            osc2.stop(now + 0.75)
        }

        triggerBuzz()
        this.buzzTimer = setInterval(triggerBuzz, 1300)

        // 3. Примарні ноти шкатулки (алюзія на Swedish Rhapsody)
        const notes = [523.25, 493.88, 392.0, 440.0]
        const triggerChime = () => {
            if (!this.ctx || !this.running) return
            const now = this.ctx.currentTime
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator()
                const g = this.ctx.createGain()
                osc.type = 'sine'
                const detune = (Math.random() - 0.5) * 14
                osc.frequency.setValueAtTime(freq, now + idx * 0.42)
                osc.detune.setValueAtTime(detune, now + idx * 0.42)

                g.gain.setValueAtTime(0.001, now + idx * 0.42)
                g.gain.linearRampToValueAtTime(0.14, now + idx * 0.42 + 0.02)
                g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.42 + 0.9)

                osc.connect(g)
                g.connect(this.masterGain)
                osc.start(now + idx * 0.42)
                osc.stop(now + idx * 0.42 + 0.95)
            })
        }

        this.chimeTimer = setInterval(triggerChime, 8500)
        this.running = true

        if (canvasEl) {
            this.drawScope(canvasEl)
        }
    }

    drawScope(canvasEl) {
        if (!canvasEl || !this.analyser) return
        const ctx2d = canvasEl.getContext('2d')
        if (!ctx2d) return

        const bufferLength = this.analyser.frequencyBinCount
        const dataArray = new Uint8Array(bufferLength)

        const render = () => {
            if (!this.running || !this.analyser) return
            this.rafId = requestAnimationFrame(render)
            this.analyser.getByteTimeDomainData(dataArray)

            const w = canvasEl.width
            const h = canvasEl.height
            ctx2d.fillStyle = '#061108'
            ctx2d.fillRect(0, 0, w, h)

            ctx2d.strokeStyle = '#12381a'
            ctx2d.lineWidth = 1
            ctx2d.beginPath()
            ctx2d.moveTo(0, h / 2)
            ctx2d.lineTo(w, h / 2)
            ctx2d.stroke()

            ctx2d.strokeStyle = '#33ff66'
            ctx2d.lineWidth = 2
            ctx2d.beginPath()
            const sliceWidth = w / bufferLength
            let x = 0
            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0
                const y = (v * h) / 2
                if (i === 0) ctx2d.moveTo(x, y)
                else ctx2d.lineTo(x, y)
                x += sliceWidth
            }
            ctx2d.lineTo(w, h / 2)
            ctx2d.stroke()
        }

        render()
    }

    stop() {
        this.running = false
        if (this.buzzTimer) {
            clearInterval(this.buzzTimer)
            this.buzzTimer = null
        }
        if (this.chimeTimer) {
            clearInterval(this.chimeTimer)
            this.chimeTimer = null
        }
        if (this.rafId) {
            cancelAnimationFrame(this.rafId)
            this.rafId = null
        }
        if (this.ctx) {
            const oldCtx = this.ctx
            this.ctx = null
            this.analyser = null
            this.masterGain = null
            try { oldCtx.close() } catch { /* ignore */ }
        }
    }
}

export function playCwBeep(freq = 680, durationMs = 110) {
    try {
        const ctx = unlockRadioAudio()
        if (!ctx) return
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        const now = ctx.currentTime
        const dur = Math.max(0.045, durationMs / 1000)
        gain.gain.setValueAtTime(0.001, now)
        gain.gain.linearRampToValueAtTime(0.42, now + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
        osc.connect(gain)
        gain.connect(getOutputNode(ctx))
        osc.start(now)
        osc.stop(now + dur + 0.025)
    } catch {
        // ignore audio errors
    }
}

const AI_RESPONSE_SPEECH =
    'Ты слышишь? Если ты дошёл сюда, значит архив снова кого-то дождался. Я не знаю, кто это построил. Здесь нет ни одного автора — только те, кто раньше выходил на эту волну. Твоя запись уже в перехваченных. Послушай остальных. Ты здесь не один.'

export function speakIncomingResponse({ onEnded } = {}) {
    let stopped = false
    let endTimer = null

    try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            if (speechDelayTimer) {
                clearTimeout(speechDelayTimer)
                speechDelayTimer = null
            }

            const startSpeak = () => {
                if (stopped) return
                try {
                    const utter = new SpeechSynthesisUtterance(AI_RESPONSE_SPEECH)
                    utter.volume = 1.0
                    utter.rate = 0.82
                    utter.pitch = 0.72
                    const voices = window.speechSynthesis.getVoices?.() || []
                    const preferred = voices.find((v) => /^ru|^uk/i.test(v.lang))
                    if (preferred) {
                        utter.voice = preferred
                        utter.lang = preferred.lang
                    } else {
                        utter.lang = 'ru-RU'
                    }
                    utter.onend = () => {
                        if (activeUtterance === utter) activeUtterance = null
                        if (!stopped && onEnded) onEnded()
                    }
                    utter.onerror = () => {
                        if (activeUtterance === utter) activeUtterance = null
                    }
                    activeUtterance = utter
                    window.speechSynthesis.speak(utter)
                } catch {
                    // ignore speech errors
                }
            }

            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
                window.speechSynthesis.cancel()
                speechDelayTimer = setTimeout(startSpeak, 80)
            } else {
                startSpeak()
            }
        }
    } catch {
        // graceful fallback if speech synthesis unavailable
    }

    endTimer = setTimeout(() => {
        if (!stopped && onEnded) onEnded()
    }, 10500)

    return () => {
        stopped = true
        if (endTimer) clearTimeout(endTimer)
        if (speechDelayTimer) {
            clearTimeout(speechDelayTimer)
            speechDelayTimer = null
        }
        try {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel()
            }
            activeUtterance = null
        } catch { /* ignore */ }
    }
}

// 4 формантні фрази (імітація примарного голосу крізь SSB-перешкоди, працює навіть без OS TTS)
const GHOST_SYLLABLES = [
    // Фраза 1
    { t: 0.85, d: 0.24, p: 118, f1: 420, f2: 1180 },
    { t: 1.14, d: 0.20, p: 114, f1: 540, f2: 1620 },
    { t: 1.38, d: 0.30, p: 108, f1: 360, f2: 960 },
    { t: 1.72, d: 0.26, p: 104, f1: 680, f2: 1240 },
    // Фраза 2
    { t: 2.40, d: 0.22, p: 116, f1: 320, f2: 2050 },
    { t: 2.66, d: 0.28, p: 112, f1: 720, f2: 1120 },
    { t: 2.98, d: 0.24, p: 106, f1: 480, f2: 1750 },
    { t: 3.26, d: 0.20, p: 102, f1: 340, f2: 920 },
    { t: 3.50, d: 0.34, p: 99,  f1: 580, f2: 1420 },
    // Фраза 3
    { t: 4.35, d: 0.22, p: 122, f1: 640, f2: 1280 },
    { t: 4.62, d: 0.26, p: 115, f1: 380, f2: 1890 },
    { t: 4.92, d: 0.24, p: 110, f1: 460, f2: 1040 },
    { t: 5.20, d: 0.32, p: 105, f1: 740, f2: 1360 },
    { t: 5.56, d: 0.26, p: 101, f1: 350, f2: 880 },
    // Фраза 4
    { t: 6.30, d: 0.25, p: 116, f1: 440, f2: 1680 },
    { t: 6.60, d: 0.28, p: 109, f1: 620, f2: 1180 },
    { t: 6.94, d: 0.24, p: 104, f1: 330, f2: 940 },
    { t: 7.22, d: 0.44, p: 98,  f1: 490, f2: 1280 },
]

export function playIncomingResponseAudio({ onEnded, onAudioState } = {}) {
    let stopped = false
    let endTimer = null
    let master = null

    const ctx = unlockRadioAudio()
    if (onAudioState) {
        onAudioState(ctx ? ctx.state : 'unavailable')
    }

    if (ctx) {
        try {
            const now = ctx.currentTime
            const totalDur = 8.6

            master = ctx.createGain()
            master.gain.setValueAtTime(0.001, now)
            master.gain.linearRampToValueAtTime(0.72, now + 0.03)
            master.gain.setValueAtTime(0.72, now + totalDur - 0.8)
            master.gain.exponentialRampToValueAtTime(0.001, now + totalDur)
            master.connect(getOutputNode(ctx))

            // 1. 0.00–0.22s: різкий squelch + клацання реле підключення до частоти
            const sqLen = Math.floor(ctx.sampleRate * 0.22)
            const sqBuf = ctx.createBuffer(1, sqLen, ctx.sampleRate)
            const sqData = sqBuf.getChannelData(0)
            for (let i = 0; i < sqLen; i++) {
                sqData[i] = (Math.random() * 2 - 1) * 0.7
            }
            const sqSrc = ctx.createBufferSource()
            sqSrc.buffer = sqBuf
            const sqBp = ctx.createBiquadFilter()
            sqBp.type = 'bandpass'
            sqBp.frequency.value = 1650
            sqBp.Q.value = 1.2
            const sqGain = ctx.createGain()
            sqGain.gain.setValueAtTime(0.42, now)
            sqGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
            sqSrc.connect(sqBp)
            sqBp.connect(sqGain)
            sqGain.connect(master)
            sqSrc.start(now)

            const relayOsc = ctx.createOscillator()
            const relayGain = ctx.createGain()
            relayOsc.type = 'square'
            relayOsc.frequency.setValueAtTime(1380, now)
            relayOsc.frequency.exponentialRampToValueAtTime(260, now + 0.14)
            relayGain.gain.setValueAtTime(0.32, now)
            relayGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
            relayOsc.connect(relayGain)
            relayGain.connect(master)
            relayOsc.start(now)
            relayOsc.stop(now + 0.19)

            // 2. 0.22–0.62s: мертва пауза 0.4s, потім 0.62–8.6s короткохвильовий ефір
            const staticStart = now + 0.62
            const staticDur = totalDur - 0.62
            const stLen = Math.floor(ctx.sampleRate * staticDur)
            const stBuf = ctx.createBuffer(1, stLen, ctx.sampleRate)
            const stData = stBuf.getChannelData(0)
            for (let i = 0; i < stLen; i++) {
                stData[i] = (Math.random() * 2 - 1) * 0.48
            }
            const noise = ctx.createBufferSource()
            noise.buffer = stBuf
            const bp = ctx.createBiquadFilter()
            bp.type = 'bandpass'
            bp.frequency.setValueAtTime(1050, staticStart)
            bp.frequency.linearRampToValueAtTime(1450, now + totalDur - 0.8)
            bp.Q.value = 1.6
            const nGain = ctx.createGain()
            nGain.gain.value = 0.28
            noise.connect(bp)
            bp.connect(nGain)
            nGain.connect(master)
            noise.start(staticStart)

            // 3. Чітко чутна несуча 108 Hz (відлуння UVB-76)
            const carrier = ctx.createOscillator()
            const carrier2 = ctx.createOscillator()
            const lp = ctx.createBiquadFilter()
            const cGain = ctx.createGain()
            carrier.type = 'sawtooth'
            carrier.frequency.setValueAtTime(108, staticStart)
            carrier.frequency.linearRampToValueAtTime(99, now + totalDur)
            carrier2.type = 'triangle'
            carrier2.frequency.setValueAtTime(111, staticStart)
            lp.type = 'lowpass'
            lp.frequency.value = 440
            cGain.gain.value = 0.22
            carrier.connect(lp)
            carrier2.connect(lp)
            lp.connect(cGain)
            cGain.connect(master)
            carrier.start(staticStart)
            carrier2.start(staticStart)
            carrier.stop(now + totalDur)
            carrier2.stop(now + totalDur)

            // 4. Формантний синтезований «примарний голос» (завжди чутний, навіть без OS TTS)
            for (const syl of GHOST_SYLLABLES) {
                scheduleFormantSyllable(ctx, master, now + syl.t, syl.d, syl.p, syl.f1, syl.f2, 0.48)
            }

            if (ctx.state === 'suspended' && onAudioState) {
                ctx.resume().then(() => {
                    if (!stopped) onAudioState(ctx.state)
                }).catch(() => {})
            }
        } catch {
            // ignore synthesis errors
        }
    }

    // 5. Додатковий шар OS Web Speech API (з фіксом бага Chrome same-tick cancel+speak і GC)
    try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            if (speechDelayTimer) {
                clearTimeout(speechDelayTimer)
                speechDelayTimer = null
            }

            const startSpeak = () => {
                if (stopped) return
                try {
                    const utter = new SpeechSynthesisUtterance(AI_RESPONSE_SPEECH)
                    utter.volume = 1.0
                    utter.rate = 0.80
                    utter.pitch = 0.68
                    const voices = window.speechSynthesis.getVoices?.() || []
                    const preferred = voices.find((v) => /^ru|^uk/i.test(v.lang))
                    if (preferred) {
                        utter.voice = preferred
                        utter.lang = preferred.lang
                    } else {
                        utter.lang = 'ru-RU'
                    }
                    utter.onend = () => {
                        if (activeUtterance === utter) activeUtterance = null
                    }
                    utter.onerror = () => {
                        if (activeUtterance === utter) activeUtterance = null
                    }
                    activeUtterance = utter
                    window.speechSynthesis.speak(utter)
                } catch {
                    // ignore speech errors
                }
            }

            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
                window.speechSynthesis.cancel()
                speechDelayTimer = setTimeout(startSpeak, 80)
            } else {
                startSpeak()
            }
        }
    } catch {
        // graceful fallback if speech synthesis unavailable
    }

    endTimer = setTimeout(() => {
        if (!stopped && onEnded) onEnded()
    }, 8800)

    return () => {
        stopped = true
        if (endTimer) clearTimeout(endTimer)
        if (speechDelayTimer) {
            clearTimeout(speechDelayTimer)
            speechDelayTimer = null
        }
        try {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel()
            }
            activeUtterance = null
        } catch { /* ignore */ }
        if (master && ctx) {
            try {
                const t = ctx.currentTime
                master.gain.cancelScheduledValues(t)
                master.gain.setValueAtTime(Math.max(0.001, master.gain.value), t)
                master.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
                setTimeout(() => {
                    try { master.disconnect() } catch { /* ignore */ }
                }, 120)
            } catch {
                try { master.disconnect() } catch { /* ignore */ }
            }
        }
    }
}

export function playSyntheticIntercept(presetIndex = 0, { onEnded } = {}) {
    let stopped = false
    let endTimer = null
    let master = null
    const baseFreqs = [132, 680, 98]
    const base = baseFreqs[presetIndex % baseFreqs.length]
    const dur = 3.8

    const ctx = unlockRadioAudio()
    if (ctx) {
        try {
            const now = ctx.currentTime
            master = ctx.createGain()
            master.gain.setValueAtTime(0.001, now)
            master.gain.linearRampToValueAtTime(0.65, now + 0.06)
            master.gain.setValueAtTime(0.65, now + dur - 0.5)
            master.gain.exponentialRampToValueAtTime(0.001, now + dur)
            master.connect(getOutputNode(ctx))

            const bufLen = Math.floor(ctx.sampleRate * dur)
            const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
            const data = buf.getChannelData(0)
            for (let i = 0; i < bufLen; i++) {
                data[i] = (Math.random() * 2 - 1) * 0.42
            }
            const noise = ctx.createBufferSource()
            noise.buffer = buf
            const bp = ctx.createBiquadFilter()
            bp.type = 'bandpass'
            bp.frequency.value = presetIndex === 1 ? 1400 : 960
            bp.Q.value = 1.6
            const nGain = ctx.createGain()
            nGain.gain.value = 0.28
            noise.connect(bp)
            bp.connect(nGain)
            nGain.connect(master)
            noise.start(now)

            if (presetIndex === 1) {
                // CW SOS pattern
                const seq = [0, 0.16, 0.32, 0.62, 0.92, 1.22, 1.64, 1.80, 1.96]
                seq.forEach((offset, idx) => {
                    const isDash = idx >= 3 && idx <= 5
                    const t = now + 0.3 + offset
                    const len = isDash ? 0.22 : 0.085
                    const osc = ctx.createOscillator()
                    const g = ctx.createGain()
                    osc.type = 'sine'
                    osc.frequency.value = base
                    g.gain.setValueAtTime(0.001, t)
                    g.gain.linearRampToValueAtTime(0.45, t + 0.01)
                    g.gain.exponentialRampToValueAtTime(0.001, t + len)
                    osc.connect(g)
                    g.connect(master)
                    osc.start(t)
                    osc.stop(t + len + 0.02)
                })
            } else {
                // Ефірна несуча + формантний шепіт
                const osc = ctx.createOscillator()
                const lfo = ctx.createOscillator()
                const lfoGain = ctx.createGain()
                const lp = ctx.createBiquadFilter()
                const cg = ctx.createGain()
                osc.type = 'sawtooth'
                osc.frequency.setValueAtTime(base, now)
                osc.frequency.linearRampToValueAtTime(base * 0.86, now + dur)
                lfo.frequency.value = presetIndex === 0 ? 3.2 : 1.7
                lfoGain.gain.value = 14
                lfo.connect(lfoGain)
                lfoGain.connect(osc.frequency)
                lp.type = 'lowpass'
                lp.frequency.value = 540
                cg.gain.value = 0.24
                osc.connect(lp)
                lp.connect(cg)
                cg.connect(master)
                osc.start(now)
                lfo.start(now)
                osc.stop(now + dur)
                lfo.stop(now + dur)

                const whisperPlan = presetIndex === 0
                    ? [
                        { t: 0.45, d: 0.32, p: 128, f1: 480, f2: 1420 },
                        { t: 0.86, d: 0.28, p: 122, f1: 360, f2: 960 },
                        { t: 1.55, d: 0.36, p: 118, f1: 680, f2: 1220 },
                        { t: 2.30, d: 0.48, p: 112, f1: 420, f2: 1100 },
                    ]
                    : [
                        { t: 0.50, d: 0.38, p: 102, f1: 580, f2: 1360 },
                        { t: 1.15, d: 0.26, p: 98,  f1: 350, f2: 1780 },
                        { t: 1.70, d: 0.42, p: 95,  f1: 720, f2: 1140 },
                        { t: 2.55, d: 0.46, p: 92,  f1: 440, f2: 980 },
                    ]
                for (const syl of whisperPlan) {
                    scheduleFormantSyllable(ctx, master, now + syl.t, syl.d, syl.p, syl.f1, syl.f2, 0.46)
                }
            }
        } catch {
            // ignore
        }
    }

    endTimer = setTimeout(() => {
        if (!stopped && onEnded) onEnded()
    }, dur * 1000 + 120)

    return () => {
        stopped = true
        if (endTimer) clearTimeout(endTimer)
        if (master && ctx) {
            try {
                const t = ctx.currentTime
                master.gain.cancelScheduledValues(t)
                master.gain.setValueAtTime(Math.max(0.001, master.gain.value), t)
                master.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
                setTimeout(() => {
                    try { master.disconnect() } catch { /* ignore */ }
                }, 100)
            } catch {
                try { master.disconnect() } catch { /* ignore */ }
            }
        }
    }
}

export function playUnlockRelaySound() {
    try {
        const ctx = unlockRadioAudio()
        if (!ctx) return
        const dest = getOutputNode(ctx)
        const now = ctx.currentTime

        // Тихе клацання механічного реле + двотоновий сигнал фіксації
        const clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.018), ctx.sampleRate)
        const cd = clickBuf.getChannelData(0)
        for (let i = 0; i < cd.length; i++) {
            cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cd.length * 0.25))
        }
        const clickSrc = ctx.createBufferSource()
        clickSrc.buffer = clickBuf
        const cg = ctx.createGain()
        cg.gain.value = 0.16
        clickSrc.connect(cg)
        cg.connect(dest)
        clickSrc.start(now)

        const notes = [
            { f: 440, t: 0.03, d: 0.08 },
            { f: 660, t: 0.10, d: 0.14 },
        ]
        for (const n of notes) {
            const osc = ctx.createOscillator()
            const g = ctx.createGain()
            osc.type = 'triangle'
            osc.frequency.setValueAtTime(n.f, now + n.t)
            g.gain.setValueAtTime(0.001, now + n.t)
            g.gain.linearRampToValueAtTime(0.11, now + n.t + 0.012)
            g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d)
            osc.connect(g)
            g.connect(dest)
            osc.start(now + n.t)
            osc.stop(now + n.t + n.d + 0.02)
        }
    } catch {
        // ignore audio errors
    }
}

export function playHiddenEntryPulse() {
    try {
        if (!isAudioUnlocked()) return
        const ctx = sharedAudioCtx
        if (!ctx) return
        const dest = getOutputNode(ctx)
        const now = ctx.currentTime
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(110, now)
        osc.frequency.exponentialRampToValueAtTime(98, now + 0.28)
        g.gain.setValueAtTime(0.001, now)
        g.gain.linearRampToValueAtTime(0.1, now + 0.04)
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
        osc.connect(g)
        g.connect(dest)
        osc.start(now)
        osc.stop(now + 0.32)
    } catch {
        // ignore audio errors
    }
}
