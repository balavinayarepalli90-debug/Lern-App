#!/usr/bin/env node
/**
 * Upload extracted encyclopedia pages into Firestore database lernheft-db.
 * Requires Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dataDir = path.join(root, 'data', 'encyclopedias');
const config = JSON.parse(fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8'));
const databaseId = config.firestoreDatabaseId || 'lernheft-db';

function credential() {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (keyPath && fs.existsSync(keyPath)) {
    return cert(JSON.parse(fs.readFileSync(keyPath, 'utf8')));
  }
  return applicationDefault();
}

if (!getApps().length) {
  initializeApp({
    credential: credential(),
    projectId: config.projectId,
  });
}

const db = getFirestore(databaseId);
const index = JSON.parse(fs.readFileSync(path.join(dataDir, 'index.json'), 'utf8'));

async function commitBatch(writes) {
  const batch = db.batch();
  for (const write of writes) {
    batch.set(write.ref, write.data);
  }
  await batch.commit();
}

let written = 0;
for (const subject of index.subjects) {
  const book = JSON.parse(fs.readFileSync(path.join(dataDir, subject.file), 'utf8'));
  const bookRef = db.collection('encyclopedias').doc(book.subjectId);
  await bookRef.set({
    subjectId: book.subjectId,
    code: book.code,
    titleDe: book.titleDe,
    titleEn: book.titleEn,
    sourceFile: book.sourceFile,
    pageCount: book.pageCount,
    cardCount: book.cardCount,
    updatedAt: Timestamp.now(),
  });
  written += 1;

  let pending = [];
  for (const page of book.pages) {
    const pageId = String(page.page).padStart(3, '0');
    pending.push({
      ref: bookRef.collection('pages').doc(pageId),
      data: {
        page: page.page,
        cardIds: page.cardIds,
        text: page.text,
      },
    });
    if (pending.length === 400) {
      await commitBatch(pending);
      written += pending.length;
      pending = [];
    }
  }
  if (pending.length > 0) {
    await commitBatch(pending);
    written += pending.length;
  }
  console.log(`Uploaded ${book.subjectId}: ${book.pageCount} pages`);
}

console.log(`Wrote ${written} encyclopedia documents to ${config.projectId}/${databaseId}.`);
