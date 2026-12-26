// Потужний рушій зворотних шифрів (33+ класичних, транспозиційних, числових, символічних та архівних алгоритмів)
// + самошифровані ідентифікатори (жодних plain-text назв шифрів у ARG-інтерфейсі) та оцінка зв'язності сигналу.

export const UK_UPPER = 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ'
export const UK_LOWER = UK_UPPER.toLowerCase()
const UK_LEN = UK_UPPER.length // 33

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

export const UK_TO_LATIN_TRANSLIT = {
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'H', 'Ґ': 'G', 'Д': 'D', 'Е': 'E',
    'Є': 'YE', 'Ж': 'ZH', 'З': 'Z', 'И': 'Y', 'І': 'I', 'Ї': 'YI', 'Й': 'Y',
    'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R',
    'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'KH', 'Ц': 'TS', 'Ч': 'CH',
    'Ш': 'SH', 'Щ': 'SHCH', 'Ь': '', 'Ю': 'YU', 'Я': 'YA',
}

// 33 унікальні глаголичні символи (точна бієкція для UK-33)
const GLAGOLITIC_MAP = {
    'А': 'Ⰰ', 'Б': 'Ⰱ', 'В': 'Ⰲ', 'Г': 'Ⰳ', 'Ґ': 'Ⱗ', 'Д': 'Ⰴ', 'Е': 'Ⰵ',
    'Є': 'Ⱘ', 'Ж': 'Ⰶ', 'З': 'Ⰷ', 'И': 'Ⰹ', 'І': 'Ⰺ', 'Ї': 'Ⰻ', 'Й': 'Ⰼ',
    'К': 'Ⰽ', 'Л': 'Ⰾ', 'М': 'Ⰿ', 'Н': 'Ⱀ', 'О': 'Ⱁ', 'П': 'Ⱂ', 'Р': 'Ⱃ',
    'С': 'Ⱄ', 'Т': 'Ⱅ', 'У': 'Ⱆ', 'Ф': 'Ⱇ', 'Х': 'Ⱈ', 'Ц': 'Ⱌ', 'Ч': 'Ⱍ',
    'Ш': 'Ⱎ', 'Щ': 'Ⱋ', 'Ь': 'Ⱐ', 'Ю': 'Ⱓ', 'Я': 'Ⱑ',
    'а': 'ⰰ', 'б': 'ⰱ', 'в': 'ⰲ', 'г': 'ⰳ', 'ґ': 'ⱗ', 'д': 'ⰴ', 'е': 'ⰵ',
    'є': 'ⱘ', 'ж': 'ⰶ', 'з': 'ⰷ', 'и': 'ⰹ', 'і': 'ⰺ', 'ї': 'ⰻ', 'й': 'ⰼ',
    'к': 'ⰽ', 'л': 'ⰾ', 'м': 'ⰿ', 'н': 'ⱀ', 'о': 'ⱁ', 'п': 'ⱂ', 'р': 'ⱃ',
    'с': 'ⱄ', 'т': 'ⱅ', 'у': 'ⱆ', 'ф': 'ⱇ', 'х': 'ⱈ', 'ц': 'ⱌ', 'ч': 'ⱍ',
    'ш': 'ⱎ', 'щ': 'ⱋ', 'ь': 'ⱐ', 'ю': 'ⱓ', 'я': 'ⱑ',
}
const GLAGOLITIC_REVERSE = Object.fromEntries(
    Object.entries(GLAGOLITIC_MAP).map(([k, v]) => [v, k])
)

// 26 унікальних рун (точна бієкція для A-Z)
const RUNE_MAP = {
    A: 'ᚨ', B: 'ᛒ', C: 'ᚲ', D: 'ᛞ', E: 'ᛖ', F: 'ᚠ', G: 'ᚷ', H: 'ᚺ',
    I: 'ᛁ', J: 'ᛃ', K: 'ᚳ', L: 'ᛚ', M: 'ᛗ', N: 'ᚾ', O: 'ᛟ', P: 'ᛈ',
    Q: 'ᚹ', R: 'ᚱ', S: 'ᛋ', T: 'ᛏ', U: 'ᚢ', V: 'ᚡ', W: 'ᛩ', X: 'ᛉ',
    Y: 'ᚣ', Z: 'ᛇ',
}
const RUNE_REVERSE = Object.fromEntries(
    Object.entries(RUNE_MAP).map(([k, v]) => [v, k])
)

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
const UPSIDE_DOWN_REVERSE = Object.fromEntries(
    Object.entries(UPSIDE_DOWN_MAP).map(([k, v]) => [v, k])
)

const ZALGO_MARKS = ['\u0336', '\u0337', '\u0335', '\u0338']

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

const POLYBIUS_LATIN_GRID = 'ABCDEFGHIKLMNOPQRSTUVWXYZ' // J -> I
const POLYBIUS_UK_GRID = UK_UPPER + '012' // 36 chars (6x6)

const TAP_TABLE = [
    ['A', 'B', 'C', 'D', 'E'],
    ['F', 'G', 'H', 'I', 'J'],
    ['L', 'M', 'N', 'O', 'P'],
    ['Q', 'R', 'S', 'T', 'U'],
    ['V', 'W', 'X', 'Y', 'Z'],
]

const BRAILLE_MAP = {
    A: '⠁', B: '⠃', C: '⠉', D: '⠙', E: '⠑', F: '⠋', G: '⠛', H: '⠓',
    I: '⠊', J: '⠚', K: '⠅', L: '⠇', M: '⠍', N: '⠝', O: '⠕', P: '⠏',
    Q: '⠟', R: '⠗', S: '⠎', T: '⠞', U: '⠥', V: '⠧', W: '⠺', X: '⠭',
    Y: '⠽', Z: '⠵',
}
const BRAILLE_REVERSE = Object.fromEntries(
    Object.entries(BRAILLE_MAP).map(([k, v]) => [v, k])
)
const BRAILLE_DIGITS = ['⠚', '⠁', '⠃', '⠉', '⠙', '⠑', '⠋', '⠛', '⠓', '⠊']
const BRAILLE_DIGIT_REVERSE = Object.fromEntries(
    BRAILLE_DIGITS.map((sym, idx) => [sym, String(idx)])
)

const NATO_MAP = {
    A: 'ALPHA', B: 'BRAVO', C: 'CHARLIE', D: 'DELTA', E: 'ECHO', F: 'FOXTROT',
    G: 'GOLF', H: 'HOTEL', I: 'INDIA', J: 'JULIETT', K: 'KILO', L: 'LIMA',
    M: 'MIKE', N: 'NOVEMBER', O: 'OSCAR', P: 'PAPA', Q: 'QUEBEC', R: 'ROMEO',
    S: 'SIERRA', T: 'TANGO', U: 'UNIFORM', V: 'VICTOR', W: 'WHISKEY', X: 'XRAY',
    Y: 'YANKEE', Z: 'ZULU',
    0: 'ZERO', 1: 'ONE', 2: 'TWO', 3: 'THREE', 4: 'FOUR',
    5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT', 9: 'NINER',
}
const NATO_REVERSE = Object.fromEntries(
    Object.entries(NATO_MAP).map(([k, v]) => [v, k])
)

