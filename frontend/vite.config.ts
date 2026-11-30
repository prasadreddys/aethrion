import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Split the wagmi/viem/react-query vendor stack into its own
        // chunk. Without this the eager entry (index.js) bundles the
        // whole wallet stack and exceeds Vite's 500 kB chunk-size
        // warning threshold (LOW-13 returned after the wagmi 3
        // migration). With the split, index is ~404 kB and the vendor
        // chunk ~392 kB, so no chunk triggers the warning. Total JS
        // is unchanged; the split only changes how it is delivered.
        manualChunks: {
          'wagmi-vendor': ['wagmi', 'viem', '@tanstack/react-query'],
        },
      },
    },
  },
});
