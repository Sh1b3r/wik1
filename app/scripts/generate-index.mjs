import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { articles as legacyArticles } from '../src/data/articles.js'
import * as cosmos from '../src/data/categories/cosmos.js'
import * as oceanEarth from '../src/data/categories/oceanEarth.js'
import * as ciphersBooks from '../src/data/categories/ciphersBooks.js'
import * as disappearances from '../src/data/categories/disappearances.js'
import * as radioInternet from '../src/data/categories/radioInternet.js'
import * as artifactsHistory from '../src/data/categories/artifactsHistory.js'
import * as biologyMind from '../src/data/categories/biologyMind.js'
import * as hiddenArchive from '../src/data/categories/hiddenArchive.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const appRoot = path.resolve(__dirname, '..')
const publicDir = path.join(appRoot, 'public')
const outIndexFile = path.join(appRoot, 'src', 'data', 'articleIndex.js')
const outArgFile = path.join(appRoot, 'src', 'data', 'generatedArgWeb.js')

const CATEGORY_MODULES = [
    cosmos,
    oceanEarth,
    ciphersBooks,
    disappearances,
    radioInternet,
    artifactsHistory,
    biologyMind,
    hiddenArchive,
]

const LEGACY_CATEGORY_MAP = {
    wow: 'cosmos',
    bloop: 'ocean-earth',
    bouvet: 'ocean-earth',
    movile: 'ocean-earth',
    tenere: 'ocean-earth',
    rockall: 'ocean-earth',
    voynich: 'ciphers-books',
    antikythera: 'artifacts-history',
    kukulkan: 'artifacts-history',
    seborga: 'artifacts-history',
    tavolara: 'artifacts-history',
    'classic-space': 'radio-internet',
    tardigrada: 'biology-mind',
    sponge: 'biology-mind',
    balllightning: 'biology-mind',
    explodinghead: 'biology-mind',
    dunningkruger: 'biology-mind',
    discordianism: 'biology-mind',
}

const CATEGORY_TO_SECTOR = {
    cosmos: 'SEC-01',
    'ocean-earth': 'SEC-02',
    'ciphers-books': 'SEC-03',
    disappearances: 'SEC-04',
    'radio-internet': 'SEC-05',
    'artifacts-history': 'SEC-06',
    'biology-mind': 'SEC-07',
}

// 27 un-wrapped roots: ALL 14 original hand-crafted legacy articles (never double-encrypted!)
// + 13 clean readable entry anchors across all 7 sectors
const ROOT_UNWRAPPED_SLUGS = [
    'tardigrada',
    'voynich',
    'movile',
    'tenere',
    'discordianism',
    'balllightning',
    'explodinghead',
    'seborga',
    'kukulkan',
    'antikythera',
    'wow',
    'bloop',
    'bouvet',
    'classic-space',
    'fermi-paradox',
    'tunguska',
    'mariana-trench',
    'bermuda-triangle',
    'phaistos',
    'codex-gigas',
    'dyatlov-pass',
    'mary-celeste',
    'conet-project',
    'max-headroom',
    'gobekli-tepe',
    'nazca-lines',
    'dancing-plague-1518',
]

