import { CATEGORIES, HIDDEN_CATEGORY, ARTICLE_INDEX, HIDDEN_INDEX } from './articleIndex.js'
import { SECRET_SEARCH_KEYWORDS, shouldTriggerAnomaly } from '../utils/anomaly.js'
import { pick } from '../utils/random.js'

export { CATEGORIES, HIDDEN_CATEGORY, ARTICLE_INDEX, HIDDEN_INDEX }

const indexBySlug = new Map()
for (const entry of ARTICLE_INDEX) indexBySlug.set(entry.slug, entry)
for (const entry of HIDDEN_INDEX) indexBySlug.set(entry.slug, entry)

const categoryLoaders = {
    legacy: () => import('./articles.js').then((m) => m.articles),
    cosmos: () => import('./categories/cosmos.js').then((m) => m.categoryArticles),
    'ocean-earth': () => import('./categories/oceanEarth.js').then((m) => m.categoryArticles),
    'ciphers-books': () => import('./categories/ciphersBooks.js').then((m) => m.categoryArticles),
    disappearances: () => import('./categories/disappearances.js').then((m) => m.categoryArticles),
    'radio-internet': () => import('./categories/radioInternet.js').then((m) => m.categoryArticles),
    'artifacts-history': () => import('./categories/artifactsHistory.js').then((m) => m.categoryArticles),
    'biology-mind': () => import('./categories/biologyMind.js').then((m) => m.categoryArticles),
    'hidden-archive': () => import('./categories/hiddenArchive.js').then((m) => m.categoryArticles),
}

const loadedSources = new Map()
const articleCache = new Map()

export function getIndexEntry(slug) {
    return indexBySlug.get(slug) || null
}

export function getCategoryMeta(categoryId) {
    if (categoryId === HIDDEN_CATEGORY.id) return HIDDEN_CATEGORY
    return CATEGORIES.find((c) => c.id === categoryId) || null
}

export async function loadArticleBySlug(slug) {
    const entry = indexBySlug.get(slug)
    if (!entry) return null

    if (articleCache.has(slug)) {
        return articleCache.get(slug)
    }

    const source = entry.source
    if (!loadedSources.has(source)) {
        const loader = categoryLoaders[source]
        if (!loader) return null
        const promise = loader().then((list) => {
            for (const item of list) {
                const meta = indexBySlug.get(item.slug)
                articleCache.set(item.slug, {
                    ...item,
                    category: meta?.category || item.category || source,
                    hidden: Boolean(meta?.hidden),
                    related: item.related || meta?.related || [],
                })
            }
            return list
        })
        loadedSources.set(source, promise)
    }

    await loadedSources.get(source)
    return articleCache.get(slug) || null
}

export function findSecretSearchMatch(query, { exactOnly = false } = {}) {
    const normalized = String(query || '')
        .trim()
        .toLowerCase()
        .replace(/[·—–|]+/g, ' ')
        .replace(/\s+/g, ' ')
    if (!normalized) return null

    const compact = normalized.replace(/[^a-z0-9а-яіїєґ∞:/.-]/g, '')
    const entries = Object.entries(SECRET_SEARCH_KEYWORDS)
        .sort((a, b) => b[0].length - a[0].length)

    // 1. Exact matches always take priority
    for (const [keyword, targetSlug] of entries) {
        if (normalized === keyword) {
            return targetSlug
        }
        const compactKey = keyword.replace(/[^a-z0-9а-яіїєґ∞:/.-]/g, '')
        if (compactKey.length >= 4 && compact === compactKey) {
            return targetSlug
        }
    }

    if (exactOnly) return null

    // 2. Substring fallback only for unambiguous keywords (never hijack 'flannan isles', 'nan madol', or 'UVB-76 (4625 кГц)')
    for (const [keyword, targetSlug] of entries) {
        if (keyword.length < 5 || keyword === 'nan' || keyword === '4625') continue
        if (normalized.includes(keyword)) {
            return targetSlug
        }
    }
    return null
}

