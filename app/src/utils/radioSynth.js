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
