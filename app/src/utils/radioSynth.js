// Синтезатор номерної радіостанції «0000 кГц» на чистому Web Audio API.
// Без зовнішніх аудіофайлів: білий/рожевий шум ефіру + низький гудок (UVB-76) + примарна шкатулка.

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
        this.masterGain = this.ctx.createGain()
        this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime)
        this.masterGain.gain.linearRampToValueAtTime(0.28, this.ctx.currentTime + 0.6)

        this.analyser = this.ctx.createAnalyser()
        this.analyser.fftSize = 256
        this.masterGain.connect(this.analyser)
        this.analyser.connect(this.ctx.destination)

        // 1. Фоновий шум ефіру (короткі хвилі)
        const bufferSize = this.ctx.sampleRate * 2
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
        const data = noiseBuffer.getChannelData(0)
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * 0.25
        }
        const noiseSource = this.ctx.createBufferSource()
        noiseSource.buffer = noiseBuffer
        noiseSource.loop = true

        const bandpass = this.ctx.createBiquadFilter()
        bandpass.type = 'bandpass'
        bandpass.frequency.value = 1150
        bandpass.Q.value = 1.4

        const noiseGain = this.ctx.createGain()
        noiseGain.gain.value = 0.22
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
            filter.frequency.value = 540

            g.gain.setValueAtTime(0.001, now)
            g.gain.linearRampToValueAtTime(0.18, now + 0.04)
            g.gain.setValueAtTime(0.18, now + 0.62)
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
                g.gain.linearRampToValueAtTime(0.09, now + idx * 0.42 + 0.02)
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
            try {
                oldCtx.close()
            } catch {
                // ignore
            }
        }
    }
}

export function playCwBeep(freq = 680, durationMs = 110) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (!AudioCtx) return
        const ctx = new AudioCtx()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = freq
        const now = ctx.currentTime
        const dur = Math.max(0.04, durationMs / 1000)
        gain.gain.setValueAtTime(0.001, now)
        gain.gain.linearRampToValueAtTime(0.16, now + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now)
        osc.stop(now + dur + 0.02)
        setTimeout(() => {
            try { ctx.close() } catch { /* ignore */ }
        }, Math.max(250, durationMs + 160))
    } catch {
        // ignore audio errors
    }
}

const AI_RESPONSE_SPEECH =
    'Кто-то подключился к частоте. Не выключай. Этот архив никто не начинал. Все голоса до тебя — лишь записи тех, кто так же звал на помощь. Посмотри в перехваченные записи. Ты здесь не один.'

export function playIncomingResponseAudio({ onEnded } = {}) {
    let stopped = false
    let ctx = null
    let endTimer = null

    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (AudioCtx) {
            ctx = new AudioCtx()
            const now = ctx.currentTime
            const totalDur = 7.4

            const master = ctx.createGain()
            master.gain.setValueAtTime(0.001, now)
            master.gain.linearRampToValueAtTime(0.24, now + 0.08)
            master.gain.setValueAtTime(0.24, now + totalDur - 0.9)
            master.gain.exponentialRampToValueAtTime(0.001, now + totalDur)
            master.connect(ctx.destination)

            // 1. Щелчок реле + 0.4s пауза на вибірці
            const clickOsc = ctx.createOscillator()
            const clickGain = ctx.createGain()
            clickOsc.type = 'square'
            clickOsc.frequency.setValueAtTime(1480, now)
            clickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.045)
            clickGain.gain.setValueAtTime(0.22, now)
            clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
            clickOsc.connect(clickGain)
            clickGain.connect(master)
            clickOsc.start(now)
            clickOsc.stop(now + 0.06)

            // 2. Короткохвильовий шум після 0.4s мертвої тиші
            const bufLen = Math.floor(ctx.sampleRate * (totalDur - 0.4))
            const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
            const data = buf.getChannelData(0)
            for (let i = 0; i < bufLen; i++) {
                data[i] = (Math.random() * 2 - 1) * 0.28
            }
            const noise = ctx.createBufferSource()
            noise.buffer = buf
            const bp = ctx.createBiquadFilter()
            bp.type = 'bandpass'
            bp.frequency.setValueAtTime(980, now + 0.4)
            bp.frequency.linearRampToValueAtTime(1320, now + totalDur - 1)
            bp.Q.value = 1.8
            const nGain = ctx.createGain()
            nGain.gain.value = 0.22
            noise.connect(bp)
            bp.connect(nGain)
            nGain.connect(master)
            noise.start(now + 0.4)

            // 3. Низька несуча 106 Hz + повільні металеві формантні обертони
            const carrier = ctx.createOscillator()
            const cGain = ctx.createGain()
            carrier.type = 'sawtooth'
            carrier.frequency.setValueAtTime(106, now + 0.4)
            carrier.frequency.linearRampToValueAtTime(99, now + totalDur)
            const lp = ctx.createBiquadFilter()
            lp.type = 'lowpass'
            lp.frequency.value = 390
            cGain.gain.value = 0.14
            carrier.connect(lp)
            lp.connect(cGain)
            cGain.connect(master)
            carrier.start(now + 0.4)
            carrier.stop(now + totalDur)

            const formantFreqs = [330, 293.66, 261.63, 246.94]
            formantFreqs.forEach((f, idx) => {
                const startAt = now + 0.9 + idx * 1.45
                const osc = ctx.createOscillator()
                const g = ctx.createGain()
                osc.type = 'triangle'
                osc.frequency.setValueAtTime(f, startAt)
                osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 9, startAt)
                g.gain.setValueAtTime(0.001, startAt)
                g.gain.linearRampToValueAtTime(0.11, startAt + 0.22)
                g.gain.exponentialRampToValueAtTime(0.001, startAt + 1.25)
                osc.connect(g)
                g.connect(master)
                osc.start(startAt)
                osc.stop(startAt + 1.3)
            })
        }
    } catch {
        // graceful fallback if Web Audio unavailable
    }

    try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel()
            const utter = new SpeechSynthesisUtterance(AI_RESPONSE_SPEECH)
            utter.rate = 0.78
            utter.pitch = 0.72
            utter.volume = 0.92
            const voices = window.speechSynthesis.getVoices?.() || []
            const preferred = voices.find((v) => /^ru|^uk/i.test(v.lang))
            if (preferred) utter.voice = preferred
            utter.lang = preferred?.lang || 'ru-RU'
            window.speechSynthesis.speak(utter)
        }
    } catch {
        // graceful fallback if speech synthesis unavailable
    }

    endTimer = setTimeout(() => {
        if (!stopped && onEnded) onEnded()
    }, 7600)

    return () => {
        stopped = true
        if (endTimer) clearTimeout(endTimer)
        try {
            if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel()
            }
        } catch { /* ignore */ }
        if (ctx) {
            const old = ctx
            ctx = null
            try { old.close() } catch { /* ignore */ }
        }
    }
}

