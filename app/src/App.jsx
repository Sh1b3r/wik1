import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Preloader from './components/Preloader.jsx'
import ScrollToTop from './components/ScrollToTop.jsx'
import Layout from './components/Layout.jsx'
import HomePage from './pages/HomePage.jsx'
import ArticlePage from './pages/ArticlePage.jsx'
import ArchivePage from './pages/ArchivePage.jsx'

const SpeederGamePage = lazy(() => import('./pages/SpeederGamePage.jsx'))
const LogoPreviewPage = lazy(() => import('./pages/LogoPreviewPage.jsx'))
const TerminalPage = lazy(() => import('./pages/TerminalPage.jsx'))
const FrequencyFinalePage = lazy(() => import('./pages/FrequencyFinalePage.jsx'))

export default function App() {
    return (
        <>
            <ScrollToTop />
            <Preloader />
            <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center', fontFamily: '"Courier New", monospace' }}>Завантаження сторінки…</div>}>
                <Routes>
                    <Route path="/game" element={<SpeederGamePage />} />
                    <Route path="/logo-preview" element={<LogoPreviewPage />} />
                    <Route element={<Layout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/archive" element={<ArchivePage />} />
                        <Route path="/terminal" element={<TerminalPage />} />
                        <Route path="/sec-00" element={<TerminalPage defaultTab="sec00" />} />
                        <Route path="/frequency" element={<FrequencyFinalePage />} />
                        <Route path="/article/:slug" element={<ArticlePage />} />
                        <Route path="*" element={<ArticlePage />} />
                    </Route>
                </Routes>
            </Suspense>
        </>
    )
}
