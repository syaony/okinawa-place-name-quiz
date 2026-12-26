import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // 相対パスにしておくと、サブパス配下でも独自ドメインでもそのまま動く
  base: './',
})
