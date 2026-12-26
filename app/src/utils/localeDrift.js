// Визначення локалі/регіону браузера та багатомовний/шифровий дрейф
// (uk / ru / en / ja / la / cipher). Безпечно працює як у браузері, так і в Node.js.

import { encryptTextBySpec } from './ciphers.js'

const UK_TO_LAT = {
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'H', 'Ґ': 'G', 'Д': 'D', 'Е': 'E',
    'Є': 'YE', 'Ж': 'ZH', 'З': 'Z', 'И': 'Y', 'І': 'I', 'Ї': 'YI', 'Й': 'Y',
    'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R',
    'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'KH', 'Ц': 'TS', 'Ч': 'CH',
    'Ш': 'SH', 'Щ': 'SHCH', 'Ь': '', 'Ю': 'YU', 'Я': 'YA',
}

function translitBasic(word) {
    return String(word || '').toUpperCase().split('').map((c) => UK_TO_LAT[c] ?? c).join('').toLowerCase()
}

function hashStr(str) {
    let h = 2166136261 >>> 0
    const s = String(str || '')
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h >>> 0
}

const SESSION_SALT = Math.floor(Math.random() * 100000)

export const SUPPORTED_LOCALES = ['uk', 'ru', 'en', 'ja', 'la']

export function getDetectedLocaleCode() {
    if (typeof navigator === 'undefined') return 'uk-UA'
    const list = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || 'uk-UA']
    return String(list[0] || 'uk-UA')
}

export function detectUserLocale() {
    if (typeof navigator === 'undefined') return 'uk'
    const tags = (Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || '']
    ).map((t) => String(t || '').toLowerCase())

    let tz = ''
    try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    } catch {
        tz = ''
    }

    for (const tag of tags) {
        if (tag.startsWith('uk')) return 'uk'
        if (tag.startsWith('ja')) return 'ja'
        if (tag.startsWith('ru')) return 'ru'
        if (tag.startsWith('en')) return 'en'
    }

    if (/kyiv|kiev/i.test(tz)) return 'uk'
    if (/tokyo/i.test(tz)) return 'ja'
    if (/moscow|novosibirsk|yekaterinburg|samara|vladivostok/i.test(tz)) return 'ru'
    return 'en'
}