// Взаємно-однозначна заміна QWERTY <-> ЙЦУКЕН (лише унікальні пари)
const KB_LAT = 'qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM'
const KB_UK  = 'йцукенгшщзфівапролдячсмитьЙЦУКЕНГШЩЗФІВАПРОЛДЯЧСМИТЬ'
const KB_MAP = {}
for (let i = 0; i < KB_LAT.length; i++) {
    KB_MAP[KB_LAT[i]] = KB_UK[i]
    KB_MAP[KB_UK[i]] = KB_LAT[i]
}

export const AFFINE_VALID_A = [5, 7, 17, 19, 23, 25]

function modInverse(a, m) {
    const x = ((a % m) + m) % m
    for (let i = 1; i < m; i++) {
        if ((x * i) % m === 1) return i
    }
    return 1
}

function transliterateForLatin(text) {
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

function encodeUtf8(text) {
    return new TextEncoder().encode(String(text || ''))
}

function decodeUtf8(bytes) {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
}

// =========================================================================
// СКРИПТИ ТА ГЛІТЧІ ОРИГІНАЛУ (1-ДО-1 ЗВОРОТНІ)
// =========================================================================

export function toGlagolitic(text) {
    return Array.from(String(text || '')).map((ch) => GLAGOLITIC_MAP[ch] || ch).join('')
}

export function fromGlagolitic(text) {
    return Array.from(String(text || '')).map((ch) => GLAGOLITIC_REVERSE[ch] || ch).join('')
}

export function toRunes(text) {
    return transliterateForLatin(text)
        .split('')
        .map((ch) => RUNE_MAP[ch] || ch)
        .join('')
}

export function fromRunes(text) {
    return Array.from(String(text || '')).map((ch) => RUNE_REVERSE[ch] || ch).join('')
}

export function toLeetspeak(text) {
    return String(text || '').split('').map((ch) => LEET_MAP[ch] || ch).join('')
}

export function toUpsideDown(text) {
    return Array.from(String(text || '')).reverse().map((ch) => UPSIDE_DOWN_MAP[ch] || ch).join('')
}

export function fromUpsideDown(text) {
    return Array.from(String(text || '')).reverse().map((ch) => UPSIDE_DOWN_REVERSE[ch] || ch).join('')
}

export function toZalgo(text) {
    const chars = Array.from(String(text || ''))
    let out = ''
    for (let i = 0; i < chars.length; i++) {
        const ch = chars[i]
        out += ch
        if (ch !== ' ' && ch !== '\n' && i % 2 === 0) {
            out += ZALGO_MARKS[i % ZALGO_MARKS.length]
        }
    }
    return out
}

export function stripZalgo(text) {
    return String(text || '').replace(/[\u0335-\u0338]/g, '')
}

// =========================================================================
// ДЗЕРКАЛА, РОЗКЛАДКА ТА ПІДСТАНОВКИ
// =========================================================================

export function reverseText(text) {
    return Array.from(String(text || '')).reverse().join('')
}

export function reverseWords(text) {
    return String(text || '').replace(/[^\s]+/g, (word) => Array.from(word).reverse().join(''))
}

export function swapKeyboardLayout(text) {
    return Array.from(String(text || '')).map((ch) => KB_MAP[ch] || ch).join('')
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

export function cyrillicRot16(text, decrypt = false) {
    const shift = decrypt ? -16 : 16
    const s = ((shift % UK_LEN) + UK_LEN) % UK_LEN
    let out = ''
    for (const ch of String(text || '')) {
        let idx = UK_UPPER.indexOf(ch)
        if (idx !== -1) { out += UK_UPPER[(idx + s) % UK_LEN]; continue }
        idx = UK_LOWER.indexOf(ch)
        if (idx !== -1) { out += UK_LOWER[(idx + s) % UK_LEN]; continue }
        out += ch
    }
    return out
}

function getKeyShifts(key) {
    const up = String(key || '').toUpperCase()
    const shifts = []
    for (const ch of up) {
        const ukIdx = UK_UPPER.indexOf(ch)
        if (ukIdx !== -1) {
            shifts.push(ukIdx)
            continue
        }
        const latIdx = LATIN_UPPER.indexOf(ch)
        if (latIdx !== -1) {
            shifts.push(latIdx)
        }
    }
    return shifts.length > 0 ? shifts : [1]
}

export function vigenereUk(text, key = 'КЛЮЧ', decrypt = false) {
    const keyShifts = getKeyShifts(key)
    let out = ''
    let ki = 0
    for (const ch of String(text || '')) {
        const ukUp = UK_UPPER.indexOf(ch)
        if (ukUp !== -1) {
            const shift = keyShifts[ki % keyShifts.length] % UK_LEN
            out += UK_UPPER[decrypt ? (ukUp - shift + UK_LEN) % UK_LEN : (ukUp + shift) % UK_LEN]
            ki++
            continue
        }
        const ukLow = UK_LOWER.indexOf(ch)
        if (ukLow !== -1) {
            const shift = keyShifts[ki % keyShifts.length] % UK_LEN
            out += UK_LOWER[decrypt ? (ukLow - shift + UK_LEN) % UK_LEN : (ukLow + shift) % UK_LEN]
            ki++
            continue
        }
        const latUp = LATIN_UPPER.indexOf(ch)
        if (latUp !== -1) {
            const shift = keyShifts[ki % keyShifts.length] % 26
            out += LATIN_UPPER[decrypt ? (latUp - shift + 26) % 26 : (latUp + shift) % 26]
            ki++
            continue
        }
        const latLow = LATIN_LOWER.indexOf(ch)
        if (latLow !== -1) {
            const shift = keyShifts[ki % keyShifts.length] % 26
            out += LATIN_LOWER[decrypt ? (latLow - shift + 26) % 26 : (latLow + shift) % 26]
            ki++
            continue
        }
        out += ch
    }
    return out
}

export function beaufortUk(text, key = 'КЛЮЧ') {
    const keyShifts = getKeyShifts(key)
    let out = ''
    let ki = 0
    for (const ch of String(text || '')) {
        const ukUp = UK_UPPER.indexOf(ch)
        if (ukUp !== -1) {
            const k = keyShifts[ki % keyShifts.length] % UK_LEN
            out += UK_UPPER[(k - ukUp + UK_LEN) % UK_LEN]
            ki++
            continue
        }
        const ukLow = UK_LOWER.indexOf(ch)
        if (ukLow !== -1) {
            const k = keyShifts[ki % keyShifts.length] % UK_LEN
            out += UK_LOWER[(k - ukLow + UK_LEN) % UK_LEN]
            ki++
            continue
        }
        const latUp = LATIN_UPPER.indexOf(ch)
        if (latUp !== -1) {
            const k = keyShifts[ki % keyShifts.length] % 26
            out += LATIN_UPPER[(k - latUp + 26) % 26]
            ki++
            continue
        }
        const latLow = LATIN_LOWER.indexOf(ch)
        if (latLow !== -1) {
            const k = keyShifts[ki % keyShifts.length] % 26
            out += LATIN_LOWER[(k - latLow + 26) % 26]
            ki++
            continue
        }
        out += ch
    }
    return out
}

export function autokeyUk(text, key = 'ЗВУК', decrypt = false) {
    const stream = [...getKeyShifts(key)]
    let out = ''
    let ki = 0
    for (const ch of String(text || '')) {
        const ukUp = UK_UPPER.indexOf(ch)
        if (ukUp !== -1) {
            const shift = stream[ki] % UK_LEN
            const p = decrypt ? (ukUp - shift + UK_LEN) % UK_LEN : (ukUp + shift) % UK_LEN
            out += UK_UPPER[p]
            stream.push(decrypt ? p : ukUp)
            ki++
            continue
        }
        const ukLow = UK_LOWER.indexOf(ch)
        if (ukLow !== -1) {
            const shift = stream[ki] % UK_LEN
            const p = decrypt ? (ukLow - shift + UK_LEN) % UK_LEN : (ukLow + shift) % UK_LEN
            out += UK_LOWER[p]
            stream.push(decrypt ? p : ukLow)
            ki++
            continue
        }
        const latUp = LATIN_UPPER.indexOf(ch)
        if (latUp !== -1) {
            const shift = stream[ki] % 26
            const p = decrypt ? (latUp - shift + 26) % 26 : (latUp + shift) % 26
            out += LATIN_UPPER[p]
            stream.push(decrypt ? p : latUp)
            ki++
            continue
        }
        const latLow = LATIN_LOWER.indexOf(ch)
        if (latLow !== -1) {
            const shift = stream[ki] % 26
            const p = decrypt ? (latLow - shift + 26) % 26 : (latLow + shift) % 26
            out += LATIN_LOWER[p]
            stream.push(decrypt ? p : latLow)
            ki++
            continue
        }
        out += ch
    }
    return out
}

function parseAffineParam(param) {
    let rawA = 5
    let rawB = 8
    if (param && typeof param === 'object') {
        rawA = Number(param.a ?? 5)
        rawB = Number(param.b ?? 8)
    } else if (typeof param === 'string') {
        const parts = param.split(/[,:\s]+/).map(Number)
        if (!Number.isNaN(parts[0])) rawA = parts[0]
        if (!Number.isNaN(parts[1])) rawB = parts[1]
    }
    const a = AFFINE_VALID_A.includes(rawA) ? rawA : AFFINE_VALID_A[Math.abs(rawA || 0) % AFFINE_VALID_A.length]
    const b = ((Math.round(rawB || 0) % 26) + 26) % 26
    return { a, b }
}

export function affineUk(text, param = '5,8', decrypt = false) {
    const { a, b } = parseAffineParam(param)
    const invUk = modInverse(a, UK_LEN)
    const invLat = modInverse(a, 26)
    let out = ''
    for (const ch of String(text || '')) {
        let idx = UK_UPPER.indexOf(ch)
        if (idx !== -1) {
            out += UK_UPPER[decrypt ? (invUk * (idx - b + UK_LEN * 4)) % UK_LEN : (a * idx + b) % UK_LEN]
            continue
        }
        idx = UK_LOWER.indexOf(ch)
        if (idx !== -1) {
            out += UK_LOWER[decrypt ? (invUk * (idx - b + UK_LEN * 4)) % UK_LEN : (a * idx + b) % UK_LEN]
            continue
        }
        idx = LATIN_UPPER.indexOf(ch)
        if (idx !== -1) {
            out += LATIN_UPPER[decrypt ? (invLat * (idx - b + 26 * 4)) % 26 : (a * idx + b) % 26]
            continue
        }
        idx = LATIN_LOWER.indexOf(ch)
        if (idx !== -1) {
            out += LATIN_LOWER[decrypt ? (invLat * (idx - b + 26 * 4)) % 26 : (a * idx + b) % 26]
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

export function rot47(text, decrypt = false) {
    const src = decrypt ? String(text || '') : transliterateForLatin(text)
    let out = ''
    for (const ch of src) {
        const code = ch.charCodeAt(0)
        if (code >= 33 && code <= 126) {
            out += String.fromCharCode(33 + ((code - 33 + 47) % 94))
        } else {
            out += ch
        }
    }
    return out
}

// =========================================================================
// ТРАНСПОЗИЦІЇ (RAIL FENCE, COLUMNAR, SCYTALE) — БЕЗ ВТРАТИ ДАНИХ
// =========================================================================

export function railFenceEncrypt(text, rails = 3) {
    const chars = Array.from(String(text || ''))
    const n = Math.max(2, Math.min(10, Math.round(Number(rails) || 3)))
    if (chars.length <= 1 || n >= chars.length) return chars.join('')

    const fence = Array.from({ length: n }, () => [])
    let row = 0
    let dir = 1
    for (const ch of chars) {
        fence[row].push(ch)
        if (row === 0) dir = 1
        else if (row === n - 1) dir = -1
        row += dir
    }
    return fence.map((r) => r.join('')).join('')
}

export function railFenceDecrypt(text, rails = 3) {
    const chars = Array.from(String(text || ''))
    const n = Math.max(2, Math.min(10, Math.round(Number(rails) || 3)))
    if (chars.length <= 1 || n >= chars.length) return chars.join('')

    const pattern = []
    let row = 0
    let dir = 1
    for (let i = 0; i < chars.length; i++) {
        pattern.push(row)
        if (row === 0) dir = 1
        else if (row === n - 1) dir = -1
        row += dir
    }

    const counts = new Array(n).fill(0)
    for (const r of pattern) counts[r]++

    const fence = []
    let offset = 0
    for (let r = 0; r < n; r++) {
        fence.push(chars.slice(offset, offset + counts[r]))
        offset += counts[r]
    }

    const ptr = new Array(n).fill(0)
    let out = ''
    for (const r of pattern) {
        out += fence[r][ptr[r]++]
    }
    return out
}

function columnarOrder(key) {
    const chars = Array.from(String(key || 'АРХІВ').toUpperCase())
    const clean = chars.length >= 2 ? chars : ['А', 'Б']
    return clean
        .map((ch, idx) => ({ ch, idx }))
        .sort((a, b) => (a.ch < b.ch ? -1 : a.ch > b.ch ? 1 : a.idx - b.idx))
        .map((item) => item.idx)
}

export function columnarEncrypt(text, key = 'АРХІВ') {
    const chars = Array.from(String(text || ''))
    const order = columnarOrder(key)
    const cols = order.length
    if (chars.length <= 1 || cols <= 1) return chars.join('')

    const out = []
    for (const col of order) {
        for (let i = col; i < chars.length; i += cols) {
            out.push(chars[i])
        }
    }
    return out.join('')
}

export function columnarDecrypt(text, key = 'АРХІВ') {
    const chars = Array.from(String(text || ''))
    const order = columnarOrder(key)
    const cols = order.length
    if (chars.length <= 1 || cols <= 1) return chars.join('')

    const len = chars.length
    const baseRows = Math.floor(len / cols)
    const rem = len % cols

    const colLens = new Array(cols).fill(baseRows)
    for (let c = 0; c < rem; c++) colLens[c]++

    const grid = new Array(cols)
    let offset = 0
    for (const col of order) {
        const size = colLens[col]
        grid[col] = chars.slice(offset, offset + size)
        offset += size
    }

    const out = []
    const rows = Math.ceil(len / cols)
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (r < grid[c].length) out.push(grid[c][r])
        }
    }
    return out.join('')
}

export function scytaleEncrypt(text, cols = 4) {
    const chars = Array.from(String(text || ''))
    const k = Math.max(2, Math.min(10, Math.round(Number(cols) || 4)))
    if (chars.length <= 1 || k >= chars.length) return chars.join('')

    const out = []
    for (let c = 0; c < k; c++) {
        for (let i = c; i < chars.length; i += k) {
            out.push(chars[i])
        }
    }
    return out.join('')
}

export function scytaleDecrypt(text, cols = 4) {
    const chars = Array.from(String(text || ''))
    const k = Math.max(2, Math.min(10, Math.round(Number(cols) || 4)))
    if (chars.length <= 1 || k >= chars.length) return chars.join('')

    const len = chars.length
    const baseRows = Math.floor(len / k)
    const rem = len % k
    const grid = new Array(k)
    let offset = 0
    for (let c = 0; c < k; c++) {
        const size = baseRows + (c < rem ? 1 : 0)
        grid[c] = chars.slice(offset, offset + size)
        offset += size
    }

    const out = []
    const rows = Math.ceil(len / k)
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < k; c++) {
            if (r < grid[c].length) out.push(grid[c][r])
        }
    }
    return out.join('')
}

// =========================================================================
// PLAYFAIR (5x5 LATIN)
// =========================================================================

function buildPlayfairGrid(key = 'CIPHER') {
    const cleanKey = transliterateForLatin(key).toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I')
    const seen = new Set()
    const grid = []
    for (const ch of cleanKey + POLYBIUS_LATIN_GRID) {
        if (!seen.has(ch)) {
            seen.add(ch)
            grid.push(ch)
        }
    }
    return grid
}

export function playfairEncrypt(text, key = 'CIPHER') {
    const grid = buildPlayfairGrid(key)
    const pos = {}
    grid.forEach((ch, idx) => { pos[ch] = [Math.floor(idx / 5), idx % 5] })

    const raw = transliterateForLatin(text).toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I')
    if (!raw) return ''

    const pairs = []
    let i = 0
    while (i < raw.length) {
        const a = raw[i]
        const b = raw[i + 1]
        if (!b) {
            pairs.push([a, 'X'])
            i += 1
        } else if (a === b) {
            pairs.push([a, a === 'X' ? 'Q' : 'X'])
            i += 1
        } else {
            pairs.push([a, b])
            i += 2
        }
    }

    return pairs
        .map(([a, b]) => {
            const [r1, c1] = pos[a]
            const [r2, c2] = pos[b]
            if (r1 === r2) {
                return grid[r1 * 5 + ((c1 + 1) % 5)] + grid[r2 * 5 + ((c2 + 1) % 5)]
            }
            if (c1 === c2) {
                return grid[((r1 + 1) % 5) * 5 + c1] + grid[((r2 + 1) % 5) * 5 + c2]
            }
            return grid[r1 * 5 + c2] + grid[r2 * 5 + c1]
        })
        .join(' ')
}

export function playfairDecrypt(text, key = 'CIPHER') {
    const grid = buildPlayfairGrid(key)
    const pos = {}
    grid.forEach((ch, idx) => { pos[ch] = [Math.floor(idx / 5), idx % 5] })

    const raw = String(text || '').toUpperCase().replace(/[^A-Z]/g, '').replace(/J/g, 'I')
    if (raw.length < 2) return raw

    const out = []
    for (let i = 0; i + 1 < raw.length; i += 2) {
        const a = raw[i]
        const b = raw[i + 1]
        const [r1, c1] = pos[a]
        const [r2, c2] = pos[b]
        if (r1 === r2) {
            out.push(grid[r1 * 5 + ((c1 + 4) % 5)] + grid[r2 * 5 + ((c2 + 4) % 5)])
        } else if (c1 === c2) {
            out.push(grid[((r1 + 4) % 5) * 5 + c1] + grid[((r2 + 4) % 5) * 5 + c2])
        } else {
            out.push(grid[r1 * 5 + c2] + grid[r2 * 5 + c1])
        }
    }
    return out.join('')
}

// =========================================================================
// POLYBIUS (LATIN 5x5 & UKRAINIAN 6x6), TAP CODE, BACON
// =========================================================================

export function toPolybius(text) {
    const words = transliterateForLatin(text).toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const c = ch === 'J' ? 'I' : ch
                    const idx = POLYBIUS_LATIN_GRID.indexOf(c)
                    if (idx === -1) return ''
                    return `${Math.floor(idx / 5) + 1}${(idx % 5) + 1}`
                })
                .filter(Boolean)
                .join(' ')
        )
        .filter(Boolean)
        .join(' / ')
}

