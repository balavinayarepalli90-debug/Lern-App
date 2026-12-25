import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (
              id.includes('node_modules/firebase/auth') ||
              id.includes('node_modules/@firebase/auth')
            ) {
              return 'vendor-firebase-auth';
            }
            if (
              id.includes('node_modules/firebase/firestore') ||
              id.includes('node_modules/@firebase/firestore') ||
              id.includes('node_modules/@firebase/webchannel-wrapper')
            ) {
              return 'vendor-firebase-firestore';
            }
            if (
              id.includes('node_modules/firebase/app') ||
              id.includes('node_modules/@firebase/app') ||
              id.includes('node_modules/@firebase/util') ||
              id.includes('node_modules/@firebase/component') ||
              id.includes('node_modules/@firebase/logger')
            ) {
              return 'vendor-firebase-core';
            }
            if (id.includes('node_modules/@google/genai')) {
              return 'vendor-genai';
            }
            if (id.includes('/src/data/teacherDnaProfiles')) {
              return 'data-teacher-dna';
            }
            if (id.includes('/src/data/seedData')) {
              return 'data-seed';
            }
            if (id.includes('/src/components/ProbeLekView')) {
              return 'tool-probe-lek';
            }
            if (id.includes('/src/components/ActiveLearningView')) {
              return 'tool-active-learning';
            }
            if (id.includes('/src/components/LekPredictorView')) {
              return 'tool-predictor';
            }
            if (id.includes('/src/components/DailyFlowView')) {
              return 'tool-daily-flow';
            }
            if (id.includes('/src/components/TeacherDnaView')) {
              return 'tool-teacher-dna';
            }
            if (id.includes('/src/components/TimetableTab')) {
              return 'tool-timetable';
            }
            if (id.includes('/src/components/WhiteboardView')) {
              return 'tool-whiteboard';
            }
            if (id.includes('/src/components/FocusedQuizRunner')) {
              return 'tool-quiz-runner';
            }
            if (id.includes('/src/components/LegalPagesView')) {
              return 'tool-legal';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      headers: {
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' blob:; frame-src 'self' blob: data: https://*.firebaseapp.com https://accounts.google.com; connect-src 'self' ws: wss: https://zeno-helium-api.vercel.app https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
        'X-Frame-Options': 'DENY',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      },
    },
    preview: {
      headers: {
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://*.googleusercontent.com; media-src 'self' blob:; frame-src 'self' blob: data: https://*.firebaseapp.com https://accounts.google.com; connect-src 'self' https://zeno-helium-api.vercel.app https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
        'X-Frame-Options': 'DENY',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=()',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
      },
    },
  };
});