// Словник ключових слів: 8 спільних кластерних + 14 ключових + 65+ слів архіву
export const MULTILINGUAL_KEY_LEXICON = {
    // 8 спільних кластерних ключів
    'нуль': { uk: 'нуль', ru: 'ноль', en: 'null', ja: '零', la: 'nihil' },
    'луна': { uk: 'луна', ru: 'эхо', en: 'echo', ja: '反響', la: 'resonantia' },
    'зріз': { uk: 'зріз', ru: 'срез', en: 'slice', ja: '断面', la: 'sectio' },
    'відбиток': { uk: 'відбиток', ru: 'слепок', en: 'trace', ja: '痕跡', la: 'vestigium' },
    'тиша': { uk: 'тиша', ru: 'тишина', en: 'silence', ja: '静寂', la: 'silentium' },
    'дрейф': { uk: 'дрейф', ru: 'дрейф', en: 'drift', ja: '漂流', la: 'error' },
    'шов': { uk: 'шов', ru: 'шов', en: 'seam', ja: '継目', la: 'sutura' },
    'вага': { uk: 'вага', ru: 'вес', en: 'weight', ja: '重み', la: 'pondus' },

    // 14 флагманських ключів
    'промінь': { uk: 'промінь', ru: 'луч', en: 'beam', ja: '光線', la: 'radius' },
    'спалах': { uk: 'спалах', ru: 'вспышка', en: 'flash', ja: '閃光', la: 'fulgur' },
    'хвиля': { uk: 'хвиля', ru: 'волна', en: 'wave', ja: '波', la: 'unda' },
    'крига': { uk: 'крига', ru: 'лёд', en: 'ice', ja: '氷', la: 'glacies' },
    'дзеркало': { uk: 'дзеркало', ru: 'зеркало', en: 'mirror', ja: '鏡', la: 'speculum' },
    'берлін': { uk: 'берлін', ru: 'берлин', en: 'berlin', ja: 'ベルリン', la: 'berolinum' },
    'маяк': { uk: 'маяк', ru: 'маяк', en: 'beacon', ja: '灯台', la: 'pharus' },
    'тамам': { uk: 'тамам', ru: 'тамам', en: 'tamam', ja: '終結', la: 'finis' },
    'жужалка': { uk: 'жужалка', ru: 'жужжалка', en: 'buzzer', ja: '雑音', la: 'stridor' },
    'цикада': { uk: 'цикада', ru: 'цикада', en: 'cicada', ja: '蝉', la: 'cicada' },
    'тунель': { uk: 'тунель', ru: 'тоннель', en: 'tunnel', ja: '坑道', la: 'cuniculus' },
    'карта': { uk: 'карта', ru: 'карта', en: 'chart', ja: '海図', la: 'tabula' },
    'гул': { uk: 'гул', ru: 'гул', en: 'hum', ja: '低音', la: 'murmur' },
    'тінь': { uk: 'тінь', ru: 'тень', en: 'shadow', ja: '影', la: 'umbra' },

    // Архівний лексикон
    'горизонт': { uk: 'горизонт', ru: 'горизонт', en: 'horizon', ja: '地平線', la: 'horizontem' },
    'безодня': { uk: 'безодня', ru: 'бездна', en: 'abyss', ja: '深淵', la: 'abyssus' },
    'пергамент': { uk: 'пергамент', ru: 'пергамент', en: 'vellum', ja: '羊皮紙', la: 'membrana' },
    'компас': { uk: 'компас', ru: 'компас', en: 'compass', ja: '羅針盤', la: 'pyxis' },
    'частота': { uk: 'частота', ru: 'частота', en: 'frequency', ja: '周波数', la: 'frequentia' },
    'мегаліт': { uk: 'мегаліт', ru: 'мегалит', en: 'monolith', ja: '巨石', la: 'megalithus' },
    'імпульс': { uk: 'імпульс', ru: 'импульс', en: 'pulse', ja: '脈拍', la: 'impulsus' },
    'орбіта': { uk: 'орбіта', ru: 'орбита', en: 'orbit', ja: '軌道', la: 'orbita' },
    'айсберг': { uk: 'айсберг', ru: 'айсберг', en: 'iceberg', ja: '氷山', la: 'glacies' },
    'символ': { uk: 'символ', ru: 'символ', en: 'glyph', ja: '記号', la: 'signum' },
    'слід': { uk: 'слід', ru: 'след', en: 'mark', ja: '跡', la: 'nota' },
    'сигнал': { uk: 'сигнал', ru: 'сигнал', en: 'signal', ja: '信号', la: 'signalis' },
    'камінь': { uk: 'камінь', ru: 'камень', en: 'stone', ja: '石', la: 'lapis' },
    'рефлекс': { uk: 'рефлекс', ru: 'рефлекс', en: 'reflex', ja: '反射', la: 'reflexus' },
    'туман': { uk: 'туман', ru: 'туман', en: 'fog', ja: '霧', la: 'nebula' },
    'пульсар': { uk: 'пульсар', ru: 'пульсар', en: 'pulsar', ja: 'パルサー', la: 'pulsar' },
    'поріг': { uk: 'поріг', ru: 'порог', en: 'threshold', ja: '閾値', la: 'limen' },
    'маятник': { uk: 'маятник', ru: 'маятник', en: 'pendulum', ja: '振子', la: 'pendulum' },
    'дзвін': { uk: 'дзвін', ru: 'колокол', en: 'bell', ja: '鐘', la: 'campana' },
    'печатка': { uk: 'печатка', ru: 'печать', en: 'seal', ja: '印章', la: 'sigillum' },
    'руїна': { uk: 'руїна', ru: 'руина', en: 'ruin', ja: '廃墟', la: 'ruina' },
    'шифр': { uk: 'шифр', ru: 'шифр', en: 'cipher', ja: '暗号', la: 'cifra' },
    'шторм': { uk: 'шторм', ru: 'шторм', en: 'storm', ja: '嵐', la: 'tempestas' },
    'ефір': { uk: 'ефір', ru: 'эфир', en: 'ether', ja: '空域', la: 'aether' },
    'лабіринт': { uk: 'лабіринт', ru: 'лабиринт', en: 'maze', ja: '迷宮', la: 'labyrinthus' },
    'зсув': { uk: 'зсув', ru: 'сдвиг', en: 'shift', ja: '変位', la: 'lapsus' },
    'спектр': { uk: 'спектр', ru: 'спектр', en: 'spectrum', ja: '分光', la: 'spectrum' },
    'атлас': { uk: 'атлас', ru: 'атлас', en: 'atlas', ja: '図録', la: 'atlas' },
    'шум': { uk: 'шум', ru: 'шум', en: 'noise', ja: '雑音', la: 'strepitus' },
    'кристал': { uk: 'кристал', ru: 'кристалл', en: 'crystal', ja: '結晶', la: 'crystallum' },
    'моноліт': { uk: 'моноліт', ru: 'монолит', en: 'slab', ja: '一枚岩', la: 'monolithus' },
    'кратер': { uk: 'кратер', ru: 'кратер', en: 'crater', ja: '火口', la: 'crater' },
    'світло': { uk: 'світло', ru: 'свет', en: 'light', ja: '光', la: 'lux' },
    'вікно': { uk: 'вікно', ru: 'окно', en: 'window', ja: '窓', la: 'fenestra' },
    'потік': { uk: 'потік', ru: 'поток', en: 'stream', ja: '流束', la: 'fluxus' },
    'магніт': { uk: 'магніт', ru: 'магнит', en: 'magnet', ja: '磁石', la: 'magnes' },
    'протокол': { uk: 'протокол', ru: 'протокол', en: 'protocol', ja: '手順', la: 'protocollum' },
    'сфера': { uk: 'сфера', ru: 'сфера', en: 'sphere', ja: '球体', la: 'sphaera' },
    'резонанс': { uk: 'резонанс', ru: 'резонанс', en: 'resonance', ja: '共鳴', la: 'resonus' },
    'міраж': { uk: 'міраж', ru: 'мираж', en: 'mirage', ja: '蜃気楼', la: 'species' },
    'індекс': { uk: 'індекс', ru: 'индекс', en: 'index', ja: '索引', la: 'index' },
    'примара': { uk: 'примара', ru: 'призрак', en: 'phantom', ja: '幻影', la: 'spectrum' },
    'глибина': { uk: 'глибина', ru: 'глубина', en: 'depth', ja: '深度', la: 'altitudo' },
    'острів': { uk: 'острів', ru: 'остров', en: 'island', ja: '孤島', la: 'insula' },
    'печера': { uk: 'печера', ru: 'пещера', en: 'cave', ja: '洞窟', la: 'caverna' },
    'клітина': { uk: 'клітина', ru: 'клетка', en: 'cell', ja: '細胞', la: 'cella' },
    'матриця': { uk: 'матриця', ru: 'матрица', en: 'matrix', ja: '行列', la: 'matrix' },
    'північ': { uk: 'північ', ru: 'север', en: 'north', ja: '北', la: 'septentrio' },
    'розлом': { uk: 'розлом', ru: 'разлом', en: 'rift', ja: '裂け目', la: 'fissura' },
    'антена': { uk: 'антена', ru: 'антенна', en: 'antenna', ja: '空中線', la: 'antenna' },
    'хроніка': { uk: 'хроніка', ru: 'хроника', en: 'chronicle', ja: '年代記', la: 'chronica' },
    'радар': { uk: 'радар', ru: 'радар', en: 'radar', ja: '探知機', la: 'radar' },
    'вежа': { uk: 'вежа', ru: 'башня', en: 'tower', ja: '塔', la: 'turris' },
    'канал': { uk: 'канал', ru: 'канал', en: 'channel', ja: '経路', la: 'canalis' },
    'корона': { uk: 'корона', ru: 'корона', en: 'corona', ja: '光冠', la: 'corona' },
    'скеля': { uk: 'скеля', ru: 'скала', en: 'rock', ja: '岩', la: 'rupes' },
    'рейс': { uk: 'рейс', ru: 'рейс', en: 'flight', ja: '便名', la: 'cursus' },
    'архів': { uk: 'архів', ru: 'архив', en: 'archive', ja: '書庫', la: 'archivum' },
    'пульс': { uk: 'пульс', ru: 'пульс', en: 'beat', ja: '鼓動', la: 'pulsus' },
    'колона': { uk: 'колона', ru: 'колонна', en: 'pillar', ja: '柱', la: 'columna' },
    'ртуть': { uk: 'ртуть', ru: 'ртуть', en: 'mercury', ja: '水銀', la: 'hydrargyrum' },
    'шахта': { uk: 'шахта', ru: 'шахта', en: 'shaft', ja: '立坑', la: 'fodina' },
    'затміння': { uk: 'затміння', ru: 'затмение', en: 'eclipse', ja: '日食', la: 'eclipsis' },
    'сон': { uk: 'сон', ru: 'сон', en: 'dream', ja: '夢', la: 'somnium' },
    'память': { uk: 'пам’ять', ru: 'память', en: 'memory', ja: '記憶', la: 'memoria' },
    "пам'ять": { uk: 'пам’ять', ru: 'память', en: 'memory', ja: '記憶', la: 'memoria' },
    'чума': { uk: 'чума', ru: 'чума', en: 'plague', ja: '疫病', la: 'pestis' },
    'сміх': { uk: 'сміх', ru: 'смех', en: 'laughter', ja: '笑い', la: 'risus' },
    'струм': { uk: 'струм', ru: 'ток', en: 'current', ja: '電流', la: 'fluens' },
    'ехо': { uk: 'ехо', ru: 'эхо', en: 'reverb', ja: '残響', la: 'echo' },
    'факел': { uk: 'факел', ru: 'факел', en: 'torch', ja: '松明', la: 'fax' },
    'знак': { uk: 'знак', ru: 'знак', en: 'omen', ja: '兆候', la: 'signum' },
    'гліф': { uk: 'гліф', ru: 'глиф', en: 'sigil', ja: '文字', la: 'glyph' },
    'темрява': { uk: 'темрява', ru: 'тьма', en: 'dark', ja: '暗闇', la: 'tenebrae' },
    'озеро': { uk: 'озеро', ru: 'озеро', en: 'lake', ja: '湖', la: 'lacus' },
    'вітер': { uk: 'вітер', ru: 'ветер', en: 'wind', ja: '風', la: 'ventus' },
    'мост': { uk: 'міст', ru: 'мост', en: 'bridge', ja: '橋', la: 'pons' },
    'стріла': { uk: 'стріла', ru: 'стрела', en: 'arrow', ja: '矢', la: 'sagitta' },
}