export function playSyntheticIntercept(presetIndex = 0, { onEnded } = {}) {
    let stopped = false
    let ctx = null
    let endTimer = null
    const baseFreqs = [132, 680, 98]
    const base = baseFreqs[presetIndex % baseFreqs.length]
    const dur = 3.6

    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (AudioCtx) {
            ctx = new AudioCtx()
            const now = ctx.currentTime
            const master = ctx.createGain()
            master.gain.setValueAtTime(0.001, now)
            master.gain.linearRampToValueAtTime(0.22, now + 0.08)
            master.gain.setValueAtTime(0.22, now + dur - 0.5)
            master.gain.exponentialRampToValueAtTime(0.001, now + dur)
            master.connect(ctx.destination)

            const bufLen = Math.floor(ctx.sampleRate * dur)
            const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
            const data = buf.getChannelData(0)
            for (let i = 0; i < bufLen; i++) {
                data[i] = (Math.random() * 2 - 1) * 0.28
            }
            const noise = ctx.createBufferSource()
            noise.buffer = buf
            const bp = ctx.createBiquadFilter()
            bp.type = 'bandpass'
            bp.frequency.value = presetIndex === 1 ? 1400 : 880
            bp.Q.value = 1.6
            const nGain = ctx.createGain()
            nGain.gain.value = 0.25
            noise.connect(bp)
            bp.connect(nGain)
            nGain.connect(master)
            noise.start(now)

            if (presetIndex === 1) {
                // CW SOS pattern
                const seq = [0, 0.14, 0.28, 0.58, 0.86, 1.14, 1.54, 1.68, 1.82]
                seq.forEach((offset, idx) => {
                    const isDash = idx >= 3 && idx <= 5
                    const t = now + 0.3 + offset
                    const len = isDash ? 0.2 : 0.08
                    const osc = ctx.createOscillator()
                    const g = ctx.createGain()
                    osc.type = 'sine'
                    osc.frequency.value = base
                    g.gain.setValueAtTime(0.001, t)
                    g.gain.linearRampToValueAtTime(0.28, t + 0.01)
                    g.gain.exponentialRampToValueAtTime(0.001, t + len)
                    osc.connect(g)
                    g.connect(master)
                    osc.start(t)
                    osc.stop(t + len + 0.02)
                })
            } else {
                const osc = ctx.createOscillator()
                const lfo = ctx.createOscillator()
                const lfoGain = ctx.createGain()
                const lp = ctx.createBiquadFilter()
                osc.type = 'sawtooth'
                osc.frequency.setValueAtTime(base, now)
                osc.frequency.linearRampToValueAtTime(base * 0.86, now + dur)
                lfo.frequency.value = presetIndex === 0 ? 3.2 : 1.7
                lfoGain.gain.value = 14
                lfo.connect(lfoGain)
                lfoGain.connect(osc.frequency)
                lp.type = 'lowpass'
                lp.frequency.value = 520
                osc.connect(lp)
                lp.connect(master)
                osc.start(now)
                lfo.start(now)
                osc.stop(now + dur)
                lfo.stop(now + dur)
            }
        }
    } catch {
        // ignore
    }

    endTimer = setTimeout(() => {
        if (!stopped && onEnded) onEnded()
    }, dur * 1000 + 120)

    return () => {
        stopped = true
        if (endTimer) clearTimeout(endTimer)
        if (ctx) {
            const old = ctx
            ctx = null
            try { old.close() } catch { /* ignore */ }
        }
    }
}
