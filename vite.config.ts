/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
            return 'vendor-react';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'vendor-icons';
          }
          if (id.includes('/views/ProbeLekView')) return 'tool-probe-lek';
          if (id.includes('/views/ActiveLearningView')) return 'tool-active-learning';
          if (id.includes('/views/LekPredictorView')) return 'tool-predictor';
          if (id.includes('/views/DailyFlowView')) return 'tool-daily-flow';
          if (id.includes('/views/TeacherDnaView')) return 'tool-teacher-dna';
          if (id.includes('/data/physics')) return 'data-physics';
          if (id.includes('/data/biology')) return 'data-biology';
          if (id.includes('/data/english')) return 'data-english';
          if (id.includes('/data/history')) return 'data-history';
          if (id.includes('/data/math') || id.includes('/data/german') || id.includes('/data/politics') || id.includes('/data/wat')) {
            return 'data-subjects';
          }
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
