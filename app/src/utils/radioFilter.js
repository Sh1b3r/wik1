// Короткохвильовий SSB-фільтр у браузері (OfflineAudioContext) — перетворює
// сирий запис із мікрофона на «ефірний» запис частоти 0000.00 kHz у форматі WAV (16 kHz, mono).

function writeString(view, offset, str) {
    for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
    }
}

function encodeMonoWavBlob(samples, sampleRate) {
    const buffer = new ArrayBuffer(44 + samples.length * 2)
    const view = new DataView(buffer)

    writeString(view, 0, 'RIFF')
    view.setUint32(4, 36 + samples.length * 2, true)
    writeString(view, 8, 'WAVE')
    writeString(view, 12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(view, 36, 'data')
    view.setUint32(40, samples.length * 2, true)

    let peak = 0
    for (let i = 0; i < samples.length; i++) {
        const a = Math.abs(samples[i])
        if (a > peak) peak = a
    }
    const norm = peak > 0.01 ? Math.min(2.2, 0.88 / peak) : 1

    for (let i = 0; i < samples.length; i++) {
        const v = Math.max(-1, Math.min(1, samples[i] * norm))
        view.setInt16(44 + i * 2, v * 0x7fff, true)
    }

    return new Blob([buffer], { type: 'audio/wav' })
}

function makeSaturationCurve(amount = 1.9, size = 1024) {
    const curve = new Float32Array(size)
    for (let i = 0; i < size; i++) {
        const x = (i * 2) / (size - 1) - 1
        curve[i] = Math.tanh(x * amount) * 0.78
    }
    return curve
}

function addSquelchBurst(data, sr, startIdx, durSec = 0.055) {
    const len = Math.floor(sr * durSec)
    let lp = 0
    for (let i = 0; i < len && startIdx + i < data.length; i++) {
        const t = i / sr
        const env = Math.pow(1 - i / len, 2.2)
        const white = (Math.random() * 2 - 1) * 0.34
        lp = lp * 0.62 + white * 0.38
        const beep = Math.sin(2 * Math.PI * 1380 * t) * Math.exp(-t * 50) * 0.22
        data[startIdx + i] += (lp + beep) * env
    }
}

export async function applyLiveShortwaveFilter(rawBlob) {
    if (!rawBlob || typeof window === 'undefined') return rawBlob
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext
    if (!AudioCtx || !OfflineCtx) return rawBlob

    let decodeCtx = null
    try {
        const arrayBuf = await rawBlob.arrayBuffer()
        decodeCtx = new AudioCtx()
        const decoded = await decodeCtx.decodeAudioData(arrayBuf.slice(0))
        try { await decodeCtx.close() } catch { /* ignore */ }
        decodeCtx = null

        const targetSr = 16000
        const maxVoiceSec = Math.min(16.0, Math.max(0.4, decoded.duration))
        const leadSec = 0.22
        const tailSec = 0.32
        const totalSec = leadSec + maxVoiceSec + tailSec
        const totalSamples = Math.ceil(targetSr * totalSec)

        const offline = new OfflineCtx(1, totalSamples, targetSr)

        // 1. Голос гравця через смуговий SSB-фільтр (320–3100 Гц) + м'яке насичення + ехо + компресор
        const src = offline.createBufferSource()
        src.buffer = decoded

        const hp = offline.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.value = 320
        hp.Q.value = 0.85

        const lp = offline.createBiquadFilter()
        lp.type = 'lowpass'
        lp.frequency.value = 3100
        lp.Q.value = 0.85

        const shaper = offline.createWaveShaper()
        shaper.curve = makeSaturationCurve(1.85)
        shaper.oversample = '2x'

        const comp = offline.createDynamicsCompressor()
        comp.threshold.value = -16
        comp.knee.value = 18
        comp.ratio.value = 4
        comp.attack.value = 0.01
        comp.release.value = 0.16

        const voiceGain = offline.createGain()
        voiceGain.gain.value = 0.92

        // Легке короткохвильове ехо (65 мс)
        const delay = offline.createDelay(0.2)
        delay.delayTime.value = 0.065
        const echoGain = offline.createGain()
        echoGain.gain.value = 0.13

        src.connect(hp)
        hp.connect(lp)
        lp.connect(shaper)
        shaper.connect(comp)
        comp.connect(voiceGain)
        voiceGain.connect(offline.destination)
        voiceGain.connect(delay)
        delay.connect(echoGain)
        echoGain.connect(offline.destination)

        src.start(leadSec, 0, maxVoiceSec)

        // 2. Тихий короткохвильовий шум ефіру
        const noiseBuf = offline.createBuffer(1, totalSamples, targetSr)
        const nd = noiseBuf.getChannelData(0)
        for (let i = 0; i < totalSamples; i++) {
            nd[i] = Math.random() * 2 - 1
        }
        const noiseSrc = offline.createBufferSource()
        noiseSrc.buffer = noiseBuf
        const noiseBp = offline.createBiquadFilter()
        noiseBp.type = 'bandpass'
        noiseBp.frequency.value = 1250
        noiseBp.Q.value = 1.2
        const noiseGain = offline.createGain()
        noiseGain.gain.value = 0.024
        noiseSrc.connect(noiseBp)
        noiseBp.connect(noiseGain)
        noiseGain.connect(offline.destination)
        noiseSrc.start(0)

        const rendered = await offline.startRendering()
        const out = new Float32Array(rendered.getChannelData(0))

        // Додаємо ледь чутну несучу 106 Гц + клацання шумодава на початку/кінці
        for (let i = 0; i < out.length; i++) {
            out[i] += Math.sin((2 * Math.PI * 106 * i) / targetSr) * 0.008
        }
        addSquelchBurst(out, targetSr, Math.floor(targetSr * 0.08), 0.05)
        addSquelchBurst(out, targetSr, Math.max(0, out.length - Math.floor(targetSr * 0.22)), 0.065)

        // Плавне згасання країв
        const fi = Math.floor(targetSr * 0.02)
        const fo = Math.floor(targetSr * 0.05)
        for (let i = 0; i < fi && i < out.length; i++) out[i] *= i / fi
        for (let i = 0; i < fo && i < out.length; i++) out[out.length - 1 - i] *= i / fo

        return encodeMonoWavBlob(out, targetSr)
    } catch {
        if (decodeCtx) {
            try { await decodeCtx.close() } catch { /* ignore */ }
        }
        return rawBlob
    }
}
