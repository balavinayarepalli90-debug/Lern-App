import type { ZenoFolder } from '../components/zeno/types';
import { sanitizeFoldersFromStorage } from '../components/zeno/zenoAppShellUtils';
import { EMPTY_SUBJECT_PLACEHOLDER } from '../data/seedData';
import type { SubjectHub } from '../types/study';
import { foldersStorageKey, loadJSON } from './zenoStorage';

function folderAsSubjectStub(folder: ZenoFolder): SubjectHub {
  return {
    ...EMPTY_SUBJECT_PLACEHOLDER,
    id: `folder-${folder.code.toLowerCase()}`,
    name: folder.name,
    germanName: folder.name,
    unitName: folder.code,
  };
}

export function loadZenoFolders(isSignedIn: boolean): ZenoFolder[] {
  return sanitizeFoldersFromStorage(loadJSON(foldersStorageKey(isSignedIn), []));
}

/** Real subject hubs for Spickzettel: app subjects first, else Zeno folder stubs, never demo placeholders alone. */
export function buildSpickzettelSubjects(subjects: SubjectHub[], folders: ZenoFolder[]): SubjectHub[] {
  const fromApp = subjects.filter((s) => s.id && s.id !== EMPTY_SUBJECT_PLACEHOLDER.id);
  if (fromApp.length > 0) return fromApp;
  const fromFolders = folders.filter((f) => f.code && f.name).map(folderAsSubjectStub);
  return fromFolders;
}