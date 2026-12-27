import {defineConfig} from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({mode}) => ({
  plugins:[tailwindcss()],
  server:{ws:false,hmr:false,fs:{deny:['.env*','**/server/**','**/data/**','**/.git/**','**/*.sqlite*']}},
  build:{outDir: mode==='standalone'?'preview':'dist',rollupOptions:{output:{inlineDynamicImports:true}}}
}))
