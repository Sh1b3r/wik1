const CIPHER_GLYPHS = '01░▒▓█#@$%&*+=?/:;~'

export function scrambleText(text, revealRatio = 0) {
    if (!text) return ''
    return text
        .split('')
        .map((char, index) => {
            if (char === ' ' || char === '\n') return char
            const threshold = index / Math.max(text.length, 1)
            if (threshold < revealRatio) return char
            return CIPHER_GLYPHS[Math.floor(Math.random() * CIPHER_GLYPHS.length)]
        })
        .join('')
}

export function shouldTriggerAnomaly(chance = 0.08) {
    return Math.random() < chance
}

export function pickRedactionLength(min = 3, max = 9) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}
