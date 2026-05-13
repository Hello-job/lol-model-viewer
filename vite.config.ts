import react from '@vitejs/plugin-react'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import manifest from './manifest.config'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))

function manifestPlugin(): Plugin {
  return {
    name: 'write-extension-manifest',
    async writeBundle(options) {
      const outDir = options.dir ?? 'dist'
      const manifestPath = resolve(outDir, 'manifest.json')
      await mkdir(dirname(manifestPath), { recursive: true })
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
    },
  }
}

export default defineConfig({
  plugins: [react(), manifestPlugin()],
  publicDir: 'public',
  server: {
    proxy: {
      '/tripo-api': {
        target: 'https://api.tripo3d.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/tripo-api/, ''),
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        app: resolve(projectRoot, 'index.html'),
        champions: resolve(projectRoot, 'src/ui/champions/index.html'),
        popup: resolve(projectRoot, 'src/ui/popup/index.html'),
        options: resolve(projectRoot, 'src/ui/options/index.html'),
        sidepanel: resolve(projectRoot, 'src/ui/sidepanel/index.html'),
        'service-worker': resolve(projectRoot, 'src/background/service-worker.ts'),
        'content-script': resolve(projectRoot, 'src/content/content-script.ts'),
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
})
