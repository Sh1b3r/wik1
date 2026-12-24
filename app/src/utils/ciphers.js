// Реальні зворотні криптографічні алгоритми + автентичні скрипти/глітчі оригіналу (глаголиця, руни, leetspeak, upside-down, zalgo).

export const UK_UPPER = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'
export const UK_LOWER = UK_UPPER.toLowerCase()
const UK_LEN = UK_UPPER.length

const LATIN_UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LATIN_LOWER = LATIN_UPPER.toLowerCase()

const ENIGMA_ROTORS = {
    I: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ',
    II: 'AJDKSIRUXBLHWTMCQGZNPYFVOE',
    III: 'BDFHJLCPRTXVZNYEIWGAKMUSQO',
    IV: 'HQZGPJTMOBLNCIFDYAWVEUSRKX',
    V: 'VZBRGITYUPSDNHLXAWMJQOFECK',
}
const ENIGMA_NOTCH = { I: 16, II: 4, III: 21, IV: 9, V: 25 }
const ENIGMA_REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT'

const MORSE_MAP = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
    G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
    M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
    S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
    5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', '-': '-....-',
    ':': '---...', ';': '-.-.-.', '(': '-.--.', ')': '-.--.-',
    '=': '-...-', '+': '.-.-.', '|': '-..-.',
}

const MORSE_REVERSE = Object.fromEntries(
    Object.entries(MORSE_MAP).map(([char, code]) => [code, char])
)

const UK_TO_LATIN_TRANSLIT = {
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'H', 'Ґ': 'G', 'Д': 'D', 'Е': 'E',
    'Є': 'YE', 'Ж': 'ZH', 'З': 'Z', 'И': 'Y', 'І': 'I', 'Ї': 'YI', 'Й': 'Y',
    'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R',
    'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'KH', 'Ц': 'TS', 'Ч': 'CH',
    'Ш': 'SH', 'Щ': 'SHCH', 'Ь': '', 'Ю': 'YU', 'Я': 'YA',
}

const GLAGOLITIC_MAP = {
    'А': 'Ⰰ', 'Б': 'Ⰱ', 'В': 'Ⰲ', 'Г': 'Ⰳ', 'Ґ': 'Ⰳ', 'Д': 'Ⰴ', 'Е': 'Ⰵ',
    'Є': 'Ⰵ', 'Ж': 'Ⰶ', 'З': 'Ⰷ', 'И': 'Ⰹ', 'І': 'Ⰹ', 'Ї': 'Ⰺ', 'Й': 'Ⰺ',
    'К': 'Ⰽ', 'Л': 'Ⰾ', 'М': 'Ⰿ', 'Н': 'Ⱀ', 'О': 'Ⱁ', 'П': 'Ⱂ', 'Р': 'Ⱃ',
    'С': 'Ⱄ', 'Т': 'Ⱅ', 'У': 'Ⱆ', 'Ф': 'Ⱇ', 'Х': 'Ⱈ', 'Ц': 'Ⱌ', 'Ч': 'Ⱍ',
    'Ш': 'Ⱎ', 'Щ': 'Ⱋ', 'Ь': 'Ⱐ', 'Ю': 'Ⱓ', 'Я': 'Ⱑ',
    'а': 'ⰰ', 'б': 'ⰱ', 'в': 'ⰲ', 'г': 'ⰳ', 'ґ': 'ⰳ', 'д': 'ⰴ', 'е': 'ⰵ',
    'є': 'ⰵ', 'ж': 'ⰶ', 'з': 'ⰷ', 'и': 'ⰹ', 'і': 'ⰹ', 'ї': 'ⰺ', 'й': 'ⰺ',
    'к': 'ⰽ', 'л': 'ⰾ', 'м': 'ⰿ', 'н': 'ⱀ', 'о': 'ⱁ', 'п': 'ⱂ', 'р': 'ⱃ',
    'с': 'ⱄ', 'т': 'ⱅ', 'у': 'ⱆ', 'ф': 'ⱇ', 'х': 'ⱈ', 'ц': 'ⱌ', 'ч': 'ⱍ',
    'ш': 'ⱎ', 'щ': 'ⱋ', 'ь': 'ⱐ', 'ю': 'ⱓ', 'я': 'ⱑ',
}

const RUNE_MAP = {
    A: 'ᚨ', B: 'ᛒ', C: 'ᚲ', D: 'ᛞ', E: 'ᛖ', F: 'ᚠ', G: 'ᚷ', H: 'ᚺ',
    I: 'ᛁ', J: 'ᛃ', K: 'ᚲ', L: 'ᛚ', M: 'ᛗ', N: 'ᚾ', O: 'ᛟ', P: 'ᛈ',
    Q: 'ᚲ', R: 'ᚱ', S: 'ᛋ', T: 'ᛏ', U: 'ᚢ', V: 'ᚢ', W: 'ᚹ', X: 'ᛉ',
    Y: 'ᛃ', Z: 'ᛉ',
}