export function getKeyTranslations(ukWord) {
    const clean = String(ukWord || '').trim().toLowerCase()
    const hit = MULTILINGUAL_KEY_LEXICON[clean]
    if (hit) return { ...hit }
    const lat = translitBasic(clean) || clean
    return {
        uk: clean,
        ru: clean,
        en: lat,
        ja: clean,
        la: lat,
    }
}

export function getAllLocaleKeyVariants(ukWord) {
    const clean = String(ukWord || '').trim().toLowerCase()
    const tr = getKeyTranslations(clean)
    return Array.from(new Set([
        clean,
        translitBasic(clean),
        tr.uk?.toLowerCase(),
        tr.ru?.toLowerCase(),
        tr.en?.toLowerCase(),
        tr.ja?.toLowerCase(),
        tr.la?.toLowerCase(),
    ].filter(Boolean)))
}

export function localizeKeyWord(translations, seed = '') {
    if (!translations || typeof translations !== 'object') return ''
    const userLoc = detectUserLocale()
    const h = hashStr(`${seed}:${SESSION_SALT}:${userLoc}`) % 100

    let chosen = 'uk'
    if (h < 50) {
        chosen = userLoc
    } else if (h < 80) {
        chosen = 'uk'
    } else {
        const others = SUPPORTED_LOCALES.filter((l) => l !== 'uk')
        chosen = others[hashStr(`${seed}:alt:${SESSION_SALT}`) % others.length]
    }

    return translations[chosen] || translations.uk || translations.en || ''
}

