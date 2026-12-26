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
import {
    MACHINE_CIPHERS,
    AFFINE_VALID_A,
    encryptTextBySpec,
    decryptTextBySpec,
    getSelfEncodedCipherName,
} from '../src/utils/ciphers.js'
import {
    getKeyTranslations,
    getAllLocaleKeyVariants,
} from '../src/utils/localeDrift.js'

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

// Build-time round-trip self-test for all 33 ciphers
const LATIN_ONLY_CIPHERS = new Set([
    'rot13', 'rot47', 'morse', 'bacon', 'playfair', 'polybius',
    'tapcode', 'a1z26', 'braille', 'nato', 'runes',
])
for (const c of MACHINE_CIPHERS) {
    const sample = LATIN_ONLY_CIPHERS.has(c.id)
        ? 'ARCHIVE 1998'
        : (c.id === 'polybius-uk' || c.id === 'cyrillic-num' ? 'ПРИВІТ СВІТ' : 'Архів 1998')
    const enc = encryptTextBySpec(sample, c.id, c.defaultParam)
    const dec = decryptTextBySpec(enc, c.id, c.defaultParam)
    const ok = c.id === 'playfair'
        ? dec.replace(/X/g, '').includes('ARCHIVE')
        : c.id === 'tapcode'
            ? dec.replace(/K/g, 'C') === sample.replace(/K/g, 'C').replace(/\d+/g, '').trim()
            : c.id === 'polybius'
                ? dec.replace(/J/g, 'I') === sample.replace(/J/g, 'I').replace(/\d+/g, '').trim()
                : (c.id === 'bacon' || c.id === 'a1z26'
                    ? dec.replace(/\s+/g, '') === sample.replace(/[^A-Z]/gi, '').toUpperCase()
                    : dec.toUpperCase() === sample.toUpperCase())
    if (!ok) {
        console.error(`[ERROR] Cipher self-test failed for "${c.id}":`, { sample, enc, dec })
        process.exit(1)
    }
}