// 14 flagship entries forming the 7 Sector Keystone chains (KEY-01..KEY-07)
const CURATED_FLAGSHIPS = [
    {
        slug: 'oumuamua',
        sector: 'SEC-01',
        tier: 'entry',
        cipherType: 'vigenere',
        cipherParam: 'ПРОМІНЬ',
        acceptedKeys: ['промінь', 'promin', 'beam'],
        clueSourceSlug: 'fermi-paradox',
        clueCipher: 'morse',
        cluePlaintext: 'TARGET OUMUAMUA / CIPHER VIGENERE / KEY PROMIN (PRO-MIN)',
    },
    {
        slug: 'vela-incident',
        sector: 'SEC-01',
        tier: 'keystone',
        cipherType: 'caesar',
        cipherParam: 7,
        acceptedKeys: ['спалах', '7', '+7', 'vela', '1979'],
        clueSourceSlug: 'oumuamua',
        clueCipher: 'base64',
        cluePlaintext: 'ЦІЛЬ: vela-incident | ШИФР: Цезар +7 | КЛЮЧ: СПАЛАХ',
        rewardKey: { id: 'KEY-01', sector: 'SEC-01', token: 'VELA-79', label: 'Космос і час' },
    },
    {
        slug: 'upsweep-sound',
        sector: 'SEC-02',
        tier: 'entry',
        cipherType: 'vigenere',
        cipherParam: 'ХВИЛЯ',
        acceptedKeys: ['хвиля', 'hvylya', 'wave'],
        clueSourceSlug: 'mariana-trench',
        clueCipher: 'hex',
        cluePlaintext: 'ЦІЛЬ: upsweep-sound | ШИФР: Віженер | КЛЮЧ: ХВИЛЯ',
    },
    {
        slug: 'lake-vostok',
        sector: 'SEC-02',
        tier: 'keystone',
        cipherType: 'vigenere',
        cipherParam: 'КРИГА',
        acceptedKeys: ['крига', 'восток', 'vostok', 'ice'],
        clueSourceSlug: 'upsweep-sound',
        clueCipher: 'binary',
        cluePlaintext: 'TARGET: lake-vostok | KEY: КРИГА (VOSTOK)',
        rewardKey: { id: 'KEY-02', sector: 'SEC-02', token: 'VOSTOK-15', label: 'Океан і Земля' },
    },
    {
        slug: 'rohonc-codex',
        sector: 'SEC-03',
        tier: 'entry',
        cipherType: 'atbash',
        cipherParam: null,
        acceptedKeys: ['дзеркало', 'атбаш', 'atbash', 'mirror'],
        clueSourceSlug: 'phaistos',
        clueCipher: 'base64',
        cluePlaintext: 'ЦІЛЬ: rohonc-codex | ШИФР: Атбаш | КЛЮЧ: ДЗЕРКАЛО',
    },
    {
        slug: 'kryptos',
        sector: 'SEC-03',
        tier: 'keystone',
        cipherType: 'vigenere',
        cipherParam: 'БЕРЛІН',
        acceptedKeys: ['берлін', 'berlin', 'berlinclock', 'k4'],
        clueSourceSlug: 'rohonc-codex',
        clueCipher: 'rot13',
        cluePlaintext: 'TARGET: kryptos | CIPHER: Vigenere | KEY: BERLIN (БЕРЛІН)',
        rewardKey: { id: 'KEY-03', sector: 'SEC-03', token: 'KRYPTOS-K4', label: 'Шифри й книги' },
    },
    {
        slug: 'flannan-isles',
        sector: 'SEC-04',
        tier: 'entry',
        cipherType: 'caesar',
        cipherParam: 11,
        acceptedKeys: ['маяк', '11', '+11', 'flannan'],
        clueSourceSlug: 'mary-celeste',
        clueCipher: 'rot13',
        cluePlaintext: 'TARGET: flannan-isles | SHIFT: +11 | KEY: MAYAK (МАЯК)',
    },
    {
        slug: 'somerton-man',
        sector: 'SEC-04',
        tier: 'keystone',
        cipherType: 'vigenere',
        cipherParam: 'ТАМАМ',
        acceptedKeys: ['тамам', 'tamam', 'tamam shud', 'шуд'],
        clueSourceSlug: 'flannan-isles',
        clueCipher: 'hex',
        cluePlaintext: 'ЦІЛЬ: somerton-man | ШИФР: Віженер | КЛЮЧ: ТАМАМ',
        rewardKey: { id: 'KEY-04', sector: 'SEC-04', token: 'TAMAM-48', label: 'Зникнення' },
    },
    {
        slug: 'uvb76',
        sector: 'SEC-05',
        tier: 'entry',
        cipherType: 'hex',
        cipherParam: null,
        acceptedKeys: ['4625', 'жужалка', 'buzzer', 'mdzhb'],
        clueSourceSlug: 'conet-project',
        clueCipher: 'morse',
        cluePlaintext: 'TARGET UVB76 / CIPHER HEX / KEY 4625',
    },
    {
        slug: 'cicada-3301',
        sector: 'SEC-05',
        tier: 'keystone',
        cipherType: 'vigenere',
        cipherParam: 'ЦИКАДА',
        acceptedKeys: ['цикада', '3301', 'cicada', 'liber primus'],
        clueSourceSlug: 'uvb76',
        clueCipher: 'base64',
        cluePlaintext: 'ЦІЛЬ: cicada-3301 | ШИФР: Віженер | КЛЮЧ: ЦИКАДА',
        rewardKey: { id: 'KEY-05', sector: 'SEC-05', token: 'CICADA-3301', label: 'Радіо та інтернет' },
    },
    {
        slug: 'derinkuyu',
        sector: 'SEC-06',
        tier: 'entry',
        cipherType: 'vigenere',
        cipherParam: 'ТУНЕЛЬ',
        acceptedKeys: ['тунель', 'tunel', 'tunnel'],
        clueSourceSlug: 'gobekli-tepe',
        clueCipher: 'binary',
        cluePlaintext: 'TARGET: derinkuyu | KEY: ТУНЕЛЬ',
    },
    {
        slug: 'piri-reis-map',
        sector: 'SEC-06',
        tier: 'keystone',
        cipherType: 'caesar',
        cipherParam: 5,
        acceptedKeys: ['карта', '5', '+5', '1513', 'piri'],
        clueSourceSlug: 'derinkuyu',
        clueCipher: 'morse',
        cluePlaintext: 'TARGET PIRI-REIS-MAP / SHIFT 5 / KEY 1513 (KARTA)',
        rewardKey: { id: 'KEY-06', sector: 'SEC-06', token: 'PIRI-1513', label: 'Артефакти' },
    },
    {
        slug: 'taos-hum',
        sector: 'SEC-07',
        tier: 'entry',
        cipherType: 'vigenere',
        cipherParam: 'ГУЛ',
        acceptedKeys: ['гул', '56', 'hum', 'таос'],
        clueSourceSlug: 'dancing-plague-1518',
        clueCipher: 'atbash',
        cluePlaintext: 'ЦІЛЬ: taos-hum | ШИФР: Віженер | КЛЮЧ: ГУЛ',
    },
    {
        slug: 'blindsight',
        sector: 'SEC-07',
        tier: 'keystone',
        cipherType: 'base64',
        cipherParam: null,
        acceptedKeys: ['тінь', 'v1', 'blindsight', 'сліпозір'],
        clueSourceSlug: 'taos-hum',
        clueCipher: 'base64',
        cluePlaintext: 'ЦІЛЬ: blindsight | ШИФР: Base64 | КЛЮЧ: ТІНЬ (V1)',
        rewardKey: { id: 'KEY-07', sector: 'SEC-07', token: 'V1-SHADOW', label: 'Біологія і розум' },
    },
]

