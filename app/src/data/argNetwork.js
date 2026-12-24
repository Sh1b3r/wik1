import { CIPHER_LABELS, encryptTextBySpec } from '../utils/ciphers.js'

// 18 повністю зашифрованих статей (~14% публічного архіву):
// 7 двокрокових ланцюжків (SEC-01..SEC-07) -> 7 Ключів Секторів -> Фінал /sec-00
// + 4 бонусні зашифровані статті.

export const ENCRYPTED_ARTICLES = [
    // === SEC-01: Космос і час ===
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

    // === SEC-02: Океан і Земля ===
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

    // === SEC-03: Шифри, книги й манускрипти ===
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

    // === SEC-04: Зникнення та загадкові події ===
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

    // === SEC-05: Радіо, ефір та інтернет ===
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

    // === SEC-06: Артефакти та давня історія ===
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

    // === SEC-07: Біологія, свідомість та аномалії ===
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

    // === 4 бонусні зашифровані статті ===
    {
        slug: 'dark-flow',
        sector: 'SEC-01',
        tier: 'bonus',
        cipherType: 'caesar',
        cipherParam: 3,
        acceptedKeys: ['дрейф', '3', '+3', 'drift'],
        clueSourceSlug: 'great-attractor',
        clueCipher: 'base64',
        cluePlaintext: 'ЦІЛЬ: dark-flow | ШИФР: Цезар +3 | КЛЮЧ: ДРЕЙФ',
    },
    {
        slug: 'kola-superdeep',
        sector: 'SEC-02',
        tier: 'bonus',
        cipherType: 'vigenere',
        cipherParam: 'ГЛИБИНА',
        acceptedKeys: ['глибина', '12262', 'depth'],
        clueSourceSlug: 'door-to-hell',
        clueCipher: 'hex',
        cluePlaintext: 'ЦІЛЬ: kola-superdeep | ШИФР: Віженер | КЛЮЧ: ГЛИБИНА',
    },
    {
        slug: 'book-of-soyga',
        sector: 'SEC-03',
        tier: 'bonus',
        cipherType: 'atbash',
        cipherParam: null,
        acceptedKeys: ['сойга', 'soyga', '36', 'атбаш'],
        clueSourceSlug: 'codex-gigas',
        clueCipher: 'morse',
        cluePlaintext: 'TARGET BOOK-OF-SOYGA / CIPHER ATBASH / KEY SOYGA',
    },
    {
        slug: 'isdal-woman',
        sector: 'SEC-04',
        tier: 'bonus',
        cipherType: 'vigenere',
        cipherParam: 'БЕРГЕН',
        acceptedKeys: ['берген', 'bergen', '1970'],
        clueSourceSlug: 'dyatlov-pass',
        clueCipher: 'rot13',
        cluePlaintext: 'TARGET: isdal-woman | CIPHER: Vigenere | KEY: BERGEN (БЕРГЕН)',
    },
]

export const SECTOR_KEYS = ENCRYPTED_ARTICLES
    .filter((entry) => entry.tier === 'keystone' && entry.rewardKey)
    .map((entry) => ({
        ...entry.rewardKey,
        articleSlug: entry.slug,
    }))

export const OMEGA_OVERRIDE_KEYS = ['омега-1998', 'omega-1998', 'sec-00', 'омега1998']

const UNLOCKED_STORAGE_KEY = 'wiki_arg_unlocked_v1'
const CLEAR_MODE_KEY = 'wiki_arg_clear_mode_v1'
const FINALE_OVERRIDE_KEY = 'wiki_arg_finale_override_v1'
const OBSERVER_KEY = 'wiki_arg_observer_v1'
const HIT_COUNTER_KEY = 'wiki_retro_hits_v1'

const bySlug = new Map(ENCRYPTED_ARTICLES.map((item) => [item.slug, item]))

export function getEncryptedConfig(slug) {
    const entry = bySlug.get(slug)
    if (!entry) return null
    return {
        ...entry,
        cipherLabel: CIPHER_LABELS[entry.cipherType] || entry.cipherType,
        clueCipherLabel: CIPHER_LABELS[entry.clueCipher] || entry.clueCipher,
    }
}