const LEET_MAP = {
    A: '4', E: '3', I: '1', O: '0', S: '5', T: '7', G: '6',
    a: '4', e: '3', i: '1', o: '0', s: '5', t: '7',
    'А': '4', 'а': '4', 'Е': '3', 'е': '3', 'І': '1', 'і': '1',
    'О': '0', 'о': '0', 'З': '3', 'з': '3', 'Ч': '4', 'ч': '4',
}

const UPSIDE_DOWN_MAP = {
    a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ',
    i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'ן', m: 'ɯ', n: 'u', o: 'o', p: 'd',
    q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x',
    y: 'ʎ', z: 'z',
    A: '∀', B: '𐐒', C: 'Ɔ', D: 'p', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H',
    I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ',
    Q: 'Q', R: 'ꓤ', S: 'S', T: '⊥', U: '∩', V: 'Λ', W: 'M', X: 'X',
    Y: '⅄', Z: 'Z',
    'а': 'ɐ', 'е': 'ǝ', 'о': 'o', 'р': 'd', 'с': 'ɔ', 'у': 'ʎ',
    'і': 'ᴉ', 'п': 'u', 'ш': 'm', 'м': 'w', 'в': 'ƍ', 'к': 'ʞ',
    'н': 'н', 'х': 'х', 'т': 'ʇ', 'г': 'ɹ', 'и': 'n', 'л': 'ѵ',
    '.': '˙', ',': "'", '?': '¿', '!': '¡', '(': ')', ')': '(',
}

const ZALGO_MARKS = ['\u0336', '\u0337', '\u0335', '\u0338']

function transliterateForMorse(text) {
    let out = ''
    for (const ch of String(text || '')) {
        const up = ch.toUpperCase()
        if (UK_TO_LATIN_TRANSLIT[up] !== undefined) {
            out += UK_TO_LATIN_TRANSLIT[up]
        } else {
            out += up
        }
    }
    return out
}

export function toGlagolitic(text) {
    return String(text || '')
        .split('')
        .map((ch) => GLAGOLITIC_MAP[ch] || ch)
        .join('')
}

export function toRunes(text) {
    const lat = transliterateForMorse(text)
    return lat
        .split('')
        .map((ch) => RUNE_MAP[ch] || ch)
        .join('')
}

export function toLeetspeak(text) {
    return String(text || '')
        .split('')
        .map((ch) => LEET_MAP[ch] || ch)
        .join('')
}

export function toUpsideDown(text) {
    return String(text || '')
        .split('')
        .reverse()
        .map((ch) => UPSIDE_DOWN_MAP[ch] || ch)
        .join('')
}

export function toZalgo(text) {
    const str = String(text || '')
    let out = ''
    for (let i = 0; i < str.length; i++) {
        const ch = str[i]
        out += ch
        if (ch !== ' ' && ch !== '\n' && i % 2 === 0) {
            out += ZALGO_MARKS[i % ZALGO_MARKS.length]
        }
    }
    return out
}

export function reverseText(text) {
    return String(text || '').split('').reverse().join('')
}

export function caesarUk(text, shift = 3) {
    const s = ((Number(shift) || 0) % UK_LEN + UK_LEN) % UK_LEN
    const ls = ((Number(shift) || 0) % 26 + 26) % 26
    let out = ''
    for (const ch of String(text || '')) {
        let idx = UK_UPPER.indexOf(ch)
        if (idx !== -1) { out += UK_UPPER[(idx + s) % UK_LEN]; continue }
        idx = UK_LOWER.indexOf(ch)
        if (idx !== -1) { out += UK_LOWER[(idx + s) % UK_LEN]; continue }
        idx = LATIN_UPPER.indexOf(ch)
        if (idx !== -1) { out += LATIN_UPPER[(idx + ls) % 26]; continue }
        idx = LATIN_LOWER.indexOf(ch)
        if (idx !== -1) { out += LATIN_LOWER[(idx + ls) % 26]; continue }
        out += ch
    }
    return out
}

export function vigenereUk(text, key = 'КЛЮЧ', decrypt = false) {
    const keyUpper = String(key || '').toUpperCase()
    const keyShifts = []
    for (const ch of keyUpper) {
        const ukIdx = UK_UPPER.indexOf(ch)
        if (ukIdx !== -1) keyShifts.push(ukIdx)
    }
    if (keyShifts.length === 0) return String(text || '')

    let out = ''
    let ki = 0
    for (const ch of String(text || '')) {
        const ukUp = UK_UPPER.indexOf(ch)
        if (ukUp !== -1) {
            const shift = keyShifts[ki % keyShifts.length]
            out += UK_UPPER[decrypt ? (ukUp - shift + UK_LEN) % UK_LEN : (ukUp + shift) % UK_LEN]
            ki++
            continue
        }
        const ukLow = UK_LOWER.indexOf(ch)
        if (ukLow !== -1) {
            const shift = keyShifts[ki % keyShifts.length]
            out += UK_LOWER[decrypt ? (ukLow - shift + UK_LEN) % UK_LEN : (ukLow + shift) % UK_LEN]
            ki++
            continue
        }
        out += ch
    }
    return out
}