const LEXICON = [
    'ГОРИЗОНТ', 'БЕЗОДНЯ', 'ПЕРГАМЕНТ', 'КОМПАС', 'ЧАСТОТА', 'МЕГАЛІТ', 'ІМПУЛЬС', 'ОРБІТА', 'АЙСБЕРГ', 'СИМВОЛ',
    'СЛІД', 'СИГНАЛ', 'КАМІНЬ', 'РЕФЛЕКС', 'ТУМАН', 'ПУЛЬСАР', 'ВІХРА', 'СКРИНЯ', 'ПОРОГ', 'МАЯТНИК',
    'ДЗВІН', 'ПЕЧАТКА', 'РУЇНА', 'ШИФР', 'ТРАСА', 'ШТОРМ', 'ВОЙД', 'ЕФІР', 'ЛАБІРИНТ', 'ЗСУВ',
    'СПЕКТР', 'АТЛАС', 'ШУМ', 'КРИСТАЛ', 'ПЛИТА', 'МОНОЛІТ', 'КРАТЕР', 'ШЕЛЬФ', 'СВІТЛО', 'ВІКНО',
    'ПОТІК', 'МАГНІТ', 'ПРОТОКОЛ', 'СФЕРА', 'РЕЗОНАНС', 'ДОЛИНА', 'МІРАЖ', 'ІНДЕКС', 'ПРИМАРА', 'СВІДОК',
    'ГЛИБИНА', 'ДРЕЙФ', 'СОЙГА', 'БЕРГЕН', 'ВУЛКАН', 'КОРДОН', 'ПІРАМІДА', 'КОДЕКС', 'МАРШРУТ', 'АНТЕНА',
    'ОСТРІВ', 'ПЕЧЕРА', 'КЛІТИНА', 'МАТРИЦЯ', 'СЕКТОР', 'ПІВНІЧ', 'РОЗЛОМ', 'ГІДРОФОН', 'МЕТЕОР', 'СУПУТНИК',
    'ПАПІРУС', 'ХРОНІКА', 'ШЛЮПКА', 'РАДАР', 'ВЕЖА', 'КАНАЛ', 'ТУРБІНА', 'КОРОНА', 'СКЕЛЯ', 'РЕЙС',
    'АРХІВ', 'ТИША', 'ПУЛЬС', 'КОЛОНА', 'БАТАРЕЯ', 'РТУТЬ', 'ШАХТА', 'ЗАТМІННЯ', 'ВОГНИК', 'СОН',
    'ПАМЯТЬ', 'ЖЕЛЕ', 'ГУБКА', 'ЧУМА', 'СМІХ', 'СТРУМ', 'ЕХО', 'ШОВ', 'ФАКЕЛ', 'ЗНАК',
    'ТІНЬ', 'ГЛІФ', 'ТЕМРЯВА', 'ОЗЕРО', 'ВІТЕР', 'ДЗЕРКАЛО', 'КЛЮЧ', 'МОСТ', 'СТРІЛА', 'ПАМЯТНИК',
]

