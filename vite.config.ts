import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, writeFileSync } from 'node:fs'

/* كل بناء بياخد cache جديد للـservice worker، فالنسخة القديمة بتتمسح
   بدل ما تفضل تخدم HTML بيشاور على ملفات اتشالت */
function stampServiceWorker() {
  return {
    name: 'stamp-service-worker',
    closeBundle() {
      const file = 'dist/sw.js'
      const id = Date.now().toString(36)
      try {
        const code = readFileSync(file, 'utf8')
        writeFileSync(file, code.replace(/__BUILD_ID__/g, id))
      } catch (error) {
        this.warn('sw.js not found to stamp')
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), stampServiceWorker()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        /* كان فك ترميز صور HEIC (libheif wasm) بيتحط جوّه الملف الأساسي،
           فكان بيحمّل ١.٩ ميجا على كل طالب حتى لو مش هيرفع صورة. هنا بنفصله
           في ملف بيتحمّل بس وقت الحاجة. */
        manualChunks(id: string) {
          if (id.includes('heic-decode') || id.includes('libheif')) return 'heic'
          if (id.includes('node_modules/react-router')) return 'router'
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react'
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
})