export const UI_DRIFT_PHRASES = {
    siteSub: {
        uk: 'Матеріал з Вікіпедії — вільної енциклопедії.',
        ru: 'Материал из Википедии — свободной энциклопедии без автора.',
        en: 'From Wikipedia — the free encyclopedia with no editor.',
        ja: 'ウィキペディアから — 著者不在の自由な百科事典。',
        la: 'Ex Vicipaedia — encyclopaedia sine auctore.',
    },
    seeAlso: {
        uk: 'Див. також',
        ru: 'См. также',
        en: 'See also',
        ja: '関連項目',
        la: 'Vide etiam',
    },
    welcomeSub: {
        uk: 'вільної енциклопедії, яку не редагував ніхто.',
        ru: 'свободной энциклопедии, которую никто не писал.',
        en: 'the free encyclopedia nobody ever wrote.',
        ja: '誰も書いたことのない自由な百科事典。',
        la: 'encyclopaediae liberae quam nemo scripsit.',
    },
    navHome: {
        uk: 'Головна',
        ru: 'Главная',
        en: 'Main',
        ja: '索引',
        la: 'Principium',
    },
    navArchive: {
        uk: 'Усі статті',
        ru: 'Все статьи',
        en: 'All pages',
        ja: '全記録',
        la: 'Omnes paginae',
    },
    navTools: {
        uk: 'Інструменти',
        ru: 'Инструменты',
        en: 'Tools',
        ja: '機構',
        la: 'Instrumenta',
    },
    navRandom: {
        uk: 'Випадкова стаття',
        ru: 'Случайная статья',
        en: 'Random page',
        ja: '無作為',
        la: 'Pagina fortuita',
    },
    footerVisitor: {
        uk: 'Відвідувач №',
        ru: 'Посетитель №',
        en: 'Visitor #',
        ja: '訪問者 №',
        la: 'Lector №',
    },
    archiveSubtitle: {
        uk: 'Алфавітний та тематичний перелік сторінок.',
        ru: 'Алфавитный и тематический перечень страниц.',
        en: 'Alphabetical index of unauthored entries.',
        ja: '著者不明の項目一覧。',
        la: 'Index alphabeticus sine indice.',
    },
    searchPlaceholder: {
        uk: 'Пошук...',
        ru: 'Поиск...',
        en: 'Search...',
        ja: '検索...',
        la: 'Quaere...',
    },
}