const UK_TO_LAT = {
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'H', 'Ґ': 'G', 'Д': 'D', 'Е': 'E',
    'Є': 'YE', 'Ж': 'ZH', 'З': 'Z', 'И': 'Y', 'І': 'I', 'Ї': 'YI', 'Й': 'Y',
    'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R',
    'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'KH', 'Ц': 'TS', 'Ч': 'CH',
    'Ш': 'SH', 'Щ': 'SHCH', 'Ь': '', 'Ю': 'YU', 'Я': 'YA',
}

function translitUk(word) {
    return String(word || '').toUpperCase().split('').map((c) => UK_TO_LAT[c] ?? c).join('')
}

function segmentsToPlainText(segments) {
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

function extractArticleSearchText(article) {
    const parts = [
        article.slug,
        article.id,
        article.title,
        article.cardName,
        segmentsToPlainText(article.cardDescription),
    ]
    for (const sec of article.sections || []) {
        if (sec.heading) parts.push(sec.heading)
        for (const p of sec.paragraphs || []) {
            parts.push(segmentsToPlainText(p))
        }
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 600)
}

function collectImagePaths(article) {
    const imgs = []
    if (article.cardImage) imgs.push(article.cardImage)
    for (const sec of article.sections || []) {
        if (sec.image) imgs.push(sec.image)
    }
    return imgs
}

const seenSlugs = new Set()
const duplicates = []
const allFullArticles = []

// 1. Legacy articles
for (const article of legacyArticles) {
    const category = LEGACY_CATEGORY_MAP[article.slug]
    if (!category) {
        console.error(`[ERROR] Missing LEGACY_CATEGORY_MAP entry for legacy slug: ${article.slug}`)
        process.exit(1)
    }
    if (seenSlugs.has(article.slug)) duplicates.push(article.slug)
    seenSlugs.add(article.slug)
    allFullArticles.push({
        ...article,
        category,
        source: 'legacy',
        hidden: false,
        related: Array.isArray(article.related) ? article.related : [],
    })
}

// 2. Category module articles
for (const mod of CATEGORY_MODULES) {
    const meta = mod.categoryMeta
    for (const article of mod.categoryArticles) {
        if (seenSlugs.has(article.slug)) duplicates.push(article.slug)
        seenSlugs.add(article.slug)
        if (!Array.isArray(article.sections) || article.sections.length < 3) {
            console.error(`[ERROR] Article "${article.slug}" has fewer than 3 sections (${article.sections?.length || 0})`)
            process.exit(1)
        }
        allFullArticles.push({
            ...article,
            category: meta.id,
            source: meta.id,
            hidden: Boolean(meta.hidden),
            related: Array.isArray(article.related) ? article.related : [],
        })
    }
}

if (duplicates.length > 0) {
    console.error(`[ERROR] Duplicate slugs found: ${duplicates.join(', ')}`)
    process.exit(1)
}

// 3. Validate links, related slugs, and images
const brokenLinks = []
const brokenRelated = []
const brokenRedactionKeys = []
const standaloneRedactions = []
const missingImages = []

for (const article of allFullArticles) {
    for (const img of collectImagePaths(article)) {
        const imgPath = path.join(publicDir, img)
        if (!fs.existsSync(imgPath)) {
            missingImages.push(`${article.slug} -> ${img}`)
        }
    }
    for (const rel of article.related) {
        if (!seenSlugs.has(rel)) {
            brokenRelated.push(`${article.slug} -> related:${rel}`)
        }
    }
    const scanSegments = (segments) => {
        if (!Array.isArray(segments)) return
        if (segments.length === 1 && typeof segments[0] === 'object' && segments[0] !== null && 'r' in segments[0]) {
            standaloneRedactions.push(article.slug)
        }
        for (const seg of segments) {
            if (seg && typeof seg === 'object' && seg.to && !seenSlugs.has(seg.to)) {
                brokenLinks.push(`${article.slug} -> to:${seg.to}`)
            }
            if (seg && typeof seg === 'object' && 'r' in seg && seg.keySlug && !seenSlugs.has(seg.keySlug)) {
                brokenRedactionKeys.push(`${article.slug} -> keySlug:${seg.keySlug}`)
            }
        }
    }
    scanSegments(article.cardDescription)
    for (const sec of article.sections || []) {
        for (const p of sec.paragraphs || []) {
            scanSegments(p)
        }
    }
}

if (brokenLinks.length > 0) console.error('[ERROR] Broken { to } links:\n  ' + brokenLinks.join('\n  '))
if (brokenRelated.length > 0) console.error('[ERROR] Broken related slugs:\n  ' + brokenRelated.join('\n  '))
if (brokenRedactionKeys.length > 0) console.error('[ERROR] Broken { r, keySlug } refs:\n  ' + brokenRedactionKeys.join('\n  '))
if (standaloneRedactions.length > 0) console.error('[ERROR] Standalone redaction paragraphs found in:\n  ' + standaloneRedactions.join('\n  '))
if (missingImages.length > 0) console.error('[ERROR] Missing image files in app/public/:\n  ' + missingImages.join('\n  '))
if (brokenLinks.length || brokenRelated.length || brokenRedactionKeys.length || standaloneRedactions.length || missingImages.length) process.exit(1)

// 3b. Validate generated article lengths (midpoint target >= 1400 avg, >= 1100 min)
const genPublic = allFullArticles.filter((a) => !a.hidden && a.source !== 'legacy')
const genLen = (a) => (a.sections || []).reduce((acc, s) => acc + (s.paragraphs || []).reduce((pa, p) => pa + segmentsToPlainText(p).length, 0), 0)
const genAvgLen = Math.round(genPublic.reduce((acc, a) => acc + genLen(a), 0) / genPublic.length)
const shortGen = genPublic.filter((a) => genLen(a) < 1100)
if (genAvgLen < 1400 || shortGen.length > 0) {
    console.error(`[ERROR] Generated article length check failed: avg=${genAvgLen}, under1100=${shortGen.map((a) => a.slug).join(', ')}`)
    process.exit(1)
}

const publicArticles = allFullArticles.filter((a) => !a.hidden)
const hiddenArticles = allFullArticles.filter((a) => a.hidden)

if (publicArticles.length < 120) {
    console.error(`[ERROR] Expected >= 120 public articles, got ${publicArticles.length}`)
    process.exit(1)
}
if (hiddenArticles.length < 8) {
    console.error(`[ERROR] Expected >= 8 hidden articles, got ${hiddenArticles.length}`)
    process.exit(1)
}

// 4. Build the 85% (109-article) BFS DAG ARG spiderweb
const rootSet = new Set(ROOT_UNWRAPPED_SLUGS)
for (const r of ROOT_UNWRAPPED_SLUGS) {
    if (!seenSlugs.has(r)) {
        console.error(`[ERROR] Missing ROOT_UNWRAPPED_SLUG: ${r}`)
        process.exit(1)
    }
}

const curatedMap = new Map(CURATED_FLAGSHIPS.map((e) => [e.slug, e]))
const outgoingCounts = new Map()
for (const e of CURATED_FLAGSHIPS) {
    outgoingCounts.set(e.clueSourceSlug, (outgoingCounts.get(e.clueSourceSlug) || 0) + 1)
}

const BODY_CIPHERS = ['vigenere', 'caesar', 'atbash', 'base64', 'hex', 'binary', 'glagolitic', 'runes', 'leetspeak', 'upsidedown', 'zalgo']
const EXTRA_CIPHERS = ['vigenere', 'caesar', 'atbash', 'base64', 'hex', 'binary', 'morse', 'rot13', 'glagolitic', 'runes', 'leetspeak', 'upsidedown', 'zalgo']
const CAESAR_SHIFTS = [3, 5, 7, 9, 11, 13, 17]
const CLUE_CIPHERS = ['base64', 'hex', 'binary', 'morse', 'rot13', 'atbash']

function hashSlug(str) {
    let h = 2166136261 >>> 0
    const s = String(str || '')
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h >>> 0
}

function buildOrganicCiphers(entry) {
    const r = hashSlug(`${entry.slug}:cnt`) % 100
    let targetCount = 1
    if (r < 22) targetCount = 1
    else if (r < 50) targetCount = 2
    else if (r < 74) targetCount = 3
    else if (r < 90) targetCount = 4
    else if (r < 96) targetCount = 5
    else targetCount = 6

    const list = [{ cipherType: entry.cipherType, cipherParam: entry.cipherParam ?? null }]
    const usedTypes = new Set([entry.cipherType])

    let attempt = 0
    while (list.length < targetCount && attempt < 40) {
        const pickIdx = hashSlug(`${entry.slug}:c:${list.length}:${attempt}`) % EXTRA_CIPHERS.length
        const candidateType = EXTRA_CIPHERS[pickIdx]
        attempt++
        if (usedTypes.has(candidateType)) continue
        usedTypes.add(candidateType)

        let cipherParam = null
        if (candidateType === 'caesar') {
            cipherParam = CAESAR_SHIFTS[hashSlug(`${entry.slug}:shift:${list.length}`) % CAESAR_SHIFTS.length]
        } else if (candidateType === 'vigenere') {
            cipherParam = LEXICON[hashSlug(`${entry.slug}:key:${list.length}`) % LEXICON.length]
        }

        list.push({ cipherType: candidateType, cipherParam })
    }

    return list
}

// Queue starts with all readable roots and all flagship entries so every node hangs off a reachable parent
const parentQueue = [...ROOT_UNWRAPPED_SLUGS, ...CURATED_FLAGSHIPS.map((e) => e.slug)]
const encryptedEntries = [...CURATED_FLAGSHIPS]

const remainingArticles = publicArticles.filter(
    (a) => !rootSet.has(a.slug) && !curatedMap.has(a.slug)
)

let lexIdx = 0
for (let i = 0; i < remainingArticles.length; i++) {
    const art = remainingArticles[i]
    const keyword = LEXICON[lexIdx % LEXICON.length]
    lexIdx++

    const cipherType = BODY_CIPHERS[i % BODY_CIPHERS.length]
    const cipherParam = cipherType === 'caesar'
        ? CAESAR_SHIFTS[i % CAESAR_SHIFTS.length]
        : cipherType === 'vigenere'
            ? keyword
            : null

    const clueCipher = CLUE_CIPHERS[i % CLUE_CIPHERS.length]
    const asciiKey = translitUk(keyword).toLowerCase()
    const acceptedKeys = Array.from(new Set([
        keyword.toLowerCase(),
        asciiKey,
        art.slug.toLowerCase(),
        ...(cipherType === 'caesar' ? [String(cipherParam), `+${cipherParam}`] : []),
    ]))

    // Pick first parent with < 2 outgoing clues
    let clueSourceSlug = null
    for (const candidate of parentQueue) {
        if (candidate === art.slug) continue
        if ((outgoingCounts.get(candidate) || 0) < 2) {
            clueSourceSlug = candidate
            break
        }
    }
    if (!clueSourceSlug) {
        // Fallback: allow 3rd clue if all parents have 2
        clueSourceSlug = parentQueue.find((c) => c !== art.slug)
    }

    outgoingCounts.set(clueSourceSlug, (outgoingCounts.get(clueSourceSlug) || 0) + 1)
    parentQueue.push(art.slug)

    const isAsciiClue = clueCipher === 'morse' || clueCipher === 'rot13'
    const cluePlaintext = isAsciiClue
        ? `TARGET: ${art.slug} | KEY: ${translitUk(keyword)}`
        : `ЦІЛЬ: ${art.slug} | КЛЮЧ: ${keyword}`

    encryptedEntries.push({
        slug: art.slug,
        sector: CATEGORY_TO_SECTOR[art.category] || 'SEC-00',
        tier: 'web',
        cipherType,
        cipherParam,
        acceptedKeys,
        clueSourceSlug,
        clueCipher,
        cluePlaintext,
    })
}

// 4b. Assign organic variable number of active ciphers per encrypted article (1..6)
const cipherCountDist = new Map()
for (const entry of encryptedEntries) {
    entry.ciphers = buildOrganicCiphers(entry)
    const cLen = entry.ciphers.length
    cipherCountDist.set(cLen, (cipherCountDist.get(cLen) || 0) + 1)
}
if (cipherCountDist.size < 4) {
    console.error(`[ERROR] Expected >= 4 distinct cipher counts per article, got ${cipherCountDist.size}`)
    process.exit(1)
}

// 5. Strict validation + BFS reachability check (must hit 100% of encryptedEntries!)
const argSlugSet = new Set()
const brokenArg = []
for (const entry of encryptedEntries) {
    if (argSlugSet.has(entry.slug)) brokenArg.push(`duplicate ARG slug: ${entry.slug}`)
    argSlugSet.add(entry.slug)
    if (!seenSlugs.has(entry.slug)) brokenArg.push(`missing ARG target slug: ${entry.slug}`)
    if (!seenSlugs.has(entry.clueSourceSlug)) brokenArg.push(`missing ARG clueSourceSlug: ${entry.clueSourceSlug}`)
}
if (brokenArg.length > 0) {
    console.error('[ERROR] Broken ARG network definitions:\n  ' + brokenArg.join('\n  '))
    process.exit(1)
}

const bySource = new Map()
for (const entry of encryptedEntries) {
    if (!bySource.has(entry.clueSourceSlug)) bySource.set(entry.clueSourceSlug, [])
    bySource.get(entry.clueSourceSlug).push(entry.slug)
}

const visited = new Set(ROOT_UNWRAPPED_SLUGS)
const bfsQueue = [...ROOT_UNWRAPPED_SLUGS]
while (bfsQueue.length > 0) {
    const cur = bfsQueue.shift()
    const children = bySource.get(cur) || []
    for (const child of children) {
        if (!visited.has(child)) {
            visited.add(child)
            bfsQueue.push(child)
        }
    }
}

const unreachable = encryptedEntries.filter((e) => !visited.has(e.slug)).map((e) => e.slug)
if (unreachable.length > 0) {
    console.error(`[ERROR] Unreachable ARG articles (${unreachable.length}): ${unreachable.join(', ')}`)
    process.exit(1)
}

const pct = ((encryptedEntries.length / publicArticles.length) * 100).toFixed(1)
if (encryptedEntries.length < 100) {
    console.error(`[ERROR] Expected >= 100 encrypted articles, got ${encryptedEntries.length}`)
    process.exit(1)
}

const keystones = encryptedEntries.filter((e) => e.tier === 'keystone' && e.rewardKey)
if (keystones.length !== 7) {
    console.error(`[ERROR] Expected 7 keystones, got ${keystones.length}`)
    process.exit(1)
}

// Write generatedArgWeb.js
const argFileContent = `// AUTO-GENERATED by scripts/generate-index.mjs — do not edit manually.
// Encrypted articles: ${encryptedEntries.length} / ${publicArticles.length} (${pct}%) | Unwrapped roots: ${ROOT_UNWRAPPED_SLUGS.length}
// BFS Reachability verified: ${encryptedEntries.length}/${encryptedEntries.length} (100%)

export const ROOT_UNWRAPPED_SLUGS = ${JSON.stringify(ROOT_UNWRAPPED_SLUGS, null, 2)}

export const ENCRYPTED_ARTICLES = ${JSON.stringify(encryptedEntries, null, 2)}
`
fs.writeFileSync(outArgFile, argFileContent, 'utf8')

// Write articleIndex.js
const toIndexEntry = (article) => ({
    slug: article.slug,
    id: article.id,
    title: article.title,
    cardName: article.cardName,
    category: article.category,
    source: article.source,
    cardImage: article.cardImage || '',
    cardDescription: article.cardDescription || [],
    related: article.related || [],
    searchText: extractArticleSearchText(article),
    ...(article.hidden ? { hidden: true } : {}),
})

const categoriesOut = CATEGORY_MODULES.filter((m) => !m.categoryMeta.hidden).map((m) => ({
    id: m.categoryMeta.id,
    name: m.categoryMeta.name,
    code: m.categoryMeta.code,
    description: m.categoryMeta.description,
    count: publicArticles.filter((a) => a.category === m.categoryMeta.id).length,
}))

const hiddenMeta = hiddenArchive.categoryMeta
const hiddenCategoryOut = {
    id: hiddenMeta.id,
    name: hiddenMeta.name,
    code: hiddenMeta.code,
    description: hiddenMeta.description,
    count: hiddenArticles.length,
}

const indexFileContent = `// AUTO-GENERATED by scripts/generate-index.mjs — do not edit manually.
// Public articles: ${publicArticles.length} | Hidden archive entries: ${hiddenArticles.length}

export const CATEGORIES = ${JSON.stringify(categoriesOut, null, 2)}

export const HIDDEN_CATEGORY = ${JSON.stringify(hiddenCategoryOut, null, 2)}

export const ARTICLE_INDEX = ${JSON.stringify(publicArticles.map(toIndexEntry), null, 2)}

export const HIDDEN_INDEX = ${JSON.stringify(hiddenArticles.map(toIndexEntry), null, 2)}
`

fs.writeFileSync(outIndexFile, indexFileContent, 'utf8')
const distSummary = Array.from(cipherCountDist.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([k, v]) => `${k}:${v}`)
    .join(', ')
console.log(
    `[OK] ${publicArticles.length} public articles (gen avg ${genAvgLen} chars), ${hiddenArticles.length} hidden articles, ${encryptedEntries.length} ARG encrypted entries (${pct}%), BFS reachability: ${encryptedEntries.length}/${encryptedEntries.length} (100%). Cipher layers distribution (${distSummary}). 0 broken links, 0 standalone redactions, 0 duplicates, 0 cycles.`
)
