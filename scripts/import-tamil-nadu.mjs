import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_XLSX = path.join(ROOT, 'Tamil_Nadu_Stamp_Duty.xlsx');
const OUTPUT_JSON = path.join(ROOT, 'src', 'data', 'tamil_nadu_schedule.json');

/**
 * Minimal ZIP reader using Node's built-in zlib (no external xlsx dependency needed).
 */
function readZipEntries(buffer) {
  // Find End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error('Invalid XLSX/ZIP archive (EOCD not found)');

  const cdCount = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const entries = new Map();

  let offset = cdOffset;
  for (let i = 0; i < cdCount; i++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error('Invalid ZIP central directory header');
    }
    const method = buffer.readUInt16LE(offset + 10);
    const compSize = buffer.readUInt32LE(offset + 20);
    const nameLen = buffer.readUInt16LE(offset + 28);
    const extraLen = buffer.readUInt16LE(offset + 30);
    const commentLen = buffer.readUInt16LE(offset + 32);
    const localHeaderOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLen).toString('utf8');
    offset += 46 + nameLen + extraLen + commentLen;

    const lNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + compSize);

    let data;
    if (method === 0) data = compressed;
    else if (method === 8) data = zlib.inflateRawSync(compressed);
    else throw new Error(`Unsupported ZIP compression method ${method} for ${name}`);

    entries.set(name, data);
  }
  return entries;
}

function decodeXmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siMatches = xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g);
  for (const m of siMatches) {
    const parts = [...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decodeXmlEntities(t[1]));
    strings.push(parts.join(''));
  }
  return strings;
}

function colRefToIndex(ref) {
  const letters = ref.replace(/\d+$/, '');
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function parseWorksheetRows(xml, sharedStrings) {
  const rows = [];
  const rowMatches = xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g);
  for (const rm of rowMatches) {
    const cells = [];
    const cellMatches = rm[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g);
    for (const cm of cellMatches) {
      const attrs = cm[1];
      const body = cm[2];
      const refMatch = attrs.match(/\br="([A-Z]+\d+)"/);
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const colIdx = refMatch ? colRefToIndex(refMatch[1]) : cells.length;
      const cellType = typeMatch ? typeMatch[1] : 'n';

      let value = null;
      if (cellType === 'inlineStr') {
        const tMatch = body.match(/<t\b[^>]*>([\s\S]*?)<\/t>/);
        value = tMatch ? decodeXmlEntities(tMatch[1]) : '';
      } else {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        if (vMatch) {
          const rawVal = decodeXmlEntities(vMatch[1]);
          if (cellType === 's') {
            value = sharedStrings[Number(rawVal)] ?? '';
          } else if (cellType === 'b') {
            value = rawVal === '1';
          } else if (cellType === 'str' || cellType === 'e') {
            value = rawVal;
          } else {
            const num = Number(rawVal);
            value = Number.isNaN(num) ? rawVal : num;
          }
        }
      }
      cells[colIdx] = value;
    }
    rows.push(cells);
  }
  return rows;
}

function findRulesSheetPath(entries) {
  const wbXml = entries.get('xl/workbook.xml')?.toString('utf8');
  const relsXml = entries.get('xl/_rels/workbook.xml.rels')?.toString('utf8');
  if (!wbXml || !relsXml) throw new Error('Missing xl/workbook.xml or relationships in XLSX');

  const sheetMatch = [...wbXml.matchAll(/<sheet\b([^>]*)\/>/g)]
    .map((m) => m[1])
    .find((attrs) => /\bname="Rules"/.test(attrs));
  if (!sheetMatch) throw new Error('Worksheet "Rules" not found in workbook');

  const rIdMatch = sheetMatch.match(/\br:id="([^"]+)"/);
  if (!rIdMatch) throw new Error('Missing r:id for Rules worksheet');

  const relMatch = [...relsXml.matchAll(/<Relationship\b([^>]*)\/>/g)]
    .map((m) => m[1])
    .find((attrs) => new RegExp(`\\bId="${rIdMatch[1]}"`).test(attrs));
  if (!relMatch) throw new Error(`Relationship ${rIdMatch[1]} not found`);

  const targetMatch = relMatch.match(/\bTarget="([^"]+)"/);
  const target = targetMatch[1].replace(/^\/+/, '');
  return target.startsWith('xl/') ? target : `xl/${target}`;
}

function toNullableNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? Number(val.toFixed(6)) : null;
  const cleaned = String(val).replace(/,/g, '').trim();
  if (!cleaned) return null;
  if (cleaned.endsWith('%')) {
    const n = Number(cleaned.slice(0, -1));
    return Number.isFinite(n) ? Number((n / 100).toFixed(6)) : null;
  }
  const n = Number(cleaned);
  return Number.isFinite(n) ? Number(n.toFixed(6)) : null;
}

function toNullableString(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === '' ? null : s;
}

export function importTamilNaduWorkbook(xlsxPath = DEFAULT_XLSX, outputPath = OUTPUT_JSON) {
  const buf = fs.readFileSync(xlsxPath);
  const entries = readZipEntries(buf);
  const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml')?.toString('utf8'));
  const rulesPath = findRulesSheetPath(entries);
  const rulesXml = entries.get(rulesPath)?.toString('utf8');
  if (!rulesXml) throw new Error(`Cannot read ${rulesPath} from workbook`);

  const rawRows = parseWorksheetRows(rulesXml, sharedStrings);
  const headerIdx = rawRows.findIndex((row) => row.some((cell) => String(cell ?? '').trim() === 'rule_id'));
  if (headerIdx === -1) throw new Error('Could not locate header row containing "rule_id" in Rules worksheet');

  const headers = rawRows[headerIdx].map((h) => String(h ?? '').trim());
  const col = (name) => headers.indexOf(name);

  const seenRuleIds = new Set();
  const rows = [];

  for (let i = headerIdx + 1; i < rawRows.length; i++) {
    const r = rawRows[i];
    const ruleId = toNullableString(r[col('rule_id')]);
    if (!ruleId) continue;
    if (seenRuleIds.has(ruleId)) {
      throw new Error(`Duplicate rule_id "${ruleId}" in Rules worksheet`);
    }
    seenRuleIds.add(ruleId);

    rows.push({
      source_item: toNullableString(r[col('source_item')]),
      rule_id: ruleId,
      transaction: toNullableString(r[col('transaction')]),
      subtype: toNullableString(r[col('subtype')]),
      condition: toNullableString(r[col('condition')]),
      duty_type: toNullableString(r[col('duty_type')]),
      duty_base: toNullableString(r[col('duty_base')]),
      duty_rate: toNullableNumber(r[col('duty_rate')]),
      duty_fixed_inr: toNullableNumber(r[col('duty_fixed_inr')]),
      duty_cap_inr: toNullableNumber(r[col('duty_cap_inr')]),
      fee_type: toNullableString(r[col('fee_type')]),
      fee_base: toNullableString(r[col('fee_base')]),
      fee_rate: toNullableNumber(r[col('fee_rate')]),
      fee_fixed_inr: toNullableNumber(r[col('fee_fixed_inr')]),
      fee_cap_inr: toNullableNumber(r[col('fee_cap_inr')]),
      interpretation: toNullableString(r[col('interpretation')]),
    });
  }

  let existingSource = {};
  if (fs.existsSync(outputPath)) {
    try {
      existingSource = JSON.parse(fs.readFileSync(outputPath, 'utf8')).source || {};
    } catch {
      existingSource = {};
    }
  }

  const output = {
    source: {
      ...existingSource,
      state: 'Tamil Nadu',
      dataset_type: 'screenshot_estimate',
      label: 'Screenshot-based estimate (effective date unconfirmed)',
      workbook: path.basename(xlsxPath),
      worksheet: 'Rules',
      imported_at: new Date().toISOString(),
    },
    rows,
  };

  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
  return output;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const args = process.argv.slice(2);
  const ifExists = args.includes('--if-exists');
  const fileArg = args.find((a) => !a.startsWith('--'));
  const xlsxPath = fileArg ? path.resolve(fileArg) : DEFAULT_XLSX;

  if (!fs.existsSync(xlsxPath)) {
    if (ifExists) {
      console.log(`[import-tamil-nadu] ${path.basename(xlsxPath)} not present; keeping existing JSON.`);
      process.exit(0);
    }
    console.error(`[import-tamil-nadu] Workbook not found at ${xlsxPath}`);
    process.exit(1);
  }

  const result = importTamilNaduWorkbook(xlsxPath, OUTPUT_JSON);
  console.log(`[import-tamil-nadu] Imported ${result.rows.length} unique rules to ${path.relative(ROOT, OUTPUT_JSON)}`);
}
