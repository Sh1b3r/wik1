// 1998 plain-text / HTML mirror policy: inline article photographs are never rendered.
// assetUrl() stays intact for the standalone /game and /logo-preview 3D routes.

export function isArchivalImageAllowed() {
    return false
}

export function assetUrl(path) {
    if (!path) return ''
    const base = import.meta.env.BASE_URL || '/'
    const cleanBase = base.endsWith('/') ? base : `${base}/`
    const cleanPath = path.startsWith('/') ? path.slice(1) : path
    return cleanBase + cleanPath
}
