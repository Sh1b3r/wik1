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
import { ENCRYPTED_ARTICLES } from '../src/data/argNetwork.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const appRoot = path.resolve(__dirname, '..')
const publicDir = path.join(appRoot, 'public')
const outFile = path.join(appRoot, 'src', 'data', 'articleIndex.js')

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
const missingImages = []

for (const article of allFullArticles) {
    // Check images
    for (const img of collectImagePaths(article)) {
        const imgPath = path.join(publicDir, img)
        if (!fs.existsSync(imgPath)) {
            missingImages.push(`${article.slug} -> ${img}`)
        }
    }
    // Check related slugs
    for (const rel of article.related) {
        if (!seenSlugs.has(rel)) {
            brokenRelated.push(`${article.slug} -> related:${rel}`)
        }
    }
    // Check { l, to } links in cardDescription and section paragraphs
    const scanSegments = (segments) => {
        if (!Array.isArray(segments)) return
        for (const seg of segments) {
            if (seg && typeof seg === 'object' && seg.to && !seenSlugs.has(seg.to)) {
                brokenLinks.push(`${article.slug} -> to:${seg.to}`)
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

if (brokenLinks.length > 0) {
    console.error('[ERROR] Broken { to } links:\n  ' + brokenLinks.join('\n  '))
}
if (brokenRelated.length > 0) {
    console.error('[ERROR] Broken related slugs:\n  ' + brokenRelated.join('\n  '))
}
if (missingImages.length > 0) {
    console.error('[ERROR] Missing image files in app/public/:\n  ' + missingImages.join('\n  '))
}
if (brokenLinks.length || brokenRelated.length || missingImages.length) {
    process.exit(1)
}

// 3b. Validate ARG encrypted articles and clue sources
const brokenArg = []
const argSlugSet = new Set()
for (const entry of ENCRYPTED_ARTICLES) {
    if (argSlugSet.has(entry.slug)) brokenArg.push(`duplicate ARG slug: ${entry.slug}`)
    argSlugSet.add(entry.slug)
    if (!seenSlugs.has(entry.slug)) brokenArg.push(`missing ARG target slug: ${entry.slug}`)
    if (!seenSlugs.has(entry.clueSourceSlug)) brokenArg.push(`missing ARG clueSourceSlug: ${entry.clueSourceSlug} (for ${entry.slug})`)
}
if (brokenArg.length > 0) {
    console.error('[ERROR] Broken ARG network definitions:\n  ' + brokenArg.join('\n  '))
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

const fileContent = `// AUTO-GENERATED by scripts/generate-index.mjs — do not edit manually.
// Public articles: ${publicArticles.length} | Hidden archive entries: ${hiddenArticles.length}

export const CATEGORIES = ${JSON.stringify(categoriesOut, null, 2)}

export const HIDDEN_CATEGORY = ${JSON.stringify(hiddenCategoryOut, null, 2)}

export const ARTICLE_INDEX = ${JSON.stringify(publicArticles.map(toIndexEntry), null, 2)}

export const HIDDEN_INDEX = ${JSON.stringify(hiddenArticles.map(toIndexEntry), null, 2)}
`

fs.writeFileSync(outFile, fileContent, 'utf8')
console.log(
    `[OK] Generated articleIndex.js: ${publicArticles.length} public articles, ${hiddenArticles.length} hidden articles across ${categoriesOut.length} categories, ${ENCRYPTED_ARTICLES.length} ARG encrypted entries. 0 broken links, 0 duplicates, 0 missing images.`
)