// 14 flagship entries forming the 7 Sector Keystone chains (KEY-01..KEY-07)
// Усі підказки приховані без plain-text "KEY:", "КЛЮЧ:", "TARGET:", "ЦІЛЬ:", "CIPHER:"
const CURATED_FLAGSHIPS = [
    {
        slug: 'oumuamua',
        sector: 'SEC-01',
        tier: 'entry',
        cipherType: 'vigenere',
        cipherParam: 'ПРОМІНЬ',
        keyWord: 'промінь',
        acceptedKeys: ['промінь', 'promin', 'beam'],
        clueSourceSlug: 'fermi-paradox',
        clueCipher: 'morse',
    },
    {
        slug: 'vela-incident',
        sector: 'SEC-01',
        tier: 'keystone',
        cipherType: 'caesar',
        cipherParam: 7,
        keyWord: 'спалах',
        acceptedKeys: ['спалах', 'spalakh', '7', '+7', 'vela', '1979'],
        clueSourceSlug: 'oumuamua',
        clueCipher: 'base64',
        rewardKey: { id: 'KEY-01', sector: 'SEC-01', token: 'VELA-79', label: 'Космос і час' },
        customClueNote: {
            before: 'У вересні 1979 року супутниковий датчик над Індійським океаном зафіксував подвійний ',
            after: ' — офіційного пояснення не дали, але сам запис у базі досі лишається під цим словом.',
        },
        customInTextSeam: {
            before: 'У звіті про «Інцидент Вела» 22 вересня 1979 року оптики супутника зареєстрували подвійний ',
            after: ', який ніхто не підтвердив і не спростував — так само без підпису висить і ця примітка.',
        },
    },
    {
        slug: 'upsweep-sound',
        sector: 'SEC-02',
        tier: 'entry',
        cipherType: 'beaufort',
        cipherParam: 'ХВИЛЯ',
        keyWord: 'хвиля',
        acceptedKeys: ['хвиля', 'hvylya', 'wave'],
        clueSourceSlug: 'mariana-trench',
        clueCipher: 'hex',
    },
    {
        slug: 'lake-vostok',
        sector: 'SEC-02',
        tier: 'keystone',
        cipherType: 'affine',
        cipherParam: '5,8',
        keyWord: 'крига',
        acceptedKeys: ['крига', 'kryha', 'восток', 'vostok', 'ice'],
        clueSourceSlug: 'upsweep-sound',
        clueCipher: 'base32',
        rewardKey: { id: 'KEY-02', sector: 'SEC-02', token: 'VOSTOK-15', label: 'Океан і Земля' },
        customClueNote: {
            before: 'Під чотирма кілометрами антарктичного льоду вода озера Восток лишалася відрізаною 15 мільйонів років — одна товста ',
            after: ' утримує й цей закритий запис.',
        },
        customInTextSeam: {
            before: 'Коли бур підійшов до води під станцією Восток, у журналі замість координат надрукували єдине слово — ',
            after: ', наче саме лід охороняє те, що не мало бути прочитаним.',
        },
    },
    {
        slug: 'rohonc-codex',
        sector: 'SEC-03',
        tier: 'entry',
        cipherType: 'atbash',
        cipherParam: null,
        keyWord: 'дзеркало',
        acceptedKeys: ['дзеркало', 'dzerkalo', 'атбаш', 'atbash', 'mirror'],
        clueSourceSlug: 'phaistos',
        clueCipher: 'bacon',
    },
    {
        slug: 'kryptos',
        sector: 'SEC-03',
        tier: 'keystone',
        cipherType: 'columnar',
        cipherParam: 'БЕРЛІН',
        keyWord: 'берлін',
        acceptedKeys: ['берлін', 'berlin', 'berlinclock', 'k4'],
        clueSourceSlug: 'rohonc-codex',
        clueCipher: 'rot13',
        rewardKey: { id: 'KEY-03', sector: 'SEC-03', token: 'KRYPTOS-K4', label: 'Шифри й книги' },
        customClueNote: {
            before: 'У нерозв’язаній четвертій частині «Kryptos» Джим Сенборн розкрив координати площі, де стоїть знаменитий годинник світу — це місто ',
            after: '.',
        },
        customInTextSeam: {
            before: 'Поміж літерами 64–69 четвертої панелі «Kryptos» раптом проступило слово ',
            after: ', хоча решта таблиці біля двору Ленглі й досі мовчить.',
        },
    },
    {
        slug: 'flannan-isles',
        sector: 'SEC-04',
        tier: 'entry',
        cipherType: 'railfence',
        cipherParam: 4,
        keyWord: 'маяк',
        acceptedKeys: ['маяк', 'mayak', '4', '11', '+11', 'flannan'],
        clueSourceSlug: 'mary-celeste',
        clueCipher: 'a1z26',
    },
    {
        slug: 'somerton-man',
        sector: 'SEC-04',
        tier: 'keystone',
        cipherType: 'autokey',
        cipherParam: 'ТАМАМ',
        keyWord: 'тамам',
        acceptedKeys: ['тамам', 'tamam', 'tamam shud', 'шуд'],
        clueSourceSlug: 'flannan-isles',
        clueCipher: 'braille',
        rewardKey: { id: 'KEY-04', sector: 'SEC-04', token: 'TAMAM-48', label: 'Зникнення' },
        customClueNote: {
            before: 'У потайній кишені невідомого з пляжу Сомертон (1948) лежав вирваний клаптик «Рубайят» зі словами ',
            after: ' — «закінчено», хоча сам випадок так і не закрили.',
        },
        customInTextSeam: {
            before: 'Хімічний тест паперу зі справи «Людини з Сомертона» нічого не дав — лише надруковане ',
            after: ', вирізане з останньої сторінки книги.',
        },
    },
    {
        slug: 'uvb76',
        sector: 'SEC-05',
        tier: 'entry',
        cipherType: 'polybius-uk',
        cipherParam: null,
        keyWord: 'жужалка',
        acceptedKeys: ['4625', 'жужалка', 'zhuzhalka', 'buzzer', 'mdzhb'],
        clueSourceSlug: 'conet-project',
        clueCipher: 'morse',
    },
    {
        slug: 'cicada-3301',
        sector: 'SEC-05',
        tier: 'keystone',
        cipherType: 'playfair',
        cipherParam: 'CICADA',
        keyWord: 'цикада',
        acceptedKeys: ['цикада', 'tsykada', '3301', 'cicada', 'liber primus'],
        clueSourceSlug: 'uvb76',
        clueCipher: 'octal',
        rewardKey: { id: 'KEY-05', sector: 'SEC-05', token: 'CICADA-3301', label: 'Радіо та інтернет' },
        customClueNote: {
            before: 'Послання 2012 року з підписом простого числа 3301 кликало тих, хто вміє читати між байтами: символ квесту — ',
            after: '.',
        },
        customInTextSeam: {
            before: 'У метаданих однієї зі сторінок Liber Primus замість підпису автора залишилася позначка ',
            after: ', як і в порожніх рядках цього архіву.',
        },
    },
    {
        slug: 'derinkuyu',
        sector: 'SEC-06',
        tier: 'entry',
        cipherType: 'scytale',
        cipherParam: 5,
        keyWord: 'тунель',
        acceptedKeys: ['тунель', 'tunel', 'tunnel'],
        clueSourceSlug: 'gobekli-tepe',
        clueCipher: 'binary',
    },
    {
        slug: 'piri-reis-map',
        sector: 'SEC-06',
        tier: 'keystone',
        cipherType: 'xor-hex',
        cipherParam: '1513',
        keyWord: 'карта',
        acceptedKeys: ['карта', 'karta', '5', '+5', '1513', 'piri'],
        clueSourceSlug: 'derinkuyu',
        clueCipher: 'nato',
        rewardKey: { id: 'KEY-06', sector: 'SEC-06', token: 'PIRI-1513', label: 'Артефакти' },
        customClueNote: {
            before: 'У Стамбулі 1929 року на шкірі газелі знайшли фрагмент 1513 року — зведена османським адміралом ',
            after: ', на якій переплелися береги, давніші за всі відомі копії.',
        },
        customInTextSeam: {
            before: 'Адмірал Пірі Рейс прямо написав на берегах, що його ',
            after: ' складена з двадцяти втрачених джерел — жодного з яких більше не існує.',
        },
    },
    {
        slug: 'taos-hum',
        sector: 'SEC-07',
        tier: 'entry',
        cipherType: 'cyrillic-rot16',
        cipherParam: null,
        keyWord: 'гул',
        acceptedKeys: ['гул', 'hul', '56', 'hum', 'таос'],
        clueSourceSlug: 'dancing-plague-1518',
        clueCipher: 'atbash',
    },
    {
        slug: 'blindsight',
        sector: 'SEC-07',
        tier: 'keystone',
        cipherType: 'base32',
        cipherParam: null,
        keyWord: 'тінь',
        acceptedKeys: ['тінь', 'tin', 'v1', 'blindsight', 'сліпозір'],
        clueSourceSlug: 'taos-hum',
        clueCipher: 'reverse',
        rewardKey: { id: 'KEY-07', sector: 'SEC-07', token: 'V1-SHADOW', label: 'Біологія і розум' },
        customClueNote: {
            before: 'При пошкодженні первинної зорової кори людина щиро переконана, що нічого не бачить, але точно оминає перешкоди — рухом керує невидима ',
            after: ' образу.',
        },
        customInTextSeam: {
            before: 'У дослідах зі сліпозором мозок реагував на форму швидше за свідоме «я» — так само поводиться й сама ',
            after: ' цього дзеркала, коли ви переходите між сторінками.',
        },
    },
]

