import { FIELD_LABELS, LOCATION_MAP, SURVEY_FIELD_ORDER } from '../constants';
import type { BackupPayload, GroupRecord, SurveyRecord } from '../types';

const DB_NAME = 'kiberone_feedback_db';
const DB_VERSION = 1;
const STORE_GROUPS = 'groups';
const STORE_SURVEYS = 'surveys';
const STORE_META = 'meta';
const META_PLAN_KEY = 'plan_checks';
const LS_FALLBACK_KEY = 'kiberone_feedback_fallback_v2';
const LS_LAST_BACKUP_KEY = 'kiberone_last_backup_at';

export function loadLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LS_LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function saveLastBackupAt(iso: string): void {
  try {
    localStorage.setItem(LS_LAST_BACKUP_KEY, iso);
  } catch {
    // ignore quota errors
  }
}

export interface LoadedDatabase {
  groups: GroupRecord[];
  surveys: SurveyRecord[];
  planChecks: Record<string, Record<string, boolean>>;
  engine: 'indexeddb' | 'localstorage';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_GROUPS)) {
        db.createObjectStore(STORE_GROUPS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SURVEYS)) {
        db.createObjectStore(STORE_SURVEYS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function idbGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

function idbGetMeta<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function idbReplaceAll(
  db: IDBDatabase,
  groups: GroupRecord[],
  surveys: SurveyRecord[],
  planChecks: Record<string, Record<string, boolean>>
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_GROUPS, STORE_SURVEYS, STORE_META], 'readwrite');
    const gStore = tx.objectStore(STORE_GROUPS);
    const sStore = tx.objectStore(STORE_SURVEYS);
    const mStore = tx.objectStore(STORE_META);

    gStore.clear();
    groups.forEach((g) => gStore.put(g));

    sStore.clear();
    surveys.forEach((s) => sStore.put(s));

    mStore.put(planChecks, META_PLAN_KEY);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
  });
}

function readFallback(): LoadedDatabase {
  try {
    const raw = localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) {
      return { groups: [], surveys: [], planChecks: {}, engine: 'localstorage' };
    }
    const parsed = JSON.parse(raw);
    return {
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      surveys: Array.isArray(parsed.surveys) ? parsed.surveys : [],
      planChecks: parsed.planChecks && typeof parsed.planChecks === 'object' ? parsed.planChecks : {},
      engine: 'localstorage',
    };
  } catch {
    return { groups: [], surveys: [], planChecks: {}, engine: 'localstorage' };
  }
}

function writeFallback(
  groups: GroupRecord[],
  surveys: SurveyRecord[],
  planChecks: Record<string, Record<string, boolean>>
): void {
  localStorage.setItem(
    LS_FALLBACK_KEY,
    JSON.stringify({ groups, surveys, planChecks, updatedAt: new Date().toISOString() })
  );
}

export async function loadDatabase(): Promise<LoadedDatabase> {
  try {
    const db = await openDatabase();
    const [groups, surveys, planChecks] = await Promise.all([
      idbGetAll<GroupRecord>(db, STORE_GROUPS),
      idbGetAll<SurveyRecord>(db, STORE_SURVEYS),
      idbGetMeta<Record<string, Record<string, boolean>>>(db, META_PLAN_KEY),
    ]);
    db.close();
    return {
      groups: groups.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      surveys: surveys.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
      planChecks: planChecks || {},
      engine: 'indexeddb',
    };
  } catch {
    return readFallback();
  }
}

export async function saveDatabase(
  groups: GroupRecord[],
  surveys: SurveyRecord[],
  planChecks: Record<string, Record<string, boolean>>
): Promise<'indexeddb' | 'localstorage'> {
  try {
    const db = await openDatabase();
    await idbReplaceAll(db, groups, surveys, planChecks);
    db.close();
    return 'indexeddb';
  } catch {
    writeFallback(groups, surveys, planChecks);
    return 'localstorage';
  }
}