export function getCluesHostedInArticle(slug) {
    return ENCRYPTED_ARTICLES
        .filter((item) => item.clueSourceSlug === slug)
        .map((item) => ({
            targetSlug: item.slug,
            sector: item.sector,
            tier: item.tier,
            clueCipher: item.clueCipher,
            clueCipherLabel: CIPHER_LABELS[item.clueCipher] || item.clueCipher,
            encodedClue: encryptTextBySpec(item.cluePlaintext, item.clueCipher, null),
        }))
}

export function getUnlockedArticles() {
    if (typeof window === 'undefined') return []
    try {
        const raw = window.localStorage.getItem(UNLOCKED_STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export function isArticleUnlocked(slug) {
    return getUnlockedArticles().includes(slug)
}

export function getClearArchiveMode() {
    if (typeof window === 'undefined') return false
    try {
        return window.localStorage.getItem(CLEAR_MODE_KEY) === '1'
    } catch {
        return false
    }
}

export function setClearArchiveMode(enabled) {
    if (typeof window === 'undefined') return
    try {
        window.localStorage.setItem(CLEAR_MODE_KEY, enabled ? '1' : '0')
    } catch {
        // ignore storage errors
    }
}

export function isArticleReadable(slug) {
    if (!bySlug.has(slug)) return true
    return isArticleUnlocked(slug) || getClearArchiveMode()
}

export function tryUnlockArticle(slug, rawKey) {
    const entry = bySlug.get(slug)
    if (!entry) return { ok: false, rewardKey: null }

    const normalized = String(rawKey || '').trim().toLowerCase()
    if (!normalized) return { ok: false, rewardKey: null }

    const matched = entry.acceptedKeys.some((k) => k.toLowerCase() === normalized)
    if (!matched) return { ok: false, rewardKey: null }

    if (typeof window !== 'undefined') {
        try {
            const current = getUnlockedArticles()
            if (!current.includes(slug)) {
                window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify([...current, slug]))
            }
        } catch {
            // ignore
        }
    }

    return { ok: true, rewardKey: entry.rewardKey || null }
}

export function getCollectedSectorKeys() {
    const unlocked = new Set(getUnlockedArticles())
    return SECTOR_KEYS.filter((sk) => unlocked.has(sk.articleSlug))
}

export function isFinaleOverrideActive() {
    if (typeof window === 'undefined') return false
    try {
        return window.localStorage.getItem(FINALE_OVERRIDE_KEY) === '1'
    } catch {
        return false
    }
}

export function tryOmegaOverride(rawKey) {
    const normalized = String(rawKey || '').trim().toLowerCase()
    if (!OMEGA_OVERRIDE_KEYS.includes(normalized)) return false
    if (typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(FINALE_OVERRIDE_KEY, '1')
        } catch {
            // ignore
        }
    }
    return true
}

export function isFinaleUnlocked() {
    return isFinaleOverrideActive() || getCollectedSectorKeys().length >= SECTOR_KEYS.length
}

export function getObserverProfile() {
    if (typeof window === 'undefined') {
        return { id: 'OBS-1998-0000', startedAt: '1998-11-22T00:00:00Z' }
    }
    try {
        const raw = window.localStorage.getItem(OBSERVER_KEY)
        if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed?.id) return parsed
        }
        const randHex = Math.floor(Math.random() * 0xffff)
            .toString(16)
            .toUpperCase()
            .padStart(4, '0')
        const profile = {
            id: `OBS-1998-${randHex}`,
            startedAt: new Date().toISOString(),
        }
        window.localStorage.setItem(OBSERVER_KEY, JSON.stringify(profile))
        return profile
    } catch {
        return { id: 'OBS-1998-404A', startedAt: new Date().toISOString() }
    }
}

export function getRetroHitCount() {
    if (typeof window === 'undefined') return 4815
    try {
        const raw = window.localStorage.getItem(HIT_COUNTER_KEY)
        const base = raw ? parseInt(raw, 10) : 4814
        const next = (Number.isFinite(base) ? base : 4814) + 1
        window.localStorage.setItem(HIT_COUNTER_KEY, String(next))
        return next
    } catch {
        return 4815
    }
}