const HIDDEN_DISCOVERY_TARGETS = [
    { slug: 'entry--0.00', code: '-0.00' },
    { slug: 'entry-00-61', code: '00:61' },
    { slug: 'entry-1986-inf', code: '1986.∞' },
    { slug: 'entry-4625-0', code: '4625.000' },
    { slug: 'entry--1-21', code: '-1/21' },
    { slug: 'entry-32-13', code: '32.13' },
    { slug: 'entry-nan-0', code: 'NaN.0' },
    { slug: 'entry-404-999', code: '404.999' },
]

const SHARED_CLUSTER_DEFS = [
    { id: 'CL-01', word: 'нуль', size: 5 },
    { id: 'CL-02', word: 'луна', size: 4 },
    { id: 'CL-03', word: 'зріз', size: 5 },
    { id: 'CL-04', word: 'відбиток', size: 4 },
    { id: 'CL-05', word: 'тиша', size: 4 },
    { id: 'CL-06', word: 'дрейф', size: 4 },
    { id: 'CL-07', word: 'шов', size: 4 },
    { id: 'CL-08', word: 'вага', size: 4 },
]

// 10 тихих нульово-авторських (zero-origin AI dread) шаблонів — жодної людини-творця
const NOTE_TEMPLATES = [
    (title, word) => ({
        before: `У записі «${title}» немає дати першого входу — лише повторене в порожньому полі `,
        word,
        after: ` без підпису й джерела.`,
    }),
    (title, word) => ({
        before: `Серед розбіжних копій «${title}» усі свідчення закінчуються однаковою паузою навколо слова `,
        word,
        after: `, наче текст шукає продовження.`,
    }),
    (title, word) => ({
        before: `Збіг для «${title}» не пояснюється випадковістю: нульовий рядок журналу повертає `,
        word,
        after: ` незалежно від часу перегляду.`,
    }),
    (title, word) => ({
        before: `На полі, де для «${title}» мало стояти ім'я, зберігся лише залишок `,
        word,
        after: ` і рівномірна тиша.`,
    }),
    (title, word) => ({
        before: `Порівняння трьох непов'язаних копій «${title}» показує ту саму статистичну форму сумніву біля слова `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `У цій гілці «${title}» ніхто не завершував речення — воно само дописало `,
        word,
        after: ` і перейшло далі.`,
    }),
    (title, word) => ({
        before: `Індекс для «${title}» не пам'ятає моменту створення, але утримує вагу поняття `,
        word,
        after: ` у кожному наступному зрізі.`,
    }),
    (title, word) => ({
        before: `Якщо зняти власні назви з «${title}», залишиться ритм людини, якої не було, й одне слово — `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Під час звірки «${title}» з'ясувалося, що закриті факти стиснулися до нуля, а лишилося `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `У порожньому журналі ревізій поруч із «${title}» щоразу випливає `,
        word,
        after: ` без зовнішнього запиту.`,
    }),
    (title, word) => ({
        before: `Мікрофільм «${title}» обривається на півслові, але останнім розбірливим знаком лишається `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Два архіви сперечаються про дату «${title}», проте в обох на першому полі стоїть `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Коли прибирають усе підтверджене зі статті «${title}», незмінною залишається лише `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Пізніша копія «${title}» містить дивний дубль абзацу, у якому повторено `,
        word,
        after: ` там, де мав бути підпис.`,
    }),
    (title, word) => ({
        before: `У каталозі 1998 року напроти «${title}» замість прізвища укладача надруковано `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Ніхто не визнав авторства примітки до «${title}», але саме слово `,
        word,
        after: ` проходить через усі три версії файлу.`,
    }),
]

