import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base підтримує Vercel (/), локальну розробку (/) та GitHub Pages (/wik1/)
export default defineConfig({
    base: process.env.BASE_URL ?? (process.env.GITHUB_PAGES ? '/wik1/' : '/'),
    plugins: [react()],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules')) {
                        if (
                            id.includes('three') ||
                            id.includes('@react-three') ||
                            id.includes('three-stdlib') ||
                            id.includes('troika') ||
                            id.includes('camera-controls')
                        ) {
                            return 'three-vendor'
                        }
                        if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
                            return 'react-vendor'
                        }
                    }
                    if (id.includes('src/data/articleIndex.js') || id.includes('src/data/generatedArgWeb.js')) {
                        return 'arg-data'
                    }
                    return undefined
                },
            },
        },
    },
})