export function atbashUk(text) {
    let out = ''
    for (const ch of String(text || '')) {
        let idx = UK_UPPER.indexOf(ch)
        if (idx !== -1) { out += UK_UPPER[UK_LEN - 1 - idx]; continue }
        idx = UK_LOWER.indexOf(ch)
        if (idx !== -1) { out += UK_LOWER[UK_LEN - 1 - idx]; continue }
        idx = LATIN_UPPER.indexOf(ch)
        if (idx !== -1) { out += LATIN_UPPER[25 - idx]; continue }
        idx = LATIN_LOWER.indexOf(ch)
        if (idx !== -1) { out += LATIN_LOWER[25 - idx]; continue }
        out += ch
    }
    return out
}

export function rot13(text) {
    let out = ''
    for (const ch of String(text || '')) {
        let idx = LATIN_UPPER.indexOf(ch)
        if (idx !== -1) { out += LATIN_UPPER[(idx + 13) % 26]; continue }
        idx = LATIN_LOWER.indexOf(ch)
        if (idx !== -1) { out += LATIN_LOWER[(idx + 13) % 26]; continue }
        out += ch
    }
    return out
}

export function toBase64(text) {
    try {
        const bytes = new TextEncoder().encode(String(text || ''))
        let binary = ''
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
        return btoa(binary)
    } catch {
        return '[ПОМИЛКА BASE64]'
    }
}

export function fromBase64(b64) {
    try {
        const cleaned = String(b64 || '').replace(/\s+/g, '')
        const binary = atob(cleaned)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    } catch {
        return '[ПОМИЛКА ДЕКОДУВАННЯ BASE64: перевірте рядок]'
    }
}

export function toHex(text) {
    try {
        const bytes = new TextEncoder().encode(String(text || ''))
        return Array.from(bytes).map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')
    } catch {
        return '[ПОМИЛКА HEX]'
    }
}

export function fromHex(hex) {
    try {
        const cleaned = String(hex || '').replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '')
        if (cleaned.length < 2) return '[ПОМИЛКА ДЕКОДУВАННЯ HEX]'
        const pairs = cleaned.match(/.{1,2}/g) || []
        const bytes = new Uint8Array(pairs.map((p) => parseInt(p, 16)))
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    } catch {
        return '[ПОМИЛКА ДЕКОДУВАННЯ HEX]'
    }
}

export function toBinary(text) {
    try {
        const bytes = new TextEncoder().encode(String(text || ''))
        return Array.from(bytes).map((b) => b.toString(2).padStart(8, '0')).join(' ')
    } catch {
        return '[ПОМИЛКА BINARY]'
    }
}

export function fromBinary(bin) {
    try {
        const cleaned = String(bin || '').replace(/[^01]/g, '')
        if (cleaned.length < 8) return '[ПОМИЛКА ДЕКОДУВАННЯ BINARY]'
        const chunks = cleaned.match(/.{8}/g) || []
        const bytes = new Uint8Array(chunks.map((c) => parseInt(c, 2)))
        return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    } catch {
        return '[ПОМИЛКА ДЕКОДУВАННЯ BINARY]'
    }
}

export function toMorse(text) {
    const prepped = transliterateForMorse(text)
    const words = prepped.trim().split(/\s+/)
    return words
        .map((word) => word.split('').map((ch) => MORSE_MAP[ch] || '').filter(Boolean).join(' '))
        .filter(Boolean)
        .join(' / ')
}

export function fromMorse(morse) {
    const words = String(morse || '').trim().split(/\s*\/\s*|\s{3,}/)
    return words
        .map((word) =>
            word.trim().split(/\s+/).map((token) => MORSE_REVERSE[token] || (token ? '?' : '')).join('')
        )
        .join(' ')
}

function rotorForward(c, rotor, pos, ring) {
    const idx = (LATIN_UPPER.indexOf(c) + pos - ring + 26) % 26
    const out = rotor[idx]
    return LATIN_UPPER[(LATIN_UPPER.indexOf(out) - pos + ring + 26) % 26]
}

function rotorBackward(c, rotor, pos, ring) {
    const idx = (LATIN_UPPER.indexOf(c) + pos - ring + 26) % 26
    const outIdx = rotor.indexOf(LATIN_UPPER[idx])
    return LATIN_UPPER[(outIdx - pos + ring + 26) % 26]
}