export function searchArticles(query, { category = 'all', limit = null } = {}) {
    const rawNorm = (query || '').trim().toLowerCase()
    const normalized = rawNorm
        .replace(/^(?:вікіпедія|vikipediya|wikipedia)[\s·—–|:-]*/i, '')
        .trim() || rawNorm
    const querySpaced = normalized.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    const queryCompact = normalized.replace(/[^a-z0-9а-яіїєґ]/g, '')
    const tokens = querySpaced.split(' ').filter((t) => t.length >= 2)

    let pool = category && category !== 'all'
        ? ARTICLE_INDEX.filter((item) => item.category === category)
        : ARTICLE_INDEX

    if (!normalized) {
        return limit ? pool.slice(0, limit) : pool
    }

    const scored = []
    for (const item of pool) {
        let score = 0
        const idL = item.id.toLowerCase()
        const titleL = item.title.toLowerCase()
        const slugL = item.slug.toLowerCase()
        const slugSpaced = slugL.replace(/-/g, ' ')
        const slugCompact = slugL.replace(/[^a-z0-9]/g, '')
        const idCompact = idL.replace(/[^a-z0-9а-яіїєґ]/g, '')
        const cardL = item.cardName.toLowerCase()

        if (
            idL === normalized ||
            titleL === normalized ||
            slugL === normalized ||
            slugSpaced === querySpaced ||
            (queryCompact.length >= 3 && (slugCompact === queryCompact || idCompact === queryCompact))
        ) {
            score += 120
        }
        if (
            idL.startsWith(normalized) ||
            titleL.startsWith(normalized) ||
            slugSpaced.startsWith(querySpaced)
        ) {
            score += 45
        }
        if (slugSpaced.includes(querySpaced) || slugL.includes(normalized)) score += 35
        if (idL.includes(normalized)) score += 30
        if (titleL.includes(normalized)) score += 25
        if (cardL.includes(normalized)) score += 15
        if (item.searchText.includes(normalized)) score += 5

        if (tokens.length >= 2) {
            const haystack = `${slugSpaced} ${idL} ${titleL} ${cardL} ${item.searchText}`
            if (tokens.every((tok) => haystack.includes(tok))) {
                score += 25
            }
        }

        if (score > 0) {
            scored.push({ item, score })
        }
    }

    scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id, 'uk'))
    const results = scored.map((entry) => entry.item)
    return limit ? results.slice(0, limit) : results
}

export function findExactArticleMatch(query) {
    const exactSecret = findSecretSearchMatch(query, { exactOnly: true })
    if (exactSecret) return exactSecret

    const rawNorm = (query || '').trim().toLowerCase()
    const normalized = rawNorm
        .replace(/^(?:вікіпедія|vikipediya|wikipedia)[\s·—–|:-]*/i, '')
        .trim() || rawNorm
    if (!normalized) return null

    const querySpaced = normalized.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    const queryCompact = normalized.replace(/[^a-z0-9а-яіїєґ]/g, '')

    for (const item of ARTICLE_INDEX) {
        const idL = item.id.toLowerCase()
        const titleL = item.title.toLowerCase()
        const slugL = item.slug.toLowerCase()
        const slugSpaced = slugL.replace(/-/g, ' ')
        const slugCompact = slugL.replace(/[^a-z0-9]/g, '')
        const idCompact = idL.replace(/[^a-z0-9а-яіїєґ]/g, '')

        if (
            idL === normalized ||
            titleL === normalized ||
            slugL === normalized ||
            slugSpaced === querySpaced ||
            (queryCompact.length >= 3 && (slugCompact === queryCompact || idCompact === queryCompact))
        ) {
            return item.slug
        }
    }

    const subSecret = findSecretSearchMatch(query, { exactOnly: false })
    if (subSecret) return subSecret

    const matches = searchArticles(query)
    if (matches.length === 1) return matches[0].slug
    return null
}

export function getRelatedArticles(article, count = 4) {
    if (!article) return []
    const result = []
    const used = new Set([article.slug])

    // 1. Explicit related slugs
    for (const relSlug of article.related || []) {
        if (used.has(relSlug)) continue
        const target = indexBySlug.get(relSlug)
        if (!target) continue
        // Avoid accidentally exposing hidden entries unless explicitly linked in article.related
        result.push({
            ...target,
            isAnomalyLink: Boolean(target.hidden),
        })
        used.add(relSlug)
        if (result.length >= count) break
    }

    // 2. Fill remaining slots from the same public category
    if (result.length < count) {
        const sameCategory = ARTICLE_INDEX.filter(
            (item) => item.category === article.category && !used.has(item.slug)
        )
        for (const candidate of sameCategory) {
            result.push({ ...candidate, isAnomalyLink: false })
            used.add(candidate.slug)
            if (result.length >= count) break
        }
    }

    // 3. Rare ~8% chance to append a faint glitching hidden archive entry
    if (!article.hidden && shouldTriggerAnomaly(0.08)) {
        const undiscoveredPool = HIDDEN_INDEX.filter((item) => !used.has(item.slug))
        if (undiscoveredPool.length > 0) {
            const secret = pick(undiscoveredPool)
            result.push({ ...secret, isAnomalyLink: true })
        }
    }

    return result
}

export function segmentsToSnippet(segments, maxLen = 170) {
    if (!Array.isArray(segments)) return ''
    const plain = segments
        .map((seg) => {
            if (typeof seg === 'string') return seg
            if (!seg || typeof seg !== 'object') return ''
            if (typeof seg.l === 'string') return seg.l
            if (typeof seg.r === 'string') return '[ВИЛУЧЕНО]'
            if (typeof seg.c === 'string') return seg.c
            return ''
        })
        .join('')
        .replace(/\s+/g, ' ')
        .trim()
    if (plain.length <= maxLen) return plain
    return plain.slice(0, maxLen).trimEnd() + '…'
}
