// Константи часу мутацій (сповільнено у 2.5×) та вибір меншості для переходів

export const HOME_MUTATION_MS = 8750       // було 3500 мс × 2.5
export const FOOTER_MUTATION_MS = 12500    // було 5000 мс × 2.5
export const HEADER_MUTATION_MS = 15000    // повільна мутація шапки
export const AMBIENT_FLICKER_MS = 45000    // було 18000 мс × 2.5

/**
 * Обирає випадкову СТРОГУ МЕНШІСТЬ (< 50%) ключів для анімованого переходу.
 * Більшість елементів завжди перемикається тихо без жодної анімації.
 */
export function pickMinoritySet(keys, { rate = 0.28, allowZero = true } = {}) {
    if (!Array.isArray(keys) || keys.length === 0) {
        return new Set()
    }
    if (keys.length === 1) {
        return new Set(Math.random() < rate ? keys : [])
    }

    const maxAnimated = Math.max(1, Math.floor((keys.length - 1) / 2))
    const targetFloat = keys.length * rate
    const minCount = allowZero ? 0 : 1

    // Легке випадкове відхилення навколо ~rate * length, але строго <= maxAnimated
    const jitter = (Math.random() - 0.5) * 1.6
    const rawCount = Math.round(targetFloat + jitter)
    const count = Math.max(minCount, Math.min(maxAnimated, rawCount))

    if (count === 0) return new Set()

    const shuffled = [...keys]
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const tmp = shuffled[i]
        shuffled[i] = shuffled[j]
        shuffled[j] = tmp
    }

    return new Set(shuffled.slice(0, count))
}
