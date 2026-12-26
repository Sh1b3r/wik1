// Сучасні мемні / watermarked-зображення, що вибиваються з архівного стилю 1998 року.
// Файли залишаються на диску, articles.js не редагується.
const SUPPRESSED_IMAGES = new Set([
    'images/Губка.jpg',
    'images/Синдром.jpg',
])

export function isArchivalImageAllowed(path) {
    if (!path) return false
    const clean = path.startsWith('/') ? path.slice(1) : path
    return !SUPPRESSED_IMAGES.has(clean)
}

export function assetUrl(path) {
    if (!path) return ''
    const base = import.meta.env.BASE_URL || '/'
    const cleanBase = base.endsWith('/') ? base : `${base}/`
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return cleanBase + cleanPath
}
