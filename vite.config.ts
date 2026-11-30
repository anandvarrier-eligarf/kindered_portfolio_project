import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true, port: 5173 },
  // Production preview used by the desktop launcher (launcher/Kindred.ps1) and phones on the same Wi-Fi.
  preview: { host: true, port: 4173, strictPort: true },
})
