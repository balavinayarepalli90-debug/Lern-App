import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppLang } from '../../lib/i18n/appDict';
import { t } from '../../lib/i18n/appDict';
import {
  foldersStorageKey,
  loadJSON,
  saveJSON,
  uploadsStorageKey,
} from '../../lib/zenoStorage';
import { VALID_DOTS, type FolderDot, type ZenoFolder } from './types';
import { StudyPal } from '../study-pal/StudyPal';
import { useStudyPal } from '../../context/StudyPalContext';
import { STUDY_PAL_META, getStudyPalLine } from '../../lib/studyPal';

export interface ZenoUpload {
  id: string;
  type: string;
  subject: string;
  title: string;
  detail?: string;
  bucket: 'notes' | 'ai';
  created?: string;
}

const UPLOAD_TYPES_VISIBLE = ['Notes', 'PDF', 'Test / Exam', 'Book Pages'] as const;
const UPLOAD_TYPES_SILENT = ['Images', 'Recording', 'Website URL', 'More'] as const;

const FILE_UPLOAD_TYPES = new Set<string>([
  'PDF',
  'Test / Exam',
  'Book Pages',
  'Images',
  'Recording',
  'More',
]);

function acceptForUploadType(type: string): string {
  switch (type) {
    case 'PDF':
    case 'Test / Exam':
    case 'Book Pages':
      return '.pdf,application/pdf,image/*';
    case 'Images':
      return 'image/*';
    case 'Recording':
      return 'audio/*,video/*';
    case 'More':
      return '*/*';
    default:
      return '';
  }
}

function needsFilePicker(type: string): boolean {
  return FILE_UPLOAD_TYPES.has(type);
}

const QUICK_FOLDERS: { name: Record<AppLang, string>; code: string; dot: FolderDot }[] = [
  { name: { en: 'Math', de: 'Mathe' }, code: 'MATH', dot: 'slate' },
  { name: { en: 'Biology', de: 'Biologie' }, code: 'BIO', dot: 'sage' },
  { name: { en: 'German', de: 'Deutsch' }, code: 'DEU', dot: 'coral' },
];

function sanitizeFolders(raw: unknown): ZenoFolder[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f) => f && typeof (f as ZenoFolder).code === 'string')
    .map((f) => {
      const row = f as ZenoFolder;
      return {
        code: row.code.trim().toUpperCase().slice(0, 6),
        name: row.name?.trim()?.slice(0, 32) || row.code,
        dot: VALID_DOTS.includes(row.dot) ? row.dot : 'coral',
      };
    });
}

function suggestCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 4);
}

function typeLabel(type: string, lang: AppLang): string {
  const map: Record<string, Record<AppLang, string>> = {
    Notes: { en: 'Notes', de: 'Notizen' },
    PDF: { en: 'PDF', de: 'PDF' },
    'Test / Exam': { en: 'Test / Exam', de: 'Test / Klausur' },
    'Book Pages': { en: 'Book Pages', de: 'Buchseiten' },
    Images: { en: 'Images', de: 'Bilder' },
    Recording: { en: 'Recording', de: 'Aufnahme' },
    'Website URL': { en: 'Website URL', de: 'Website-URL' },
    More: { en: 'More / File', de: 'Mehr / Datei' },
  };
  return map[type]?.[lang] ?? type;
}

export interface ZenoNotesFoldersProps {
  lang: AppLang;
  isSignedIn: boolean;
  globalSubject: string;
  onFoldersChange?: (folders: ZenoFolder[]) => void;
}

