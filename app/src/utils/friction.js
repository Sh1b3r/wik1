// Тонке «неслухняне» UI-тертя: випадкові кнопки в межах однієї сесії
// інколи ігнорують певну кількість кліків. Перезавантаження сторінки
// повністю перегенеровує профіль опору.

const sessionRegistry = new Map()
const groupStubbornCounts = new Map()

function randIntInclusive(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

export function registerButton(
    buttonId,
    { group = null, maxClicks = null, groupLimit = 2 } = {}
) {
    if (sessionRegistry.has(buttonId)) {
        return sessionRegistry.get(buttonId)
    }

    let required = 0
    const groupBlocked = group && (groupStubbornCounts.get(group) || 0) >= groupLimit

    if (!groupBlocked) {
        const roll = Math.random()
        if (roll < 0.68) {
            required = 0
        } else if (roll < 0.86) {
            required = randIntInclusive(1, 3)
        } else if (roll < 0.95) {
            required = randIntInclusive(4, 9)
        } else {
            required = randIntInclusive(12, 25)
        }

        if (typeof maxClicks === 'number') {
            required = Math.min(required, maxClicks)
        }
    }

    if (required > 0 && group) {
        groupStubbornCounts.set(group, (groupStubbornCounts.get(group) || 0) + 1)
    }

    const record = {
        required,
        clicks: 0,
        unlocked: required === 0,
    }
    sessionRegistry.set(buttonId, record)
    return record
}

export function shouldResistClick(buttonId, options = {}) {
    if (!buttonId) return false
    const record = registerButton(buttonId, options)

    if (record.unlocked) {
        if (options.allowRelapse && Math.random() < 0.1) {
            record.unlocked = false
            record.clicks = 0
            record.required = 1
        } else {
            return false
        }
    }

    record.clicks += 1
    if (record.clicks <= record.required) {
        return true
    }

    record.unlocked = true
    return false
}

export function withFriction(buttonId, handler, options = {}) {
    return (e, ...args) => {
        if (e && typeof e.preventDefault === 'function' && options.alwaysPreventDefault) {
            e.preventDefault()
        }
        if (shouldResistClick(buttonId, options)) {
            if (e && typeof e.preventDefault === 'function') {
                e.preventDefault()
            }
            return
        }
        return handler?.(e, ...args)
    }
}
