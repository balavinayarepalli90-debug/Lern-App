/**
 * Host entry for Express on Grok Build / Vercel.
 * Host detection requires this file to import express.
 * The app itself is built into dist/server.mjs by `npm run build`.
 */
import express from 'express';
import app from './dist/server.mjs';

void express;

export default app;