export function fromPolybius(code) {
    const words = String(code || '').trim().split(/\s*\/\s*/)
    return words
        .map((w) =>
            (w.match(/[1-5]{2}/g) || [])
                .map((pair) => {
                    const r = Number(pair[0]) - 1
                    const c = Number(pair[1]) - 1
                    return POLYBIUS_LATIN_GRID[r * 5 + c] || ''
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

export function toPolybiusUk(text) {
    const words = String(text || '').toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const idx = POLYBIUS_UK_GRID.indexOf(ch)
                    if (idx === -1) return ''
                    return `${Math.floor(idx / 6) + 1}${(idx % 6) + 1}`
                })
                .filter(Boolean)
                .join(' ')
        )
        .filter(Boolean)
        .join(' / ')
}

export function fromPolybiusUk(code) {
    const words = String(code || '').trim().split(/\s*\/\s*/)
    return words
        .map((w) =>
            (w.match(/[1-6]{2}/g) || [])
                .map((pair) => {
                    const r = Number(pair[0]) - 1
                    const c = Number(pair[1]) - 1
                    return POLYBIUS_UK_GRID[r * 6 + c] || ''
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

export function toTapCode(text) {
    const flat = TAP_TABLE.flat().join('')
    const words = transliterateForLatin(text).toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const c = ch === 'K' ? 'C' : ch
                    const idx = flat.indexOf(c)
                    if (idx === -1) return ''
                    const r = Math.floor(idx / 5) + 1
                    const col = (idx % 5) + 1
                    return `${'.'.repeat(r)} ${'.'.repeat(col)}`
                })
                .filter(Boolean)
                .join(' | ')
        )
        .filter(Boolean)
        .join(' / ')
}

export function fromTapCode(code) {
    const words = String(code || '').trim().split(/\s*\/\s*/)
    return words
        .map((w) =>
            w
                .split(/\s*\|\s*/)
                .map((cell) => {
                    const dots = cell.trim().match(/\.+/g)
                    if (!dots || dots.length < 2) return ''
                    const r = dots[0].length - 1
                    const c = dots[1].length - 1
                    if (r < 0 || r > 4 || c < 0 || c > 4) return ''
                    return TAP_TABLE[r][c]
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

export function toBacon(text) {
    const words = transliterateForLatin(text).toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const idx = LATIN_UPPER.indexOf(ch)
                    if (idx === -1) return ''
                    return idx
                        .toString(2)
                        .padStart(5, '0')
                        .replace(/0/g, 'A')
                        .replace(/1/g, 'B')
                })
                .filter(Boolean)
                .join(' ')
        )
        .filter(Boolean)
        .join(' / ')
}

export function fromBacon(code) {
    const words = String(code || '').trim().split(/\s*\/\s*/)
    return words
        .map((w) =>
            (w.toUpperCase().match(/[AB]{5}/g) || [])
                .map((chunk) => {
                    const bin = chunk.replace(/A/g, '0').replace(/B/g, '1')
                    const idx = parseInt(bin, 2)
                    return idx >= 0 && idx < 26 ? LATIN_UPPER[idx] : ''
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

// =========================================================================
// ЧИСЛОВІ, ФОНЕТИЧНІ ТА СИМВОЛЬНІ КОДИ
// =========================================================================

export function toA1Z26(text) {
    const words = transliterateForLatin(text).toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const idx = LATIN_UPPER.indexOf(ch)
                    return idx !== -1 ? String(idx + 1) : ''
                })
                .filter(Boolean)
                .join('-')
        )
        .filter(Boolean)
        .join(' ')
}

export function fromA1Z26(code) {
    const words = String(code || '').trim().split(/\s+/)
    return words
        .map((w) =>
            (w.match(/\d+/g) || [])
                .map((num) => {
                    const idx = Number(num) - 1
                    return idx >= 0 && idx < 26 ? LATIN_UPPER[idx] : ''
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

export function toCyrillicNum(text) {
    const words = String(text || '').toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => {
                    const idx = UK_UPPER.indexOf(ch)
                    return idx !== -1 ? String(idx + 1).padStart(2, '0') : ''
                })
                .filter(Boolean)
                .join('.')
        )
        .filter(Boolean)
        .join(' ')
}

export function fromCyrillicNum(code) {
    const words = String(code || '').trim().split(/\s+/)
    return words
        .map((w) =>
            (w.match(/\d+/g) || [])
                .map((num) => {
                    const idx = Number(num) - 1
                    return idx >= 0 && idx < UK_LEN ? UK_UPPER[idx] : ''
                })
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

export function toBraille(text) {
    const src = transliterateForLatin(text).toUpperCase()
    let out = ''
    for (const ch of src) {
        if (BRAILLE_MAP[ch]) {
            out += BRAILLE_MAP[ch]
        } else if (ch >= '0' && ch <= '9') {
            out += '⠼' + BRAILLE_DIGITS[Number(ch)]
        } else if (ch === ' ') {
            out += ' '
        } else {
            out += ch
        }
    }
    return out
}

export function fromBraille(code) {
    const chars = Array.from(String(code || ''))
    let out = ''
    for (let i = 0; i < chars.length; i++) {
        const ch = chars[i]
        if (ch === '⠼' && i + 1 < chars.length && BRAILLE_DIGIT_REVERSE[chars[i + 1]]) {
            out += BRAILLE_DIGIT_REVERSE[chars[i + 1]]
            i++
        } else if (BRAILLE_REVERSE[ch]) {
            out += BRAILLE_REVERSE[ch]
        } else {
            out += ch
        }
    }
    return out
}

export function toNato(text) {
    const words = transliterateForLatin(text).toUpperCase().trim().split(/\s+/)
    return words
        .map((w) =>
            Array.from(w)
                .map((ch) => NATO_MAP[ch] || '')
                .filter(Boolean)
                .join(' ')
        )
        .filter(Boolean)
        .join(' / ')
}

export function fromNato(code) {
    const words = String(code || '').trim().split(/\s*\/\s*/)
    return words
        .map((w) =>
            w
                .trim()
                .split(/\s+/)
                .map((tok) => NATO_REVERSE[tok.toUpperCase()] || '')
                .join('')
        )
        .filter(Boolean)
        .join(' ')
}

// =========================================================================
// КОДУВАННЯ БАЙТІВ (BASE64, BASE32, HEX, BINARY, OCTAL, XOR-HEX, MORSE)
// =========================================================================

export function toBase64(text) {
    try {
        const bytes = encodeUtf8(text)
        let binary = ''
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
        return btoa(binary)
    } catch {
        return '[BASE64?]'
    }
}

export function fromBase64(b64) {
    try {
        const cleaned = String(b64 || '').replace(/\s+/g, '')
        if (!cleaned) return ''
        const binary = atob(cleaned)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
        return decodeUtf8(bytes)
    } catch {
        return ''
    }
}

export function toBase32(text) {
    try {
        const bytes = encodeUtf8(text)
        let bits = 0
        let value = 0
        let out = ''
        for (let i = 0; i < bytes.length; i++) {
            value = (value << 8) | bytes[i]
            bits += 8
            while (bits >= 5) {
                out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
                bits -= 5
            }
        }
        if (bits > 0) {
            out += BASE32_ALPHABET[(value << (5 - bits)) & 31]
        }
        while (out.length % 8 !== 0) out += '='
        return out
    } catch {
        return ''
    }
}

export function fromBase32(b32) {
    try {
        const cleaned = String(b32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '')
        if (!cleaned) return ''
        let bits = 0
        let value = 0
        const out = []
        for (let i = 0; i < cleaned.length; i++) {
            const idx = BASE32_ALPHABET.indexOf(cleaned[i])
            if (idx === -1) continue
            value = (value << 5) | idx
            bits += 5
            if (bits >= 8) {
                out.push((value >>> (bits - 8)) & 255)
                bits -= 8
            }
        }
        return decodeUtf8(new Uint8Array(out))
    } catch {
        return ''
    }
}

export function toHex(text) {
    try {
        return Array.from(encodeUtf8(text))
            .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
            .join(' ')
    } catch {
        return ''
    }
}

export function fromHex(hex) {
    try {
        const cleaned = String(hex || '').replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '')
        if (cleaned.length < 2) return ''
        const pairs = cleaned.match(/.{1,2}/g) || []
        return decodeUtf8(new Uint8Array(pairs.map((p) => parseInt(p, 16))))
    } catch {
        return ''
    }
}

export function toOctal(text) {
    try {
        return Array.from(encodeUtf8(text))
            .map((b) => b.toString(8).padStart(3, '0'))
            .join(' ')
    } catch {
        return ''
    }
}

export function fromOctal(oct) {
    try {
        const tokens = String(oct || '').match(/[0-7]{1,3}/g) || []
        if (tokens.length === 0) return ''
        const bytes = tokens.map((t) => parseInt(t, 8)).filter((b) => b >= 0 && b <= 255)
        return decodeUtf8(new Uint8Array(bytes))
    } catch {
        return ''
    }
}

export function toBinary(text) {
    try {
        return Array.from(encodeUtf8(text))
            .map((b) => b.toString(2).padStart(8, '0'))
            .join(' ')
    } catch {
        return ''
    }
}

export function fromBinary(bin) {
    try {
        const cleaned = String(bin || '').replace(/[^01]/g, '')
        if (cleaned.length < 8) return ''
        const chunks = cleaned.match(/.{8}/g) || []
        return decodeUtf8(new Uint8Array(chunks.map((c) => parseInt(c, 2))))
    } catch {
        return ''
    }
}

export function xorHexEncrypt(text, key = '98') {
    try {
        const data = encodeUtf8(text)
        const keyBytes = encodeUtf8(String(key || '98'))
        if (keyBytes.length === 0) return toHex(text)
        return Array.from(data)
            .map((b, i) => (b ^ keyBytes[i % keyBytes.length]).toString(16).toUpperCase().padStart(2, '0'))
            .join(' ')
    } catch {
        return ''
    }
}

export function xorHexDecrypt(hex, key = '98') {
    try {
        const cleaned = String(hex || '').replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '')
        if (cleaned.length < 2) return ''
        const pairs = cleaned.match(/.{1,2}/g) || []
        const keyBytes = encodeUtf8(String(key || '98'))
        if (keyBytes.length === 0) return fromHex(hex)
        const bytes = pairs.map((p, i) => parseInt(p, 16) ^ keyBytes[i % keyBytes.length])
        return decodeUtf8(new Uint8Array(bytes))
    } catch {
        return ''
    }
}

export function toMorse(text) {
    const words = transliterateForLatin(text).trim().split(/\s+/)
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

// =========================================================================
// ENIGMA M3 (LEGACY)
// =========================================================================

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

// =========================================================================
// МЕТАДАТА ДЛЯ 33 ШИФРІВ МАШИНИ ТА САМОШИФРОВАНІ НАЗВИ
// =========================================================================

export const MACHINE_CIPHERS = [
    { id: 'atbash', name: 'Атбаш (дзеркало)', paramKind: 'none', defaultParam: null, selfSource: 'ATBASH' },
    { id: 'caesar', name: 'Цезар (зсув ±N)', paramKind: 'number', defaultParam: 3, min: 1, max: 32, selfSource: 'CAESAR' },
    { id: 'cyrillic-rot16', name: 'Кирилиця +16', paramKind: 'none', defaultParam: null, selfSource: 'ЗСУВ16' },
    { id: 'vigenere', name: 'Віженер (слово)', paramKind: 'text', defaultParam: 'ПРОМІНЬ', selfSource: 'VIGENERE' },
    { id: 'beaufort', name: 'Бофор (слово)', paramKind: 'text', defaultParam: 'ХВИЛЯ', selfSource: 'BEAUFORT' },
    { id: 'autokey', name: 'Автоключ (слово)', paramKind: 'text', defaultParam: 'ЗВУК', selfSource: 'AUTOKEY' },
    { id: 'affine', name: 'Афінний (a, b)', paramKind: 'affine', defaultParam: '5,8', selfSource: 'AFFINE' },
    { id: 'rot13', name: 'ROT13 (Latin)', paramKind: 'none', defaultParam: null, selfSource: 'ROT13' },
    { id: 'rot47', name: 'ROT47 (ASCII)', paramKind: 'none', defaultParam: null, selfSource: 'ROT47' },
    { id: 'base64', name: 'Base64', paramKind: 'none', defaultParam: null, selfSource: 'BASE64' },
    { id: 'base32', name: 'Base32', paramKind: 'none', defaultParam: null, selfSource: 'BASE32' },
    { id: 'hex', name: 'HEX (байти)', paramKind: 'none', defaultParam: null, selfSource: 'HEX' },
    { id: 'binary', name: 'Binary (0/1)', paramKind: 'none', defaultParam: null, selfSource: 'BIN' },
    { id: 'octal', name: 'Octal (8-річн.)', paramKind: 'none', defaultParam: null, selfSource: 'OCT' },
    { id: 'xor-hex', name: 'XOR-HEX (ключ)', paramKind: 'text', defaultParam: '98', selfSource: 'XOR' },
    { id: 'morse', name: 'Морзе (· —)', paramKind: 'none', defaultParam: null, selfSource: 'MORSE' },
    { id: 'bacon', name: 'Бекон (A/B)', paramKind: 'none', defaultParam: null, selfSource: 'BACON' },
    { id: 'railfence', name: 'Рельси (Rail Fence)', paramKind: 'number', defaultParam: 3, min: 2, max: 9, selfSource: 'RAILFENCE' },
    { id: 'columnar', name: 'Стовпці (слово)', paramKind: 'text', defaultParam: 'АРХІВ', selfSource: 'COLUMNAR' },
    { id: 'scytale', name: 'Скитала (N)', paramKind: 'number', defaultParam: 4, min: 2, max: 9, selfSource: 'SCYTALE' },
    { id: 'playfair', name: 'Плейфер (слово)', paramKind: 'text', defaultParam: 'CIPHER', selfSource: 'PLAYFAIR' },
    { id: 'polybius', name: 'Полібій (11–55)', paramKind: 'none', defaultParam: null, selfSource: 'POLYBIUS' },
    { id: 'polybius-uk', name: 'Полібій-УКР (11–66)', paramKind: 'none', defaultParam: null, selfSource: 'ПОЛІБІЙ' },
    { id: 'tapcode', name: 'Tap Code (крапки)', paramKind: 'none', defaultParam: null, selfSource: 'TAP' },
    { id: 'a1z26', name: 'A1Z26 (1-26)', paramKind: 'none', defaultParam: null, selfSource: 'A1Z26' },
    { id: 'cyrillic-num', name: 'АБВ-33 (01.33)', paramKind: 'none', defaultParam: null, selfSource: 'АБВ33' },
    { id: 'braille', name: 'Брайль', paramKind: 'none', defaultParam: null, selfSource: 'BRAILLE' },
    { id: 'nato', name: 'НАТО (Alpha/Bravo)', paramKind: 'none', defaultParam: null, selfSource: 'NATO' },
    { id: 'reverse', name: 'Реверс (задом наперед)', paramKind: 'none', defaultParam: null, selfSource: 'REVERSE' },
    { id: 'word-reverse', name: 'Реверс слів', paramKind: 'none', defaultParam: null, selfSource: 'MIRROR' },
    { id: 'keyboard-uk', name: 'Клавіатура QWERTY↔ЙЦУКЕН', paramKind: 'none', defaultParam: null, selfSource: 'QWERTY' },
    { id: 'glagolitic', name: 'Глаголиця', paramKind: 'none', defaultParam: null, selfSource: 'ГЛАГОЛИЦЯ' },
    { id: 'runes', name: 'Руни', paramKind: 'none', defaultParam: null, selfSource: 'RUNES' },
]

const MACHINE_CIPHER_MAP = Object.fromEntries(MACHINE_CIPHERS.map((c) => [c.id, c]))

export function getMachineCipherMeta(cipherType) {
    return MACHINE_CIPHER_MAP[cipherType] || null
}

// Ніколи не повертає відкриту назву шифру — кодує її цим самим шифром!
export function getSelfEncodedCipherName(cipherType, cipherParam = null) {
    const meta = MACHINE_CIPHER_MAP[cipherType]
    if (!meta) {
        return encryptTextBySpec(String(cipherType || 'CIPHER').toUpperCase(), 'reverse', null)
    }
    const effectiveParam = cipherParam ?? meta.defaultParam
    const encoded = encryptTextBySpec(meta.selfSource, cipherType, effectiveParam)
    return encoded.length > 26 ? encoded.slice(0, 26) : encoded
}

export const CIPHER_LABELS = Object.fromEntries([
    ...MACHINE_CIPHERS.map((c) => [c.id, getSelfEncodedCipherName(c.id, c.defaultParam)]),
    ['leetspeak', toLeetspeak('LEET')],
    ['upsidedown', toUpsideDown('FLIP')],
    ['zalgo', toZalgo('ZALGO')],
    ['enigma', enigmaM3('ENIGMA', ['IV', 'II', 'I'], [18, 6, 7], [0, 0, 0])],
    ['enigma-1978', enigmaM3('ENIGMA', ['IV', 'II', 'I'], [18, 6, 7], [0, 0, 0])],
    ['enigma-1987', enigmaM3('ENIGMA', ['IV', 'II', 'I'], [18, 7, 6], [0, 0, 0])],
])

export function encryptTextBySpec(text, cipherType, cipherParam = null) {
    switch (cipherType) {
        case 'caesar': return caesarUk(text, cipherParam ?? 3)
        case 'cyrillic-rot16': return cyrillicRot16(text, false)
        case 'vigenere': return vigenereUk(text, cipherParam || 'ПРОМІНЬ', false)
        case 'beaufort': return beaufortUk(text, cipherParam || 'ХВИЛЯ')
        case 'autokey': return autokeyUk(text, cipherParam || 'ЗВУК', false)
        case 'affine': return affineUk(text, cipherParam || '5,8', false)
        case 'atbash': return atbashUk(text)
        case 'rot13': return rot13(text)
        case 'rot47': return rot47(text, false)
        case 'base64': return toBase64(text)
        case 'base32': return toBase32(text)
        case 'hex': return toHex(text)
        case 'octal': return toOctal(text)
        case 'binary': return toBinary(text)
        case 'xor-hex': return xorHexEncrypt(text, cipherParam || '98')
        case 'morse': return toMorse(text)
        case 'bacon': return toBacon(text)
        case 'railfence': return railFenceEncrypt(text, cipherParam ?? 3)
        case 'columnar': return columnarEncrypt(text, cipherParam || 'АРХІВ')
        case 'scytale': return scytaleEncrypt(text, cipherParam ?? 4)
        case 'playfair': return playfairEncrypt(text, cipherParam || 'CIPHER')
        case 'polybius': return toPolybius(text)
        case 'polybius-uk': return toPolybiusUk(text)
        case 'tapcode': return toTapCode(text)
        case 'a1z26': return toA1Z26(text)
        case 'cyrillic-num': return toCyrillicNum(text)
        case 'braille': return toBraille(text)
        case 'nato': return toNato(text)
        case 'reverse': return reverseText(text)
        case 'word-reverse': return reverseWords(text)
        case 'keyboard-uk': return swapKeyboardLayout(text)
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
        case 'cyrillic-rot16': return cyrillicRot16(text, true)
        case 'vigenere': return vigenereUk(text, cipherParam || 'ПРОМІНЬ', true)
        case 'beaufort': return beaufortUk(text, cipherParam || 'ХВИЛЯ')
        case 'autokey': return autokeyUk(text, cipherParam || 'ЗВУК', true)
        case 'affine': return affineUk(text, cipherParam || '5,8', true)
        case 'atbash': return atbashUk(text)
        case 'rot13': return rot13(text)
        case 'rot47': return rot47(text, true)
        case 'base64': return fromBase64(text)
        case 'base32': return fromBase32(text)
        case 'hex': return fromHex(text)
        case 'octal': return fromOctal(text)
        case 'binary': return fromBinary(text)
        case 'xor-hex': return xorHexDecrypt(text, cipherParam || '98')
        case 'morse': return fromMorse(text)
        case 'bacon': return fromBacon(text)
        case 'railfence': return railFenceDecrypt(text, cipherParam ?? 3)
        case 'columnar': return columnarDecrypt(text, cipherParam || 'АРХІВ')
        case 'scytale': return scytaleDecrypt(text, cipherParam ?? 4)
        case 'playfair': return playfairDecrypt(text, cipherParam || 'CIPHER')
        case 'polybius': return fromPolybius(text)
        case 'polybius-uk': return fromPolybiusUk(text)
        case 'tapcode': return fromTapCode(text)
        case 'a1z26': return fromA1Z26(text)
        case 'cyrillic-num': return fromCyrillicNum(text)
        case 'braille': return fromBraille(text)
        case 'nato': return fromNato(text)
        case 'reverse': return reverseText(text)
        case 'word-reverse': return reverseWords(text)
        case 'keyboard-uk': return swapKeyboardLayout(text)
        case 'glagolitic': return fromGlagolitic(text)
        case 'runes': return fromRunes(text)
        case 'upsidedown': return fromUpsideDown(text)
        case 'zalgo': return stripZalgo(text)
        case 'enigma':
        case 'enigma-1978': return enigmaM3(text, ['IV', 'II', 'I'], [18, 6, 7], [0, 0, 0])
        case 'enigma-1987': return enigmaM3(text, ['IV', 'II', 'I'], [18, 7, 6], [0, 0, 0])
        default: return String(text || '')
    }
}

// =========================================================================
// РЕЗОНАНС СИГНАЛУ (0..5) ДЛЯ ГОЛОЇ КРИПТОМАШИНИ
// =========================================================================

const VOWELS_ALL = new Set('аеєиіїоуюяАЕЄИІЇОУЮЯaeiouyAEIOUY')
const COMMON_BIGRAMS = [
    'на', 'по', 'пр', 'ст', 'ен', 'ов', 'та', 'ні', 'ар', 'хі', 'ко', 'ра', 'лі', 'но',
    'ві', 'кі', 'пе', 'ді', 'і ', 'а ', 'о ', 'я ',
    'th', 'he', 'in', 'er', 'an', 're', 'on', 'at', 'en', 'nd', 'ti', 'es',
    'kr', 'pt', 'os', 'to', 'st', 'ro', 'co', 'de', 'ex', 'be', 'rl', 'li',
    'ra', 'di', 'fl', 'ma', 'ou', 'ng', 'me', 'da', 'we', 'dr', 'iv', 'so',
    'sh', 'ch', 'ha', 'la', 'pr', 'om', 'sp', 'al', 'kh', 'ar', 'or', 'vi',
    'ip', 'ed', 'ya', 'va', 'ah', 'od', 'bu', 'ur', 'rs', 'ts', 'ry', 'yp',
]

const RARE_LATIN_CLUSTERS = [
    'vq', 'qv', 'qx', 'xq', 'qz', 'zq', 'jq', 'qj', 'wx', 'xw', 'zx', 'xz',
    'vj', 'jv', 'bx', 'xb', 'cx', 'xc', 'dx', 'fx', 'gx', 'hx', 'jx', 'kx',
    'mx', 'px', 'vx', 'bk', 'fq', 'gq', 'hq', 'kq', 'mq', 'pq', 'tq', 'wq',
    'yq', 'cv', 'vc', 'wd', 'kb', 'bf', 'fg', 'cg', 'gb', 'vu', 'qj', 'jj',
    'vv', 'ww', 'xx', 'zz', 'yy',
]

const PREFERRED_AUTO_CIPHERS = new Set([
    'rot13', 'atbash', 'base64', 'base32', 'hex', 'binary', 'octal',
    'morse', 'bacon', 'a1z26', 'cyrillic-num', 'nato', 'reverse',
    'word-reverse', 'braille', 'polybius', 'polybius-uk', 'tapcode',
    'glagolitic', 'runes',
])

export function scoreReadability(text) {
    const s = String(text || '').trim()
    if (s.length < 2) return 0

    // Уникаємо хибнопозитивного високого балу на сирих байтах/кодах
    if (/^[01\s]+$/.test(s) || /^[.\-\s/|]+$/.test(s) || /^[AB\s/]+$/.test(s)) return 0
    if (/^[0-9A-Fa-f\s]+$/.test(s) && /\s/.test(s)) return 0
    if (/^[1-6\s/-]+$/.test(s)) return 0
    if (/[Ⰰ-ⱟᚠ-ᛰ⠁-⣿]/.test(s)) return 0

    const chars = Array.from(s)
    const letters = chars.filter((ch) => /[a-zA-Zа-яА-ЯіїєґІЇЄҐ]/.test(ch))
    const letterRatio = letters.length / chars.length
    if (letterRatio < 0.35) return 0

    const vowelCount = letters.filter((ch) => VOWELS_ALL.has(ch)).length
    const vowelRatio = vowelCount / Math.max(letters.length, 1)

    const lower = s.toLowerCase()
    let bigramHits = 0
    for (const bg of COMMON_BIGRAMS) {
        if (lower.includes(bg)) bigramHits++
    }

    let penalty = 0
    for (const bad of RARE_LATIN_CLUSTERS) {
        if (lower.includes(bad)) penalty += 1
    }
    // Латинська 'q' майже завжди вимагає 'u' після себе
    if (/q(?!u)[a-z]?/i.test(lower)) penalty += 1
    // 4+ приголосних підряд у коротких латинських словах
    const words = s.split(/\s+/).filter(Boolean)
    if (words.some((w) => w.length <= 12 && /[bcdfghjklmnpqrstvwxz]{4,}/i.test(w))) {
        penalty += 1
    }

    const hasReasonableWords = words.some((w) => w.length >= 2 && w.length <= 18)

    let score = 0
    if (letterRatio >= 0.55) score += 1
    if (letterRatio >= 0.78) score += 1
    if (vowelRatio >= 0.22 && vowelRatio <= 0.58) score += 1
    if (hasReasonableWords && bigramHits >= 1) score += 1
    if (bigramHits >= 3 || (s.length <= 24 && bigramHits >= 2 && vowelRatio >= 0.26 && vowelRatio <= 0.52 && letterRatio >= 0.85)) {
        score += 1
    }
    score -= Math.min(3, penalty)
    return Math.max(0, Math.min(5, score))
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

export function autoScanCipherCandidates(ciphertext, limit = 5, { bonusScorer = null } = {}) {
    const raw = String(ciphertext || '').trim()
    const rawExact = String(ciphertext || '').replace(/[\r\n]+/g, '')
    if (!raw) return []

    const normInput = raw.toLowerCase().replace(/\s+/g, ' ')
    const seen = new Set()
    const results = []

    const tryCandidate = (cipherType, param, srcOverride = null) => {
        const src = srcOverride !== null ? srcOverride : raw
        let decoded = ''
        try {
            decoded = String(decryptTextBySpec(src, cipherType, param) || '').trim()
        } catch {
            return
        }
        if (!decoded || decoded.length < 2) return
        const normOut = decoded.toLowerCase().replace(/\s+/g, ' ')
        if (normOut === normInput || seen.has(normOut)) return

        const score = scoreReadability(decoded)
        const bonus = typeof bonusScorer === 'function' ? Number(bonusScorer(decoded) || 0) : 0
        if (score <= 0 && bonus <= 0) return

        const prefBonus = PREFERRED_AUTO_CIPHERS.has(cipherType) ? 3 : 0
        const exactEncBonus = bonus >= 20 && (cipherType === 'base64' || cipherType === 'base32' || cipherType === 'hex' || cipherType === 'binary' || cipherType === 'morse') ? 22 : 0
        const rankScore = score * 10 + bonus + prefBonus + exactEncBonus
        const meta = getMachineCipherMeta(cipherType)

        seen.add(normOut)
        results.push({
            cipherType,
            name: meta?.name || cipherType,
            param: param ?? null,
            selfLabel: getSelfEncodedCipherName(cipherType, param),
            decoded,
            score: bonus >= 20 ? Math.max(score, 5) : score,
            rankScore,
        })
    }

    for (const c of MACHINE_CIPHERS) {
        if (c.paramKind === 'none') {
            tryCandidate(c.id, null)
        }
    }
    for (let shift = 1; shift <= 32; shift++) {
        tryCandidate('caesar', shift)
    }
    for (let rails = 2; rails <= 7; rails++) {
        tryCandidate('railfence', rails, rawExact)
        if (rawExact !== raw) tryCandidate('railfence', rails, raw)
    }
    for (let cols = 2; cols <= 7; cols++) {
        tryCandidate('scytale', cols, rawExact)
        if (rawExact !== raw) tryCandidate('scytale', cols, raw)
    }
    if (/^(?:(?:0x)?[0-9a-f]{2}\s+)+(?:0x)?[0-9a-f]{2}$/i.test(raw)) {
        for (const key of ['98', '77', '42', '13', '00', '46', '25', '86', '99']) {
            tryCandidate('xor-hex', key)
        }
    }

    results.sort((a, b) => b.rankScore - a.rankScore || b.score - a.score || b.decoded.length - a.decoded.length)
    return results.slice(0, limit)
}

export function detectCipherFormatHint(ciphertext) {
    const s = String(ciphertext || '').trim()
    if (!s) return ''

    if (/^[01\s]+$/.test(s) && s.replace(/\s+/g, '').length >= 8) {
        return 'Схоже на Binary (№13 — виберіть 13 · Binary)'
    }
    if (/[.\s]+\|/.test(s) && /^[.\s|/]+$/.test(s)) {
        return 'Схоже на Tap Code (№24)'
    }
    if (/^[.\-\s/]+$/.test(s)) {
        return 'Схоже на Морзе (№16) або Tap Code (№24)'
    }
    if (/^(?:[AB]{5}[\s/]*)+$/i.test(s) && s.replace(/[\s/]/g, '').length >= 10) {
        return 'Схоже на Бекон (№17)'
    }
    if (/[⠁-⣿]/.test(s)) {
        return 'Схоже на Брайль (№27)'
    }
    if (/[Ⰰ-ⱟ]/.test(s)) {
        return 'Схоже на Глаголицю (№32)'
    }
    if (/[ᚠ-ᛰ]/.test(s)) {
        return 'Схоже на Руни (№33)'
    }
    if (/\b(ALPHA|BRAVO|CHARLIE|DELTA|ECHO|FOXTROT|OSCAR|ROMEO|SIERRA|TANGO|HOTEL)\b/i.test(s)) {
        return 'Схоже на НАТО (№28)'
    }
    if (/^(?:[1-6]{2}[\s/]*)+$/.test(s) && s.replace(/[\s/]/g, '').length >= 4) {
        return s.includes('6')
            ? 'Схоже на Полібій-УКР (№23)'
            : 'Схоже на Полібій (№22 або №23)'
    }
    if (/^\d{2}(?:\.\d{2})+/.test(s)) {
        return 'Схоже на АБВ-33 (№26)'
    }
    if (/^\d{1,2}(?:-\d{1,2})+/.test(s)) {
        return 'Схоже на A1Z26 (№25)'
    }
    if (/^(?:[0-3][0-7]{2}\s+)+[0-3][0-7]{2}$/.test(s)) {
        return 'Схоже на Octal (№14)'
    }
    if (/^(?:(?:0x)?[0-9A-Fa-f]{2}\s+)+(?:0x)?[0-9A-Fa-f]{2}$/.test(s)) {
        return 'Схоже на HEX (№12) або XOR-HEX (№15)'
    }
    if (/^[A-Z2-7]+=*$/.test(s) && s.length >= 8 && (s.length % 8 === 0 || /[2-7]/.test(s))) {
        return 'Схоже на Base32 (№11) або Base64 (№10)'
    }
    if (/^[A-Za-z0-9+/]+=*$/.test(s) && s.length >= 8 && (s.endsWith('=') || /[a-z]/.test(s))) {
        return 'Схоже на Base64 (№10)'
    }
    if (/[!-}]{4,}/.test(s) && /[`~^{}|\\<>]/.test(s)) {
        return 'Схоже на ROT47 (№09)'
    }
    return 'Літерний шифр — спробуйте Атбаш (№01), Цезар (№02, крутіть зсув), Реверс (№29), ROT13 (№08) або Рельси (№18)'
}
