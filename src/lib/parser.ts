import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { EMPTY_SURVEY_FIELDS, normalizeHeaderKey, resolveFieldKey } from '../constants';
import type {
  FileImportDetail,
  GroupRecord,
  ImportSummary,
  LocationId,
  SurveyDataFields,
  SurveyFieldKey,
  SurveyRecord,
} from '../types';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function cleanCellValue(raw: string): string {
  return String(raw ?? '')
    .replace(/[\u00a0\u200b\u200c\u200d\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildFingerprint(fields: Partial<SurveyDataFields>): string {
  const keyParts = [
    fields.timestamp,
    fields.child_name,
    fields.parent_name,
    fields.child_age,
    fields.attitude,
    fields.interests,
    fields.barriers,
    fields.tutor_respect,
    fields.tutor_pace,
    fields.tutor_help,
    fields.tutor_info,
    fields.comment,
    fields.parent_contact,
  ];
  return keyParts
    .map((p) => String(p || '').trim().toLowerCase().replace(/\s+/g, ' '))
    .join('|');
}

export function buildExistingIndex(
  surveys: SurveyRecord[],
  groups: GroupRecord[],
  locationLabels: Record<LocationId, string>
): { fingerprints: Set<string>; sources: Map<string, string> } {
  const groupNames = new Map(groups.map((g) => [g.id, g.name]));
  const fingerprints = new Set<string>();
  const sources = new Map<string, string>();

  surveys.forEach((s) => {
    const gName = s.groupId ? groupNames.get(s.groupId) : null;
    const label = `«${s.sourceFile}» · ${locationLabels[s.location]}${
      gName ? ` · ${gName}` : ' · Без группы'
    }`;
    const computedFp = buildFingerprint(s);
    if (s.fingerprint && s.fingerprint.replace(/\|/g, '').length > 0) {
      fingerprints.add(s.fingerprint);
      if (!sources.has(s.fingerprint)) sources.set(s.fingerprint, label);
    }
    if (computedFp.replace(/\|/g, '').length > 0) {
      fingerprints.add(computedFp);
      if (!sources.has(computedFp)) sources.set(computedFp, label);
    }
  });

  return { fingerprints, sources };
}

function mapRawObjectToFields(raw: Record<string, string>): SurveyDataFields | null {
  const out: SurveyDataFields = { ...EMPTY_SURVEY_FIELDS };
  let matched = 0;

  Object.entries(raw).forEach(([k, v]) => {
    const mapped: SurveyFieldKey | undefined = resolveFieldKey(k);
    if (mapped) {
      const cleaned = cleanCellValue(v);
      if (cleaned || !out[mapped]) {
        out[mapped] = cleaned;
      }
      matched++;
    }
  });

  if (matched < 3) return null;
  return out;
}

function parseCsvRows(text: string): SurveyDataFields[] {
  const clean = text.replace(/^\ufeff/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const firstLine = clean.split('\n')[0] || '';
  const sc = firstLine.split(';').length;
  const cm = firstLine.split(',').length;
  const tb = firstLine.split('\t').length;
  const delim = tb >= sc && tb >= cm && tb > 1 ? '\t' : sc >= cm ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQ = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const nx = clean[i + 1];
    if (inQ) {
      if (ch === '"' && nx === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQ = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQ = true;
      } else if (ch === delim) {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => normalizeHeaderKey(h));
  const result: SurveyDataFields[] = [];

  for (let rIdx = 1; rIdx < rows.length; rIdx++) {
    const cols = rows[rIdx];
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] !== undefined ? cols[i] : '';
    });
    const mapped = mapRawObjectToFields(obj);
    if (mapped) result.push(mapped);
  }
  return result;
}

function parseTxtRecord(text: string): SurveyDataFields | null {
  const clean = text.replace(/^\ufeff/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const raw: Record<string, string> = {};
  let currentKey = '';

  clean.split('\n').forEach((line) => {
    const trimmedLine = line.trim();
    if (!trimmedLine) return;

    // Support "Key: Value" and "Key\tValue"
    const colonIdx = trimmedLine.indexOf(':');
    const tabIdx = trimmedLine.indexOf('\t');
    let sepIdx = -1;
    if (colonIdx !== -1 && (tabIdx === -1 || colonIdx < tabIdx)) {
      sepIdx = colonIdx;
    } else if (tabIdx !== -1) {
      sepIdx = tabIdx;
    }

    if (sepIdx !== -1) {
      const candidateKey = trimmedLine.slice(0, sepIdx);
      const resolved = resolveFieldKey(candidateKey);
      if (resolved) {
        const val = cleanCellValue(trimmedLine.slice(sepIdx + 1));
        if (val || !raw[resolved]) {
          raw[resolved] = val;
        }
        currentKey = resolved;
        return;
      }
    }

    if (currentKey) {
      raw[currentKey] = cleanCellValue(`${raw[currentKey] || ''} ${trimmedLine}`);
    }
  });

  return mapRawObjectToFields(raw);
}

function extractKeyValueFromRow(tr: Element): { key: SurveyFieldKey; value: string } | null {
  // Use direct child cells so outer layout tables wrapping inner tables never corrupt values
  const directCells = Array.from(tr.querySelectorAll(':scope > th, :scope > td'));
  const cells = directCells.length >= 2 ? directCells : Array.from(tr.querySelectorAll('th, td'));
  if (cells.length < 2) return null;

  // Skip wrapper rows whose cell contains an inner table (inner rows will be read directly)
  if (cells.some((c) => c.querySelector('table'))) return null;

  // Normal 2-column row: [Question | Answer]
  const k0 = resolveFieldKey(cells[0].textContent || '');
  if (k0) {
    return {
      key: k0,
      value: cleanCellValue(cells[1].textContent || ''),
    };
  }

  // 3+ column row (e.g., [№ | Question | Answer])
  if (cells.length >= 3) {
    const k1 = resolveFieldKey(cells[1].textContent || '');
    if (k1) {
      return {
        key: k1,
        value: cleanCellValue(cells[2].textContent || ''),
      };
    }
  }

  return null;
}

function parseHorizontalHtmlTable(table: Element): SurveyDataFields[] {
  const trs = Array.from(table.querySelectorAll(':scope > thead > tr, :scope > tbody > tr, :scope > tr'));
  if (trs.length < 2) return [];
  const headerCells = Array.from(trs[0].querySelectorAll(':scope > th, :scope > td')).map((c) =>
    cleanCellValue(c.textContent || '')
  );
  if (headerCells.length < 4) return [];
  const matchedHeaders = headerCells.filter((h) => resolveFieldKey(h)).length;
  if (matchedHeaders < 4) return [];

  const results: SurveyDataFields[] = [];
  for (let i = 1; i < trs.length; i++) {
    const cols = Array.from(trs[i].querySelectorAll(':scope > th, :scope > td')).map((c) =>
      cleanCellValue(c.textContent || '')
    );
    const obj: Record<string, string> = {};
    headerCells.forEach((h, idx) => {
      if (h) obj[h] = cols[idx] ?? '';
    });
    const mapped = mapRawObjectToFields(obj);
    if (mapped) results.push(mapped);
  }
  return results;
}

function parseWordHtml(htmlText: string): SurveyDataFields[] {
  try {
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');

    // 1. Always merge ALL key-value <tr> rows across the ENTIRE .doc/.html file into ONE survey record.
    //    (KIBERone .doc files often contain multiple section tables — splitting per table would turn
    //    1 parent survey into 4-5 partial "anonymous" records!)
    const combinedRaw: Record<string, string> = {};
    let verticalMatchedKeys = 0;

    doc.querySelectorAll('tr').forEach((tr) => {
      const pair = extractKeyValueFromRow(tr);
      if (pair) {
        if (!Object.prototype.hasOwnProperty.call(combinedRaw, pair.key)) {
          verticalMatchedKeys++;
        }
        if (pair.value || !combinedRaw[pair.key]) {
          combinedRaw[pair.key] = pair.value;
        }
      }
    });

    // Also inspect non-table plain text lines for any missing fields (e.g. header paragraphs)
    const rawHtmlNoTables = (doc.body?.innerHTML || htmlText).replace(/<table[\s\S]*?<\/table>/gi, '\n');
    const outsideLines = rawHtmlNoTables
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    const outsideTxt = parseTxtRecord(outsideLines);

    const verticalSurvey = verticalMatchedKeys >= 3 ? mapRawObjectToFields(combinedRaw) : null;

    if (verticalSurvey) {
      if (outsideTxt) {
        (Object.keys(outsideTxt) as SurveyFieldKey[]).forEach((k) => {
          if (!verticalSurvey[k] && outsideTxt[k]) {
            verticalSurvey[k] = outsideTxt[k];
          }
        });
      }
      return [verticalSurvey];
    }

    // 2. Fallback: horizontal spreadsheet table exported as HTML/.doc (header row + multiple survey rows)
    const tables = Array.from(doc.querySelectorAll('table'));
    const horizResults: SurveyDataFields[] = [];
    tables.forEach((table) => {
      const horiz = parseHorizontalHtmlTable(table);
      if (horiz.length) horizResults.push(...horiz);
    });
    if (horizResults.length) return horizResults;

    // 3. Fallback: whole document parsed as plain text key:value lines
    const allLines = (doc.body?.innerHTML || htmlText)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    const txtOne = parseTxtRecord(allLines);
    return txtOne ? [txtOne] : [];
  } catch {
    return [];
  }
}

async function readFileWithSmartEncoding(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Detect UTF-16LE / UTF-16BE BOM (common in Windows Excel/Word exports)
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    try {
      return new TextDecoder('utf-16le').decode(buffer);
    } catch {
      // fall through
    }
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    try {
      return new TextDecoder('utf-16be').decode(buffer);
    } catch {
      // fall through
    }
  }

  const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
  const utf8Text = utf8Decoder.decode(buffer);

  const declaresWin1251 = /charset\s*=\s*["']?(?:windows-1251|cp1251)/i.test(utf8Text.slice(0, 1024));
  if (declaresWin1251 || utf8Text.includes('\ufffd')) {
    try {
      const win1251 = new TextDecoder('windows-1251');
      return win1251.decode(buffer);
    } catch {
      return utf8Text;
    }
  }
  return utf8Text;
}

async function parseDocxBuffer(buffer: ArrayBuffer): Promise<SurveyDataFields[]> {
  try {
    const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const html = result.value || '';
    if (!html.trim()) return [];
    const parsed = parseWordHtml(html);
    if (parsed.length) return parsed;
    const textResult = await mammoth.extractRawText({ arrayBuffer: buffer });
    const one = parseTxtRecord(textResult.value || '');
    return one ? [one] : [];
  } catch {
    return [];
  }
}

function parseSpreadsheetBuffer(buffer: ArrayBuffer): SurveyDataFields[] {
  try {
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const allResults: SurveyDataFields[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      const nonEmptyRows = rows
        .map((row) => (Array.isArray(row) ? row.map((c) => cleanCellValue(String(c ?? ''))) : []))
        .filter((row) => row.some((c) => c !== ''));
      if (!nonEmptyRows.length) continue;

      // Check vertical key-value layout first (common for single-parent Excel forms)
      const verticalRaw: Record<string, string> = {};
      let verticalMatches = 0;
      nonEmptyRows.forEach((cols) => {
        if (cols.length < 2) return;
        const k0 = resolveFieldKey(cols[0]);
        if (k0) {
          if (!Object.prototype.hasOwnProperty.call(verticalRaw, k0)) verticalMatches++;
          if (cols[1] || !verticalRaw[k0]) verticalRaw[k0] = cols[1];
          return;
        }
        if (cols.length >= 3) {
          const k1 = resolveFieldKey(cols[1]);
          if (k1) {
            if (!Object.prototype.hasOwnProperty.call(verticalRaw, k1)) verticalMatches++;
            if (cols[2] || !verticalRaw[k1]) verticalRaw[k1] = cols[2];
          }
        }
      });

      // Check horizontal spreadsheet layout (header row with >= 4 recognized fields + data rows)
      let horizontalResults: SurveyDataFields[] = [];
      for (let hIdx = 0; hIdx < Math.min(3, nonEmptyRows.length - 1); hIdx++) {
        const headerCols = nonEmptyRows[hIdx];
        const matchedHeaders = headerCols.filter((h) => resolveFieldKey(h)).length;
        if (matchedHeaders >= 4) {
          for (let rIdx = hIdx + 1; rIdx < nonEmptyRows.length; rIdx++) {
            const cols = nonEmptyRows[rIdx];
            const obj: Record<string, string> = {};
            headerCols.forEach((h, i) => {
              if (h) obj[h] = cols[i] ?? '';
            });
            const mapped = mapRawObjectToFields(obj);
            if (mapped) horizontalResults.push(mapped);
          }
          break;
        }
      }

      if (horizontalResults.length > 0) {
        allResults.push(...horizontalResults);
      } else if (verticalMatches >= 3) {
        const mapped = mapRawObjectToFields(verticalRaw);
        if (mapped) allResults.push(mapped);
      }
    }

    return allResults;
  } catch {
    return [];
  }
}

export async function parseSurveyFiles(
  fileList: FileList | File[],
  options: {
    location: LocationId;
    groupId: string | null;
    existingFingerprints: Set<string>;
    existingSources?: Map<string, string>;
    skipDuplicates?: boolean;
  }
): Promise<{ records: SurveyRecord[]; summary: ImportSummary }> {
  const files = Array.from(fileList || []);
  const seen = new Set(options.existingFingerprints);
  const seenSources = new Map<string, string>(options.existingSources || []);
  const skipDup = options.skipDuplicates !== false;
  const records: SurveyRecord[] = [];
  const details: FileImportDetail[] = [];

  let addedRecords = 0;
  let duplicateRecords = 0;
  let duplicateFiles = 0;
  let failedFiles = 0;
  const uploadedAt = new Date().toISOString();

  for (const file of files) {
    const fileName = file.name;
    try {
      const lower = fileName.toLowerCase();
      let parsed: SurveyDataFields[] = [];

      if (lower.endsWith('.docx')) {
        const buffer = await file.arrayBuffer();
        if (!buffer.byteLength) {
          failedFiles++;
          details.push({
            fileName,
            status: 'error',
            added: 0,
            duplicates: 0,
            message: 'Пустой файл',
          });
          continue;
        }
        parsed = await parseDocxBuffer(buffer);
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        if (!buffer.byteLength) {
          failedFiles++;
          details.push({
            fileName,
            status: 'error',
            added: 0,
            duplicates: 0,
            message: 'Пустой файл',
          });
          continue;
        }
        parsed = parseSpreadsheetBuffer(buffer);
      } else {
        const text = await readFileWithSmartEncoding(file);
        if (!text.trim()) {
          failedFiles++;
          details.push({
            fileName,
            status: 'error',
            added: 0,
            duplicates: 0,
            message: 'Пустой файл',
          });
          continue;
        }

        if (lower.endsWith('.csv')) {
          parsed = parseCsvRows(text);
        } else if (
          lower.endsWith('.doc') ||
          lower.endsWith('.html') ||
          lower.endsWith('.htm') ||
          text.includes('<table')
        ) {
          parsed = parseWordHtml(text);
          if (!parsed.length) {
            const one = parseTxtRecord(text);
            if (one) parsed = [one];
          }
        } else {
          const one = parseTxtRecord(text);
          if (one) {
            parsed = [one];
          } else {
            parsed = parseWordHtml(text);
            if (!parsed.length) parsed = parseCsvRows(text);
          }
        }
      }

      if (!parsed.length) {
        failedFiles++;
        details.push({
          fileName,
          status: 'error',
          added: 0,
          duplicates: 0,
          message: 'Не удалось распознать поля анкеты',
        });
        continue;
      }

      let fileAdded = 0;
      let fileDup = 0;
      const dupWhere = new Set<string>();

      for (const fields of parsed) {
        const fp = buildFingerprint(fields);
        if (skipDup && fp.replace(/\|/g, '').length > 0 && seen.has(fp)) {
          fileDup++;
          duplicateRecords++;
          const src = seenSources.get(fp);
          if (src) dupWhere.add(src);
          continue;
        }
        if (fp.replace(/\|/g, '').length > 0) {
          seen.add(fp);
          seenSources.set(fp, `этой же загрузке, файл «${fileName}»`);
        }
        fileAdded++;
        addedRecords++;
        records.push({
          ...fields,
          id: makeId(),
          location: options.location,
          groupId: options.groupId,
          sourceFile: fileName,
          uploadedAt,
          fingerprint: fp,
        });
      }

      if (fileAdded === 0 && fileDup > 0) {
        duplicateFiles++;
      }

      const whereText =
        dupWhere.size === 1
          ? ` (${Array.from(dupWhere)[0]})`
          : dupWhere.size > 1
            ? ` (в ${dupWhere.size} источниках)`
            : '';

      details.push({
        fileName,
        status: fileAdded > 0 ? 'ok' : 'duplicate',
        added: fileAdded,
        duplicates: fileDup,
        message:
          fileAdded === 0 && fileDup > 0
            ? fileDup === 1
              ? `Файл/анкета уже присутствует${whereText} — не добавлена`
              : `Все анкеты (${fileDup}) уже присутствуют${whereText} — не добавлены`
            : fileDup > 0
              ? `Добавлено: ${fileAdded}, пропущено дубликатов: ${fileDup}${whereText}`
              : undefined,
      });
    } catch {
      failedFiles++;
      details.push({
        fileName,
        status: 'error',
        added: 0,
        duplicates: 0,
        message: 'Ошибка чтения файла',
      });
    }
  }

  return {
    records,
    summary: {
      totalFiles: files.length,
      addedRecords,
      duplicateRecords,
      duplicateFiles,
      failedFiles,
      details,
    },
  };
}