const DRIFT_CIPHERS = ['atbash', 'glagolitic', 'reverse', 'base64', 'braille']

export function pickDriftedUiText(phraseId, { driftChance = 0.24, allowCipher = true } = {}) {
    const dict = UI_DRIFT_PHRASES[phraseId]
    if (!dict) return ''

    if (Math.random() >= driftChance) {
        return dict.uk
    }

    const userLoc = detectUserLocale()
    const roll = Math.random()

    if (allowCipher && roll < 0.22) {
        const c = DRIFT_CIPHERS[Math.floor(Math.random() * DRIFT_CIPHERS.length)]
        return encryptTextBySpec(dict.uk, c, null)
    }

    if (roll < 0.65 && dict[userLoc]) {
        return dict[userLoc]
    }

    const randomLang = SUPPORTED_LOCALES[Math.floor(Math.random() * SUPPORTED_LOCALES.length)]
    return dict[randomLang] || dict.uk
}

export const DRIFT_MICRO_FRAGMENTS = {
    uk: [
        'Час першої правки у цьому рядку відсутній — індекс просто продовжив речення.',
        'У копії цієї сторінки підпис збігається з нульовим байтом.',
        'Свідчення вище відтворено точно, але в реєстрі немає людини, яка його залишила.',
    ],
    ru: [
        'Дата первой правки отсутствует: строка была сгенерирована по остаточному контуру вопроса.',
        'Ни один человек не закрывал эту страницу — индекс продолжает говорить в пустой комнате.',
    ],
    en: [
        'No author ID exists for this revision; the sentence completed itself from residual curiosity.',
        'Every witness quoted above shares the same cadence of hesitation. Nobody was on shift.',
    ],
    ja: [
        'この項目の作成者は記録に存在しない。文章だけが空の部屋で続いている。',
        '証言の句読点の間隔は、1954年と1999年で完全に一致している。',
    ],
    la: [
        'Nullus auctor in tabula invenitur; textus per se continuat.',
        'Non testis loquitur, sed forma statistica dubitationis humanae.',
    ],
}

export function pickArticleDriftFragment(slug) {
    if (Math.random() > 0.18) return null
    const userLoc = detectUserLocale()
    const roll = Math.random()
    const lang = roll < 0.5 ? userLoc : SUPPORTED_LOCALES[Math.floor(Math.random() * SUPPORTED_LOCALES.length)]
    const pool = DRIFT_MICRO_FRAGMENTS[lang] || DRIFT_MICRO_FRAGMENTS.uk
    const text = pool[hashStr(`${slug}:${SESSION_SALT}`) % pool.length]
    if (roll > 0.85) {
        const c = DRIFT_CIPHERS[hashStr(`${slug}:dc:${SESSION_SALT}`) % DRIFT_CIPHERS.length]
        return encryptTextBySpec(text, c, null)
    }
    return text
}
