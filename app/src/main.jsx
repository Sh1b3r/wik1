import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import './index.css'

// Suppress THREE.Clock deprecation warning — originates inside @react-three/fiber internals,
// not in our code. Remove once r3f migrates to THREE.Timer.
const _warn = console.warn.bind(console)
console.warn = (...args) => {
    if (typeof args[0] === 'string' && args[0].includes('THREE.Clock')) return
    _warn(...args)
}

const useCleanRouter = import.meta.env.BASE_URL === '/'

// Legacy #/path -> /path redirect when clean BrowserRouter is active
if (useCleanRouter && typeof window !== 'undefined' && window.location.hash.startsWith('#/')) {
    const cleanPath = window.location.hash.slice(1)
    window.history.replaceState(null, '', cleanPath || '/')
}

const Router = useCleanRouter ? BrowserRouter : HashRouter

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <Router>
            <ErrorBoundary>
                <App />
            </ErrorBoundary>
        </Router>
    </React.StrictMode>,
)