export function buildJsonBackup(
  groups: GroupRecord[],
  surveys: SurveyRecord[],
  planChecks: Record<string, Record<string, boolean>>
): string {
  const payload: BackupPayload = {
    app: 'kiberone-feedback-analytics',
    version: 2,
    exportedAt: new Date().toISOString(),
    groups,
    surveys,
    planChecks,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseJsonBackup(rawText: string): BackupPayload {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Некорректный формат JSON-файла');
  }
  const groups = Array.isArray(parsed.groups) ? parsed.groups : null;
  const surveys = Array.isArray(parsed.surveys) ? parsed.surveys : null;
  if (!groups || !surveys) {
    throw new Error('В файле отсутствуют разделы groups или surveys');
  }
  return {
    app: 'kiberone-feedback-analytics',
    version: 2,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    groups: groups.map((g: Partial<GroupRecord>) => ({
      id: String(g.id || crypto.randomUUID()),
      name: String(g.name || 'Без названия').trim(),
      location: g.location === 'pobeda' ? 'pobeda' : 'mongora',
      note: String(g.note || '').trim(),
      createdAt: String(g.createdAt || new Date().toISOString()),
    })),
    surveys: surveys.map((s: Partial<SurveyRecord>) => ({
      ...s,
      id: String(s.id || crypto.randomUUID()),
      location: s.location === 'pobeda' ? 'pobeda' : 'mongora',
      groupId: s.groupId ? String(s.groupId) : null,
      sourceFile: String(s.sourceFile || 'Импорт JSON'),
      uploadedAt: String(s.uploadedAt || new Date().toISOString()),
      fingerprint: String(s.fingerprint || `${s.timestamp || ''}|${s.child_name || ''}|${s.parent_name || ''}|${s.child_age || ''}|${s.comment || ''}`),
      timestamp: String(s.timestamp || ''),
      child_name: String(s.child_name || ''),
      child_age: String(s.child_age || ''),
      attitude: String(s.attitude || ''),
      interests: String(s.interests || ''),
      barriers: String(s.barriers || ''),
      goals: String(s.goals || ''),
      fb_content: String(s.fb_content || ''),
      fb_format: String(s.fb_format || ''),
      tutor_respect: String(s.tutor_respect || ''),
      tutor_pace: String(s.tutor_pace || ''),
      tutor_help: String(s.tutor_help || ''),
      tutor_info: String(s.tutor_info || ''),
      team_org: String(s.team_org || ''),
      team_comm: String(s.team_comm || ''),
      team_overall: String(s.team_overall || ''),
      extra_classes: String(s.extra_classes || ''),
      channel: String(s.channel || ''),
      comment: String(s.comment || ''),
      parent_name: String(s.parent_name || ''),
      parent_contact: String(s.parent_contact || ''),
      resolutionStatus:
        s.resolutionStatus === 'in_progress' || s.resolutionStatus === 'resolved'
          ? s.resolutionStatus
          : 'open',
      adminNote: typeof s.adminNote === 'string' ? s.adminNote : '',
      resolvedAt: typeof s.resolvedAt === 'string' ? s.resolvedAt : undefined,
    })),
    planChecks: parsed.planChecks && typeof parsed.planChecks === 'object' ? parsed.planChecks : {},
  };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  if (/[;"\n,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const RESOLUTION_LABELS: Record<string, string> = {
  open: 'Открыта',
  in_progress: 'В работе',
  resolved: 'Решена',
};

export function buildCsvExport(surveys: SurveyRecord[], groups: GroupRecord[]): string {
  const groupNameMap = new Map(groups.map((g) => [g.id, g.name]));
  const headers = [
    'Локация',
    'Группа',
    'Файл источник',
    'Дата загрузки',
    'Статус отработки',
    'Заметка администратора',
    ...SURVEY_FIELD_ORDER.map((k) => FIELD_LABELS[k]),
  ];
  const lines = [headers.map(escapeCsvCell).join(';')];
  surveys.forEach((s) => {
    const row = [
      LOCATION_MAP[s.location]?.name || s.location,
      s.groupId ? groupNameMap.get(s.groupId) || 'Без группы' : 'Без группы',
      s.sourceFile,
      s.uploadedAt.slice(0, 10),
      RESOLUTION_LABELS[s.resolutionStatus || 'open'] || 'Открыта',
      s.adminNote || '',
      ...SURVEY_FIELD_ORDER.map((k) => s[k] || ''),
    ];
    lines.push(row.map(escapeCsvCell).join(';'));
  });
  return '\ufeff' + lines.join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