function stepEnigmaRotors(positions, notchPositions) {
    const r2Step = positions[1] === notchPositions[1]
    positions[2] = (positions[2] + 1) % 26
    if (positions[2] === notchPositions[2] || r2Step) positions[1] = (positions[1] + 1) % 26
    if (r2Step) positions[0] = (positions[0] + 1) % 26
}

export function enigmaM3(text, rotorOrder = ['IV', 'II', 'I'], rings = [18, 6, 7], startPos = [0, 0, 0]) {
    const pos = [...startPos]
    const notchPositions = rotorOrder.map((r) => ENIGMA_NOTCH[r])
    let result = ''
    for (const char of String(text || '').toUpperCase()) {
        if (!LATIN_UPPER.includes(char)) { result += char; continue }
        stepEnigmaRotors(pos, notchPositions)
        let c = char
        for (let i = 2; i >= 0; i--) c = rotorForward(c, ENIGMA_ROTORS[rotorOrder[i]], pos[i], rings[i])
        c = ENIGMA_REFLECTOR_B[LATIN_UPPER.indexOf(c)]
        for (let i = 0; i < 3; i++) c = rotorBackward(c, ENIGMA_ROTORS[rotorOrder[i]], pos[i], rings[i])
        result += c
    }
    return result
}

export const CIPHER_LABELS = {
    caesar: 'Цезар (UK-33)',
    vigenere: 'Віженер (UK-33)',
    atbash: 'Атбаш (UK-33)',
    rot13: 'ROT13 (Latin)',
    base64: 'Base64 (UTF-8)',
    hex: 'HEX (UTF-8)',
    binary: 'Binary 8-bit',
    morse: 'Код Морзе',
    glagolitic: 'Глаголиця ⰀⰁⰂ',
    runes: 'Футарк ᚠᚢᚦᚨᚱᚲ',
    leetspeak: 'L33T_5P34K',
    upsidedown: 'ɐqɔpǝɟ (Flip)',
    zalgo: 'Z̷a̷l̷g̷o̷',
    enigma: 'Enigma M3 (IV-II-I)',
    'enigma-1978': 'Enigma M3 (19-07-08 · 1978)',
    'enigma-1987': 'Enigma M3 (19-08-07 · 1987)',
}

export function encryptTextBySpec(text, cipherType, cipherParam = null) {
    switch (cipherType) {
        case 'caesar': return caesarUk(text, cipherParam ?? 3)
        case 'vigenere': return vigenereUk(text, cipherParam || 'КЛЮЧ', false)
        case 'atbash': return atbashUk(text)
        case 'rot13': return rot13(text)
        case 'base64': return toBase64(text)
        case 'hex': return toHex(text)
        case 'binary': return toBinary(text)
        case 'morse': return toMorse(text)
        case 'glagolitic': return toGlagolitic(text)
        case 'runes': return toRunes(text)
        case 'leetspeak': return toLeetspeak(text)
        case 'upsidedown': return toUpsideDown(text)
        case 'zalgo': return toZalgo(text)
        case 'enigma':
        case 'enigma-1978': return enigmaM3(text, ['IV', 'II', 'I'], [18, 6, 7], [0, 0, 0])
        case 'enigma-1987': return enigmaM3(text, ['IV', 'II', 'I'], [18, 7, 6], [0, 0, 0])
        default: return String(text || '')
    }
}

export function decryptTextBySpec(text, cipherType, cipherParam = null) {
    switch (cipherType) {
        case 'caesar': return caesarUk(text, -(Number(cipherParam ?? 3) || 0))
        case 'vigenere': return vigenereUk(text, cipherParam || 'КЛЮЧ', true)
        case 'atbash': return atbashUk(text)
        case 'rot13': return rot13(text)
        case 'base64': return fromBase64(text)
        case 'hex': return fromHex(text)
        case 'binary': return fromBinary(text)
        case 'morse': return fromMorse(text)
        case 'enigma':
        case 'enigma-1978': return enigmaM3(text, ['IV', 'II', 'I'], [18, 6, 7], [0, 0, 0])
        case 'enigma-1987': return enigmaM3(text, ['IV', 'II', 'I'], [18, 7, 6], [0, 0, 0])
        default: return String(text || '')
    }
}

export function segmentsToRawText(segments) {
    if (!Array.isArray(segments)) return ''
    return segments
        .map((seg) => {
            if (typeof seg === 'string') return seg
            if (!seg || typeof seg !== 'object') return ''
            if (typeof seg.l === 'string') return seg.l
            if (typeof seg.r === 'string') return seg.r
            if (typeof seg.c === 'string') return seg.c
            return ''
        })
        .join('')
}

export function encryptSegments(segments, cipherType, cipherParam = null) {
    return [encryptTextBySpec(segmentsToRawText(segments), cipherType, cipherParam)]
}