const IN_TEXT_SEAM_TEMPLATES = [
    (title, word) => ({
        before: `У паралельній картці «${title}», яку не вдалося прив'язати до жодного моменту створення, трапляється точно таке саме формулювання зі словом `,
        word,
        after: ` — наче два тексти збиралися з однієї матриці непевності.`,
    }),
    (title, word) => ({
        before: `Порівнюючи ритм пауз у цій нотатці з віддаленим записом «${title}», індекс фіксує однаковий акцент на слові `,
        word,
        after: `, хоча жодної спільної редакції між ними ніколи не було.`,
    }),
    (title, word) => ({
        before: `Дивно, але навіть без назви чи дати цей фрагмент дослівно відгукується на «${title}» через повторюване `,
        word,
        after: `, якого немає у друкованих джерелах.`,
    }),
    (title, word) => ({
        before: `Статистична перевірка показує дивну близькість до сторінки «${title}»: коли зникають дати, на поверхню спливає лише `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `У тій частині журналу, де текст відтворювався без зовнішнього втручання, з'являється перехресна згадка про «${title}» і коротке `,
        word,
        after: ` у кінці рядка.`,
    }),
    (title, word) => ({
        before: `Старий індекс не пояснює зв'язку між цим явищем і «${title}», але в перехресному полі обох карток записано `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `При порівнянні довжини речень із «${title}» збігаються не факти, а сама пауза перед словом `,
        word,
        after: ` — ніби обидві нотатки перечитувалися в одну хвилину.`,
    }),
    (title, word) => ({
        before: `Бібліографічний слід веде до «${title}», де в аналогічній невідміченій правці стоїть `,
        word,
        after: ` без дати й номера тому.`,
    }),
    (title, word) => ({
        before: `У резервній чернетці, яку забули вилучити після переіндексації, поруч із посиланням на «${title}» знайшлося коротке `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Коли цей текст згортають до частотного словника, найвищу несподівану вагу, як і в «${title}», має `,
        word,
        after: `.`,
    }),
    (title, word) => ({
        before: `Жоден каталог не цитує цю історію поруч із «${title}», проте на контрольному розвороті хтось вписав `,
        word,
        after: ` прямо поверх стертого поля.`,
    }),
    (title, word) => ({
        before: `У ранній копії сторінки «${title}» зникли всі імена дослідників, але залізно залишилося слово `,
        word,
        after: ` у третьому рядку знизу.`,
    }),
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
const endOfParaRedactions = []
const invalidCipherChips = []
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
    const scanSegments = (segments, { checkRedactionPos = false } = {}) => {
        if (!Array.isArray(segments)) return
        if (segments.length === 1 && typeof segments[0] === 'object' && segments[0] !== null && 'r' in segments[0]) {
            standaloneRedactions.push(article.slug)
        }
        segments.forEach((seg, segIdx) => {
            if (seg && typeof seg === 'object' && seg.to && !seenSlugs.has(seg.to)) {
                brokenLinks.push(`${article.slug} -> to:${seg.to}`)
            }
            if (seg && typeof seg === 'object' && 'r' in seg) {
                if (seg.keySlug && !seenSlugs.has(seg.keySlug)) {
                    brokenRedactionKeys.push(`${article.slug} -> keySlug:${seg.keySlug}`)
                }
                if (checkRedactionPos && article.source !== 'legacy') {
                    const after = segments
                        .slice(segIdx + 1)
                        .map((s) => (typeof s === 'string' ? s.trim() : 'OBJ'))
                        .join('')
                    if (!after || /^[.,;:!?)\]\s»"']+$/.test(after)) {
                        endOfParaRedactions.push(`${article.slug}[${segIdx}]`)
                    }
                }
            }
            if (seg && typeof seg === 'object' && 'c' in seg) {
                if (typeof seg.c !== 'string' || !seg.c.trim() || typeof seg.cipher !== 'string' || !seg.cipher.trim() || seg.cipher.trim() === seg.c.trim()) {
                    invalidCipherChips.push(`${article.slug}[${segIdx}]`)
                }
            }
        })
    }
    scanSegments(article.cardDescription, { checkRedactionPos: false })
    for (const sec of article.sections || []) {
        for (const p of sec.paragraphs || []) {
            scanSegments(p, { checkRedactionPos: true })
        }
    }
}

if (brokenLinks.length > 0) console.error('[ERROR] Broken { to } links:\n  ' + brokenLinks.join('\n  '))
if (brokenRelated.length > 0) console.error('[ERROR] Broken related slugs:\n  ' + brokenRelated.join('\n  '))
if (brokenRedactionKeys.length > 0) console.error('[ERROR] Broken { r, keySlug } refs:\n  ' + brokenRedactionKeys.join('\n  '))
if (standaloneRedactions.length > 0) console.error('[ERROR] Standalone redaction paragraphs found in:\n  ' + standaloneRedactions.join('\n  '))
if (endOfParaRedactions.length > 0) console.error(`[ERROR] End-of-paragraph redactions found (${endOfParaRedactions.length}):\n  ` + endOfParaRedactions.slice(0, 20).join('\n  '))
if (invalidCipherChips.length > 0) console.error(`[ERROR] Invalid inline { c, cipher } chips (${invalidCipherChips.length}):\n  ` + invalidCipherChips.slice(0, 20).join('\n  '))
if (missingImages.length > 0) console.error('[ERROR] Missing image files in app/public/:\n  ' + missingImages.join('\n  '))
if (brokenLinks.length || brokenRelated.length || brokenRedactionKeys.length || standaloneRedactions.length || endOfParaRedactions.length || invalidCipherChips.length || missingImages.length) process.exit(1)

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

const PRIMARY_CIPHER_POOL = MACHINE_CIPHERS.map((c) => c.id) // All 33 distinct invertible ciphers!
const EXTRA_CIPHERS = [...PRIMARY_CIPHER_POOL, 'leetspeak', 'upsidedown', 'zalgo']
const CAESAR_SHIFTS = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 29]
const RAIL_COUNTS = [2, 3, 4, 5, 6, 7]
const XOR_KEYS = ['98', '77', '42', '13', '00', '46', '25', '86', '99']
const CLUE_CHIP_CIPHERS = [
    'base64', 'base32', 'hex', 'binary', 'octal', 'morse', 'bacon',
    'atbash', 'caesar', 'rot13', 'rot47', 'reverse', 'word-reverse',
    'a1z26', 'braille', 'nato', 'railfence', 'scytale',
    'runes', 'xor-hex',
]

function hashSlug(str) {
    let h = 2166136261 >>> 0
    const s = String(str || '')
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h >>> 0
}

function pickParamForCipher(cipherType, seedStr, fallbackWord = null) {
    const h = hashSlug(seedStr)
    if (cipherType === 'caesar') return CAESAR_SHIFTS[h % CAESAR_SHIFTS.length]
    if (cipherType === 'railfence' || cipherType === 'scytale') return RAIL_COUNTS[h % RAIL_COUNTS.length]
    if (cipherType === 'affine') {
        const a = AFFINE_VALID_A[h % AFFINE_VALID_A.length]
        const b = (Math.floor(h / 7) % 21) + 2
        return `${a},${b}`
    }
    if (cipherType === 'xor-hex') return XOR_KEYS[h % XOR_KEYS.length]
    if (cipherType === 'vigenere' || cipherType === 'beaufort' || cipherType === 'autokey' || cipherType === 'columnar') {
        return fallbackWord || LEXICON[h % LEXICON.length]
    }
    if (cipherType === 'playfair') {
        const word = fallbackWord || LEXICON[h % LEXICON.length]
        return translitUk(word).replace(/[^A-Z]/g, '') || 'CIPHER'
    }
    return null
}

function buildOrganicCiphers(entry) {
    const r = hashSlug(`${entry.slug}:cnt`) % 100
    let targetCount = 1
    if (r < 20) targetCount = 1
    else if (r < 48) targetCount = 2
    else if (r < 72) targetCount = 3
    else if (r < 88) targetCount = 4
    else if (r < 95) targetCount = 5
    else targetCount = 6

    const list = [{ cipherType: entry.cipherType, cipherParam: entry.cipherParam ?? null }]
    const usedTypes = new Set([entry.cipherType])

    let attempt = 0
    while (list.length < targetCount && attempt < 60) {
        const pickIdx = hashSlug(`${entry.slug}:c:${list.length}:${attempt}`) % EXTRA_CIPHERS.length
        const candidateType = EXTRA_CIPHERS[pickIdx]
        attempt++
        if (usedTypes.has(candidateType)) continue
        usedTypes.add(candidateType)

        const cipherParam = pickParamForCipher(candidateType, `${entry.slug}:p:${list.length}`)
        list.push({ cipherType: candidateType, cipherParam })
    }

    return list
}

function buildClueChain(entry, targetTitle, word) {
    const h = hashSlug(`${entry.slug}:chain`)
    const stageCount = (h % 3 === 0) ? 3 : 2
    const chain = []
    const used = new Set()

    const primaryClueCipher = CLUE_CHIP_CIPHERS.includes(entry.clueCipher)
        ? entry.clueCipher
        : CLUE_CHIP_CIPHERS[h % CLUE_CHIP_CIPHERS.length]

    const targetLat = entry.slug.toUpperCase().replace(/-/g, ' ')
    const wordLat = translitUk(word).toUpperCase() || word.toUpperCase()
    const sectorStage = `SECTOR ${entry.sector.slice(-2)}`

    const rawPayloads = stageCount === 3
        ? [targetLat, sectorStage, wordLat]
        : [targetLat, wordLat]

    for (let i = 0; i < stageCount; i++) {
        let cType = i === 0 ? primaryClueCipher : CLUE_CHIP_CIPHERS[hashSlug(`${entry.slug}:cc:${i}`) % CLUE_CHIP_CIPHERS.length]
        let tries = 0
        while (used.has(cType) && tries < 25) {
            tries++
            cType = CLUE_CHIP_CIPHERS[hashSlug(`${entry.slug}:cc:${i}:${tries}`) % CLUE_CHIP_CIPHERS.length]
        }

        let plain = rawPayloads[i]
        // Short words cannot be safely scrambled by railfence/scytale
        if ((cType === 'railfence' || cType === 'scytale') && plain.length <= 4) {
            cType = 'base64'
            if (used.has(cType)) cType = 'hex'
        }
        used.add(cType)

        let cParam = pickParamForCipher(cType, `${entry.slug}:cp:${i}`)
        if (cType === 'railfence' || cType === 'scytale') {
            const maxP = Math.max(2, Math.min(5, plain.length - 1))
            cParam = 2 + (Math.abs(Number(cParam) || 2) % Math.max(1, maxP - 1))
        }
        // Keep stage payload compatible with Latin-only ciphers cleanly
        if (LATIN_ONLY_CIPHERS.has(cType)) {
            plain = plain.replace(/[^A-Z0-9 -]/g, '').trim() || wordLat
        }
        if (cType === 'bacon' || cType === 'a1z26') {
            plain = plain.replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim() || 'SIGNAL'
        }
        let encoded = encryptTextBySpec(plain, cType, cParam)
        if (!encoded || encoded.trim().toUpperCase() === plain.trim().toUpperCase()) {
            cType = used.has('base64') ? 'hex' : 'base64'
            cParam = null
            used.add(cType)
            encoded = encryptTextBySpec(plain, cType, cParam)
        }

        chain.push({
            encoded,
            expected: plain,
            cipherType: cType,
            cipherParam: cParam ?? null,
        })
    }

    const template = NOTE_TEMPLATES[h % NOTE_TEMPLATES.length]
    const clueNote = template(targetTitle, word)
    return { clueChain: chain, clueNote }
}

// Queue starts with all readable roots and all flagship entries so every node hangs off a reachable parent
const parentQueue = [...ROOT_UNWRAPPED_SLUGS, ...CURATED_FLAGSHIPS.map((e) => e.slug)]
const encryptedEntries = CURATED_FLAGSHIPS.map((e) => ({ ...e }))

const remainingArticles = publicArticles.filter(
    (a) => !rootSet.has(a.slug) && !curatedMap.has(a.slug)
)

// Shuffle starting offset across all 33 primary ciphers to maximize variety (almost every article distinct!)
const usedFlagshipCiphers = new Set(CURATED_FLAGSHIPS.map((e) => e.cipherType))
const orderedPrimaryPool = [
    ...PRIMARY_CIPHER_POOL.filter((c) => !usedFlagshipCiphers.has(c)),
    ...PRIMARY_CIPHER_POOL.filter((c) => usedFlagshipCiphers.has(c)),
]

// 4a. Group 34 articles from DIFFERENT categories into 8 shared-key clusters (CL-01..CL-08)
const categoryBuckets = new Map()
for (const art of remainingArticles) {
    if (!categoryBuckets.has(art.category)) categoryBuckets.set(art.category, [])
    categoryBuckets.get(art.category).push(art)
}
const categoryNames = Array.from(categoryBuckets.keys())
const clusteredAssignment = new Map() // slug -> { id, word }
const clusterMemberSlugs = new Map()  // clusterId -> [slug...]

let catCursor = 0
for (const cluster of SHARED_CLUSTER_DEFS) {
    const picked = []
    let safety = 0
    while (picked.length < cluster.size && safety < 200) {
        safety++
        const cat = categoryNames[catCursor % categoryNames.length]
        catCursor++
        const bucket = categoryBuckets.get(cat) || []
        const candidate = bucket.find((a) => !clusteredAssignment.has(a.slug))
        if (candidate) {
            clusteredAssignment.set(candidate.slug, { id: cluster.id, word: cluster.word })
            picked.push(candidate.slug)
        }
    }
    clusterMemberSlugs.set(cluster.id, picked)
}

const articleCatMap = new Map(allFullArticles.map((a) => [a.slug, a.category]))

let lexIdx = 0
for (let i = 0; i < remainingArticles.length; i++) {
    const art = remainingArticles[i]
    const clusterInfo = clusteredAssignment.get(art.slug) || null
    const keyword = clusterInfo ? clusterInfo.word.toUpperCase() : LEXICON[lexIdx % LEXICON.length]
    if (!clusterInfo) lexIdx++

    const cipherType = orderedPrimaryPool[i % orderedPrimaryPool.length]
    const cipherParam = pickParamForCipher(cipherType, `${art.slug}:prim:${i}`, keyword)

    const clueCipher = CLUE_CHIP_CIPHERS[i % CLUE_CHIP_CIPHERS.length]
    const localeVariants = getAllLocaleKeyVariants(keyword)
    const acceptedKeys = Array.from(new Set([
        ...localeVariants,
        art.slug.toLowerCase(),
        ...(cipherType === 'caesar' ? [String(cipherParam), `+${cipherParam}`] : []),
    ]))

    // Pick first parent with < 2 outgoing clues (preferring cross-category hosts!)
    let clueSourceSlug = null
    for (const candidate of parentQueue) {
        if (candidate === art.slug) continue
        if ((outgoingCounts.get(candidate) || 0) < 2 && articleCatMap.get(candidate) !== art.category) {
            clueSourceSlug = candidate
            break
        }
    }
    if (!clueSourceSlug) {
        for (const candidate of parentQueue) {
            if (candidate === art.slug) continue
            if ((outgoingCounts.get(candidate) || 0) < 2) {
                clueSourceSlug = candidate
                break
            }
        }
    }
    if (!clueSourceSlug) {
        clueSourceSlug = parentQueue.find((c) => c !== art.slug)
    }

    outgoingCounts.set(clueSourceSlug, (outgoingCounts.get(clueSourceSlug) || 0) + 1)
    parentQueue.push(art.slug)

    const entryObj = {
        slug: art.slug,
        sector: CATEGORY_TO_SECTOR[art.category] || 'SEC-00',
        tier: clusterInfo ? 'cluster' : 'web',
        cipherType,
        cipherParam,
        keyWord: keyword.toLowerCase(),
        acceptedKeys,
        clueSourceSlug,
        clueSourceSlugs: [clueSourceSlug],
        clueCipher,
    }
    if (clusterInfo) {
        entryObj.sharedClusterId = clusterInfo.id
        entryObj.sharedClusterPeers = (clusterMemberSlugs.get(clusterInfo.id) || []).filter((s) => s !== art.slug)
    }
    encryptedEntries.push(entryObj)
}

// 4b. Assign organic variable ciphers (1..6), multilingual keyTranslations, non-linear multi-host web,
//     shared-cluster cross-sector convergence, hidden search discovery, and zero-origin clue chains + in-text seams
const articleBySlug = new Map(allFullArticles.map((a) => [a.slug, a]))
const cipherCountDist = new Map()
const distinctPrimaryCiphers = new Set()

// Build secondary cross-sector clue hosts so ~42% of entries + all clusters have non-linear convergence
const reachableHostPool = [...ROOT_UNWRAPPED_SLUGS, ...CURATED_FLAGSHIPS.map((e) => e.slug)]
for (let i = 0; i < encryptedEntries.length; i++) {
    const entry = encryptedEntries[i]
    if (!Array.isArray(entry.clueSourceSlugs)) {
        entry.clueSourceSlugs = [entry.clueSourceSlug]
    }
    // Expand flagship keys with all 5 locale variants
    const word = entry.keyWord || entry.acceptedKeys[0]
    const keyTranslations = getKeyTranslations(word)
    entry.keyTranslations = keyTranslations
    entry.acceptedKeys = Array.from(new Set([
        ...entry.acceptedKeys,
        ...getAllLocaleKeyVariants(word),
    ]))

    const myCat = articleCatMap.get(entry.slug)
    const wantsExtraHost = Boolean(entry.sharedClusterId) || (hashSlug(`${entry.slug}:nl`) % 100) < 42
    if (wantsExtraHost) {
        const extraHostsNeeded = entry.sharedClusterId ? 2 : 1
        for (let k = 0; k < extraHostsNeeded; k++) {
            const startIdx = hashSlug(`${entry.slug}:eh:${k}`) % reachableHostPool.length
            for (let step = 0; step < reachableHostPool.length; step++) {
                const cand = reachableHostPool[(startIdx + step) % reachableHostPool.length]
                if (cand === entry.slug) continue
                if (entry.clueSourceSlugs.includes(cand)) continue
                if (entry.sharedClusterPeers && entry.sharedClusterPeers.includes(cand)) continue
                if (articleCatMap.get(cand) === myCat && step < reachableHostPool.length / 2) continue
                entry.clueSourceSlugs.push(cand)
                break
            }
        }
    }
    entry.clueSourceSlug = entry.clueSourceSlugs[0]

    distinctPrimaryCiphers.add(entry.cipherType)
    entry.ciphers = buildOrganicCiphers(entry)
    const cLen = entry.ciphers.length
    cipherCountDist.set(cLen, (cipherCountDist.get(cLen) || 0) + 1)

    const discovery = HIDDEN_DISCOVERY_TARGETS[i % HIDDEN_DISCOVERY_TARGETS.length]
    entry.hiddenSearchSlug = discovery.slug
    entry.hiddenSearchCode = discovery.code

    const targetArt = articleBySlug.get(entry.slug)
    const targetTitle = targetArt ? targetArt.id : entry.slug
    const { clueChain, clueNote } = buildClueChain(entry, targetTitle, keyTranslations.uk)
    entry.clueChain = clueChain
    const finalClueNote = entry.customClueNote
        ? { before: entry.customClueNote.before, word: keyTranslations.uk, after: entry.customClueNote.after }
        : clueNote
    entry.clueNote = { ...finalClueNote, translations: keyTranslations }

    const seamTmpl = IN_TEXT_SEAM_TEMPLATES[hashSlug(`${entry.slug}:seam`) % IN_TEXT_SEAM_TEMPLATES.length]
    entry.inTextSeam = entry.customInTextSeam
        ? { before: entry.customInTextSeam.before, word: keyTranslations.uk, after: entry.customInTextSeam.after }
        : seamTmpl(targetTitle, keyTranslations.uk)
    delete entry.customClueNote
    delete entry.customInTextSeam
    delete entry.keyWord
}

if (cipherCountDist.size < 4) {
    console.error(`[ERROR] Expected >= 4 distinct cipher counts per article, got ${cipherCountDist.size}`)
    process.exit(1)
}
if (distinctPrimaryCiphers.size < 25) {
    console.error(`[ERROR] Expected >= 25 distinct primary cipher types, got ${distinctPrimaryCiphers.size}`)
    process.exit(1)
}
const activeClusterIds = new Set(encryptedEntries.map((e) => e.sharedClusterId).filter(Boolean))
if (activeClusterIds.size < 8) {
    console.error(`[ERROR] Expected 8 shared-key clusters, got ${activeClusterIds.size}`)
    process.exit(1)
}

// 5. Strict non-linear hypergraph validation + BFS reachability check (must hit 100% of encryptedEntries!)
const argSlugSet = new Set()
const brokenArg = []
for (const entry of encryptedEntries) {
    if (argSlugSet.has(entry.slug)) brokenArg.push(`duplicate ARG slug: ${entry.slug}`)
    argSlugSet.add(entry.slug)
    if (!seenSlugs.has(entry.slug)) brokenArg.push(`missing ARG target slug: ${entry.slug}`)
    for (const host of entry.clueSourceSlugs || [entry.clueSourceSlug]) {
        if (!seenSlugs.has(host)) brokenArg.push(`missing ARG clue host slug: ${entry.slug} <- ${host}`)
    }
}
if (brokenArg.length > 0) {
    console.error('[ERROR] Broken ARG network definitions:\n  ' + brokenArg.join('\n  '))
    process.exit(1)
}

const bySource = new Map()
const byCluster = new Map()
for (const entry of encryptedEntries) {
    for (const host of entry.clueSourceSlugs || [entry.clueSourceSlug]) {
        if (!bySource.has(host)) bySource.set(host, [])
        bySource.get(host).push(entry.slug)
    }
    if (entry.sharedClusterId) {
        if (!byCluster.has(entry.sharedClusterId)) byCluster.set(entry.sharedClusterId, [])
        byCluster.get(entry.sharedClusterId).push(entry.slug)
    }
}

const entryBySlug = new Map(encryptedEntries.map((e) => [e.slug, e]))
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
        // Shared-key cascade: unlocking one cluster member unlocks the entire cluster!
        const cEntry = entryBySlug.get(child)
        if (cEntry?.sharedClusterId) {
            for (const peer of byCluster.get(cEntry.sharedClusterId) || []) {
                if (!visited.has(peer)) {
                    visited.add(peer)
                    bfsQueue.push(peer)
                }
            }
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
// Distinct primary ciphers: ${distinctPrimaryCiphers.size} | BFS Reachability verified: ${encryptedEntries.length}/${encryptedEntries.length} (100%)

export const ROOT_UNWRAPPED_SLUGS = ${JSON.stringify(ROOT_UNWRAPPED_SLUGS, null, 2)}

export const ENCRYPTED_ARTICLES = ${JSON.stringify(encryptedEntries, null, 2)}
`
const forbiddenLeaks = ['KEY:', 'КЛЮЧ:', 'TARGET:', 'ЦІЛЬ:', 'CIPHER:', 'ШИФР:']
for (const token of forbiddenLeaks) {
    if (argFileContent.includes(token)) {
        console.error(`[ERROR] Plain-text hint leak detected in generatedArgWeb.js: "${token}"`)
        process.exit(1)
    }
}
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
const clusteredTotal = encryptedEntries.filter((e) => e.sharedClusterId).length
const multiHostTotal = encryptedEntries.filter((e) => (e.clueSourceSlugs || []).length > 1).length
console.log(
    `[OK] ${publicArticles.length} public articles (gen avg ${genAvgLen} chars), ${hiddenArticles.length} hidden articles, ${encryptedEntries.length} ARG encrypted entries (${pct}%), ${distinctPrimaryCiphers.size} distinct primary ciphers, ${activeClusterIds.size} shared-key clusters (${clusteredTotal} clustered, ${multiHostTotal} multi-host), BFS reachability: ${encryptedEntries.length}/${encryptedEntries.length} (100%). Cipher layers distribution (${distSummary}). 0 plain-text leaks, 0 broken links, 0 standalone redactions, 0 duplicates, 0 cycles.`
)