export function ZenoNotesFolders({
  lang,
  isSignedIn,
  globalSubject,
  onFoldersChange,
}: ZenoNotesFoldersProps) {
  const { pal } = useStudyPal();
  const [folders, setFolders] = useState<ZenoFolder[]>(() =>
    sanitizeFolders(loadJSON(foldersStorageKey(isSignedIn), []))
  );
  const [uploads, setUploads] = useState<ZenoUpload[]>(() => {
    const raw = loadJSON(uploadsStorageKey(isSignedIn), []);
    return Array.isArray(raw) ? (raw as ZenoUpload[]) : [];
  });

  useEffect(() => {
    setFolders(sanitizeFolders(loadJSON(foldersStorageKey(isSignedIn), [])));
    const raw = loadJSON(uploadsStorageKey(isSignedIn), []);
    setUploads(Array.isArray(raw) ? (raw as ZenoUpload[]) : []);
    setOpenCode(null);
    setDeleteConfirm(false);
  }, [isSignedIn]);

  const persistFolders = useCallback(
    (next: ZenoFolder[]) => {
      setFolders(next);
      saveJSON(foldersStorageKey(isSignedIn), next);
      onFoldersChange?.(next);
      window.dispatchEvent(new Event('zeno-folders-changed'));
    },
    [isSignedIn, onFoldersChange]
  );

  const persistUploads = useCallback(
    (next: ZenoUpload[]) => {
      setUploads(next);
      saveJSON(uploadsStorageKey(isSignedIn), next);
    },
    [isSignedIn]
  );

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [folderCode, setFolderCode] = useState('');
  const [folderDot, setFolderDot] = useState<FolderDot>('coral');
  const [codeTouched, setCodeTouched] = useState(false);
  const [uploadType, setUploadType] = useState<string>('Notes');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDetail, setUploadDetail] = useState('');
  const [uploadSubject, setUploadSubject] = useState('UNASSIGNED');
  const [openCode, setOpenCode] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDetail, setEditDetail] = useState('');
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [uploadDragOver, setUploadDragOver] = useState(false);
  const uploadFileRef = useRef<HTMLInputElement>(null);

  const filteredFolders = useMemo(() => {
    if (globalSubject === 'ALL') return folders;
    return folders.filter((f) => f.code === globalSubject);
  }, [folders, globalSubject]);

  const countForFolder = (code: string) =>
    uploads.filter((u) => u.subject === code && u.bucket === 'notes').length;

  const openFolder = openCode ? folders.find((f) => f.code === openCode) ?? null : null;

  const openNewFolder = () => {
    setFolderName('');
    setFolderCode('');
    setFolderDot('coral');
    setCodeTouched(false);
    setFolderModalOpen(true);
  };

  const addFolder = (name: string, code: string, dot: FolderDot) => {
    const cleanName = name.trim();
    const cleanCode = code.trim().toUpperCase();
    if (!cleanName || !cleanCode) return;
    if (folders.some((f) => f.code === cleanCode)) return;
    persistFolders([...folders, { code: cleanCode, name: cleanName, dot }]);
  };

  const saveFolder = () => {
    addFolder(folderName, folderCode || suggestCode(folderName), folderDot);
    setFolderModalOpen(false);
  };

  const resetUploadForm = () => {
    setUploadTitle('');
    setUploadDetail('');
    setPickedFile(null);
    setUploadDragOver(false);
    if (uploadFileRef.current) uploadFileRef.current.value = '';
  };

  const mapSourceHintToType = (hint: string): string => {
    const h = hint.toLowerCase();
    if (h === 'pdf') return 'PDF';
    if (h === 'photo' || h === 'images') return 'Images';
    if (h === 'audio' || h === 'recording') return 'Recording';
    if (h === 'web' || h === 'website') return 'Website URL';
    if (h === 'more') return 'More';
    return 'Notes';
  };

  const openUpload = (subject?: string, typeHint?: string) => {
    setUploadType(typeHint ? mapSourceHintToType(typeHint) : 'Notes');
    resetUploadForm();
    setUploadSubject(subject || (globalSubject !== 'ALL' ? globalSubject : 'UNASSIGNED'));
    setUploadModalOpen(true);
  };

  useEffect(() => {
    try {
      const hint = sessionStorage.getItem('zeno-upload-source-hint');
      if (!hint) return;
      sessionStorage.removeItem('zeno-upload-source-hint');
      openUpload(undefined, hint);
    } catch {
      /* ignore */
    }
    // Only on mount / when navigating into notes with a hint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPickedFile = (file: File | null) => {
    setPickedFile(file);
    if (file && !uploadTitle.trim()) {
      setUploadTitle(file.name.replace(/\.[^.]+$/, '').slice(0, 80));
    }
  };

  const handleUploadFiles = (files: FileList | null) => {
    if (!files?.length) return;
    applyPickedFile(files[0]!);
  };

  const saveUpload = () => {
    const title = uploadTitle.trim() || (lang === 'de' ? 'Neuer Upload' : 'New upload');
    const silent = UPLOAD_TYPES_SILENT.includes(uploadType as (typeof UPLOAD_TYPES_SILENT)[number]);
    let detail = uploadDetail.trim();

    if (uploadType === 'Website URL') {
      detail = uploadDetail.trim();
    } else if (needsFilePicker(uploadType)) {
      detail = pickedFile
        ? pickedFile.name
        : detail || (lang === 'de' ? 'Keine Datei gewählt' : 'No file selected');
    }

    if (silent && !needsFilePicker(uploadType) && uploadType !== 'Website URL') {
      detail =
        detail ||
        (lang === 'de' ? 'Im Hintergrund indexiert' : 'Indexed in the background');
    }

    persistUploads([
      ...uploads,
      {
        id: `u-${Date.now()}`,
        type: uploadType,
        subject: uploadSubject,
        title,
        detail,
        bucket: silent ? 'ai' : 'notes',
        created: lang === 'de' ? 'Heute' : 'Today',
      },
    ]);
    setUploadModalOpen(false);
    resetUploadForm();
  };

  const editingNote = editingNoteId ? uploads.find((u) => u.id === editingNoteId) ?? null : null;

  const openNoteEditor = (note: ZenoUpload) => {
    setEditingNoteId(note.id);
    setEditTitle(note.title);
    setEditDetail(note.detail ?? '');
  };

  const saveNoteEdit = () => {
    if (!editingNoteId) return;
    const title = editTitle.trim() || (lang === 'de' ? 'Ohne Titel' : 'Untitled');
    persistUploads(
      uploads.map((u) =>
        u.id === editingNoteId ? { ...u, title, detail: editDetail.trim() } : u
      )
    );
    setEditingNoteId(null);
    setEditTitle('');
    setEditDetail('');
  };

  const confirmDeleteFolder = () => {
    if (!openFolder) return;
    persistUploads(
      uploads.map((u) => (u.subject === openFolder.code ? { ...u, subject: 'UNASSIGNED' } : u))
    );
    persistFolders(folders.filter((f) => f.code !== openFolder.code));
    setOpenCode(null);
    setDeleteConfirm(false);
  };

  const visibleNotes = uploads.filter((u) => {
    if (u.bucket !== 'notes') return false;
    if (openFolder) return u.subject === openFolder.code;
    if (u.subject !== 'UNASSIGNED') return false;
    if (globalSubject === 'ALL') return true;
    return false;
  });

  return (
    <div className="view active">
      <div className="view-wrap">
        <header className="page-header">
          <div>
            {openFolder ? (
              <button type="button" className="text-link" onClick={() => { setOpenCode(null); setDeleteConfirm(false); }}>
                {t(lang, 'allFolders')}
              </button>
            ) : (
              <p className="page-kicker">{lang === 'de' ? 'Bibliothek' : 'Library'}</p>
            )}
            <h1 className="editorial-title">{openFolder ? openFolder.name : t(lang, 'navNotes')}</h1>
          </div>
          <div className="header-actions" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={() => openUpload(openFolder?.code)}>
              {t(lang, 'uploadBtn')}
            </button>
            {!openFolder && (
              <button type="button" className="btn btn-primary" onClick={openNewFolder}>
                {t(lang, 'newFolderBtn')}
              </button>
            )}
            {openFolder && (
              <button type="button" className="btn" onClick={() => setDeleteConfirm(true)}>
                {t(lang, 'deleteFolderBtn')}
              </button>
            )}
          </div>
        </header>

        {deleteConfirm && openFolder && (
          <div className="folder-delete-bar open" role="alertdialog" aria-live="polite">
            <span>
              {lang === 'de'
                ? 'Ordner entfernen? Inhalte wandern nach Nicht zugeordnet.'
                : 'Remove this folder? Items move to Unassigned.'}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" onClick={() => setDeleteConfirm(false)}>
                {t(lang, 'cancelBtn')}
              </button>
              <button type="button" className="btn btn-primary" onClick={confirmDeleteFolder}>
                {t(lang, 'deleteBtn')}
              </button>
            </div>
          </div>
        )}

        {!openFolder && filteredFolders.length === 0 ? (
          <div className="folder-empty-card">
            <StudyPal pose="peeking" size={64} variant="svg" eyeTracking decorative />
            <p className="mono-tag" style={{ color: 'var(--accent)', marginTop: 8 }}>
              {STUDY_PAL_META[pal].name} · {getStudyPalLine(pal, lang, 'emptyState')}
            </p>
            <p>{t(lang, 'noFoldersMsg')}</p>
            <button type="button" className="btn btn-primary" onClick={openNewFolder}>
              {t(lang, 'newFolderBtn')}
            </button>
            <div className="quick-add-row">
              {QUICK_FOLDERS.map((q) => (
                <button
                  key={q.code}
                  type="button"
                  className="quick-add-pill"
                  onClick={() => addFolder(q.name[lang], q.code, q.dot)}
                >
                  + {q.name[lang]}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {!openFolder && filteredFolders.length > 0 && (
          <div className="folders-grid">
            {filteredFolders.map((f) => (
              <button key={f.code} type="button" className="folder-btn" onClick={() => setOpenCode(f.code)}>
                <span className="folder-block-top">
                  <span className={`folder-dot dot-${f.dot}`} aria-hidden />
                  <span className="folder-code">{f.code}</span>
                </span>
                <span className="folder-block-bottom">
                  <span className="folder-name">{f.name}</span>
                  <span className="folder-count">{countForFolder(f.code)}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {(openFolder || visibleNotes.length > 0) && (
          <section style={{ marginTop: 8 }}>
            {!openFolder && <h2 className="section-title">{t(lang, 'unassignedLabel')}</h2>}
            {visibleNotes.length === 0 ? (
              <p className="page-desc">
                {lang === 'de' ? 'Noch keine sichtbaren Notizen in diesem Ordner.' : 'No visible notes in this folder yet.'}
              </p>
            ) : (
              visibleNotes.map((u) => (
                <div key={u.id} className="ledger-row">
                  <button
                    type="button"
                    className="ledger-row-main"
                    onClick={() => openNoteEditor(u)}
                  >
                    <span className="ledger-title">{u.title}</span>
                    {u.detail ? <span className="ledger-sub">{u.detail}</span> : null}
                  </button>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="mono-tag">{typeLabel(u.type, lang)}</span>
                    <button
                      type="button"
                      className="del-btn"
                      aria-label={t(lang, 'deleteBtn')}
                      onClick={(e) => {
                        e.stopPropagation();
                        persistUploads(uploads.filter((x) => x.id !== u.id));
                        if (editingNoteId === u.id) setEditingNoteId(null);
                      }}
                    >
                      ×
                    </button>
                  </span>
                </div>
              ))
            )}
          </section>
        )}
      </div>

      {!editingNoteId && (openFolder || visibleNotes.length > 0) && (
        <div className="pal-notes-quiet-rail" aria-hidden="true">
          <StudyPal pose="reading" size={44} variant="svg" decorative />
          <span className="mono-tag">{STUDY_PAL_META[pal].name}</span>
        </div>
      )}

      {folderModalOpen && (
        <Modal title={t(lang, 'newFolderTitle')} onClose={() => setFolderModalOpen(false)} lang={lang}>
          <label className="modal-field">
            {lang === 'de' ? 'Name' : 'Name'}
            <input
              value={folderName}
              onChange={(e) => {
                setFolderName(e.target.value);
                if (!codeTouched) setFolderCode(suggestCode(e.target.value));
              }}
            />
          </label>
          <label className="modal-field">
            {lang === 'de' ? 'Kürzel' : 'Code'}
            <input
              value={folderCode}
              onChange={(e) => {
                setCodeTouched(true);
                setFolderCode(e.target.value.toUpperCase());
              }}
            />
          </label>
          <FolderDots dot={folderDot} onPick={setFolderDot} />
          <ModalActions lang={lang} onCancel={() => setFolderModalOpen(false)} onSave={saveFolder} />
        </Modal>
      )}

      {uploadModalOpen && (
        <Modal title={t(lang, 'uploadModalTitle')} onClose={() => setUploadModalOpen(false)} lang={lang}>
          <div className="upload-type-grid">
            {[...UPLOAD_TYPES_VISIBLE, ...UPLOAD_TYPES_SILENT].map((typ) => (
              <button
                key={typ}
                type="button"
                className={`upload-type-btn${uploadType === typ ? ' active' : ''}${
                  UPLOAD_TYPES_SILENT.includes(typ as (typeof UPLOAD_TYPES_SILENT)[number]) ? ' upload-type-muted' : ''
                }`}
                onClick={() => {
                  setUploadType(typ);
                  setPickedFile(null);
                  setUploadDragOver(false);
                  if (uploadFileRef.current) uploadFileRef.current.value = '';
                  if (typ === 'Notes' || typ === 'Website URL') setUploadDetail('');
                }}
              >
                {typeLabel(typ, lang)}
              </button>
            ))}
          </div>
          {UPLOAD_TYPES_SILENT.includes(uploadType as (typeof UPLOAD_TYPES_SILENT)[number]) && (
            <p className="page-desc">
              {lang === 'de'
                ? 'Dieser Typ wird still im Hintergrund indexiert und im Ordner nicht angezeigt.'
                : 'This type is indexed silently in the background and stays out of the folder view.'}
            </p>
          )}
          <label className="modal-field">
            {t(lang, 'subjectLabel')}
            <select value={uploadSubject} onChange={(e) => setUploadSubject(e.target.value)}>
              <option value="UNASSIGNED">{lang === 'de' ? 'Nicht zugeordnet' : 'Unassigned'}</option>
              {folders.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.name} ({f.code})
                </option>
              ))}
            </select>
          </label>
          <label className="modal-field">
            {t(lang, 'titleLabel')}
            <input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} />
          </label>
          {uploadType === 'Website URL' && (
            <label className="modal-field">
              {lang === 'de' ? 'Website-URL' : 'Website URL'}
              <input
                type="url"
                inputMode="url"
                placeholder="https://"
                value={uploadDetail}
                onChange={(e) => setUploadDetail(e.target.value)}
              />
            </label>
          )}
          {uploadType === 'Notes' && (
            <label className="modal-field">
              {lang === 'de' ? 'Notiz' : 'Note'}
              <textarea value={uploadDetail} onChange={(e) => setUploadDetail(e.target.value)} rows={3} />
            </label>
          )}
          {needsFilePicker(uploadType) && (
            <UploadDropZone
              lang={lang}
              dragOver={uploadDragOver}
              pickedFile={pickedFile}
              accept={acceptForUploadType(uploadType)}
              inputRef={uploadFileRef}
              onDragOver={(v) => setUploadDragOver(v)}
              onPick={handleUploadFiles}
            />
          )}
          <ModalActions lang={lang} onCancel={() => setUploadModalOpen(false)} onSave={saveUpload} />
        </Modal>
      )}

      {editingNote && (
        <Modal
          title={lang === 'de' ? 'Notiz bearbeiten' : 'Edit note'}
          onClose={() => setEditingNoteId(null)}
          lang={lang}
        >
          <p className="page-desc" style={{ marginBottom: 8 }}>
            <span className="mono-tag">{typeLabel(editingNote.type, lang)}</span>
          </p>
          <label className="modal-field">
            {t(lang, 'titleLabel')}
            <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </label>
          <label className="modal-field">
            {editingNote.type === 'Website URL'
              ? lang === 'de'
                ? 'Website-URL'
                : 'Website URL'
              : lang === 'de'
                ? 'Inhalt'
                : 'Content'}
            <textarea value={editDetail} onChange={(e) => setEditDetail(e.target.value)} rows={6} />
          </label>
          <ModalActions
            lang={lang}
            onCancel={() => setEditingNoteId(null)}
            onSave={saveNoteEdit}
          />
        </Modal>
      )}
    </div>
  );
}

function UploadDropZone({
  lang,
  dragOver,
  pickedFile,
  accept,
  inputRef,
  onDragOver,
  onPick,
}: {
  lang: AppLang;
  dragOver: boolean;
  pickedFile: File | null;
  accept: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (over: boolean) => void;
  onPick: (files: FileList | null) => void;
}) {
  return (
    <div className="upload-drop-wrap">
      <div
        className={`dropzone${dragOver ? ' dragover' : ''}`}
        onDragEnter={(e) => {
          e.preventDefault();
          onDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          onDragOver(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          if (e.currentTarget.contains(e.relatedTarget as Node)) return;
          onDragOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          onDragOver(false);
          onPick(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label={lang === 'de' ? 'Datei ablegen oder auswählen' : 'Drop or choose a file'}
      >
        <p className="dropzone-title">
          {lang === 'de' ? 'Datei hier ablegen oder tippen' : 'Drop a file here or tap to browse'}
        </p>
        <p>
          {lang === 'de'
            ? 'PDF, Bilder, Aufnahmen und weitere Dateien'
            : 'PDF, images, recordings, and other files'}
        </p>
        {pickedFile ? <p className="dropzone-file">{pickedFile.name}</p> : null}
      </div>
      <input
        ref={inputRef}
        className="upload-file-input"
        type="file"
        accept={accept}
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = '';
        }}
        tabIndex={-1}
        aria-hidden
      />
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
  lang,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  lang: AppLang;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <div className="modal open" role="dialog" aria-modal="true">
      <div className="modal-backdrop" onClick={onClose} aria-hidden />
      <div className="modal-card">
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t(lang, 'closeBtn')}>
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

function FolderDots({ dot, onPick }: { dot: FolderDot; onPick: (d: FolderDot) => void }) {
  return (
    <div className="folder-dot-picker" style={{ display: 'flex', gap: 8, marginTop: 12 }}>
      {VALID_DOTS.map((d) => (
        <button
          key={d}
          type="button"
          className={`folder-dot dot-${d}${dot === d ? ' selected' : ''}`}
          style={{ width: 28, height: 28, borderRadius: 999 }}
          onClick={() => onPick(d)}
          aria-label={d}
        />
      ))}
    </div>
  );
}

function ModalActions({
  lang,
  onCancel,
  onSave,
}: {
  lang: AppLang;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="modal-actions" style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
      <button type="button" className="btn" onClick={onCancel}>
        {t(lang, 'cancelBtn')}
      </button>
      <button type="button" className="btn btn-primary" onClick={onSave}>
        {lang === 'de' ? 'Speichern' : 'Save'}
      </button>
    </div>
  );
}
