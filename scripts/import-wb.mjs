import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_XLSX = path.join(ROOT, 'West_Bengal_Stamp_Duty.xlsx');
const OUTPUT_JSON = path.join(ROOT, 'src', 'data', 'wb_schedule.json');

function readZipEntries(buffer) {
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
  for (const m of xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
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
  for (const rm of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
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
          if (cellType === 's') value = sharedStrings[Number(rawVal)] ?? '';
          else if (cellType === 'b') value = rawVal === '1';
          else if (cellType === 'str' || cellType === 'e') value = rawVal;
          else {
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

function findSheetPath(entries, sheetName) {
  const wbXml = entries.get('xl/workbook.xml')?.toString('utf8');
  const relsXml = entries.get('xl/_rels/workbook.xml.rels')?.toString('utf8');
  if (!wbXml || !relsXml) return null;

  const sheetMatch = [...wbXml.matchAll(/<sheet\b([^>]*)\/>/g)]
    .map((m) => m[1])
    .find((attrs) => new RegExp(`\\bname="${sheetName}"`).test(attrs));
  if (!sheetMatch) return null;

  const rIdMatch = sheetMatch.match(/\br:id="([^"]+)"/);
  if (!rIdMatch) return null;

  const relMatch = [...relsXml.matchAll(/<Relationship\b([^>]*)\/>/g)]
    .map((m) => m[1])
    .find((attrs) => new RegExp(`\\bId="${rIdMatch[1]}"`).test(attrs));
  if (!relMatch) return null;

  const target = relMatch.match(/\bTarget="([^"]+)"/)[1].replace(/^\/+/, '');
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

export function importWBWorkbook(xlsxPath = DEFAULT_XLSX, outputPath = OUTPUT_JSON) {
  const buf = fs.readFileSync(xlsxPath);
  const entries = readZipEntries(buf);
  const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml')?.toString('utf8'));
  const existing = fs.existsSync(outputPath) ? JSON.parse(fs.readFileSync(outputPath, 'utf8')) : { source: {} };

  const rulesPath = findSheetPath(entries, 'Rules');
  if (!rulesPath || !entries.has(rulesPath)) throw new Error('Worksheet "Rules" not found');
  const rawRules = parseWorksheetRows(entries.get(rulesPath).toString('utf8'), sharedStrings);
  const headerIdx = rawRules.findIndex((r) => r.some((c) => String(c ?? '').trim() === 'rule_id'));
  if (headerIdx === -1) throw new Error('Header row with "rule_id" not found in Rules worksheet');

  const headers = rawRules[headerIdx].map((h) => String(h ?? '').trim());
  const col = (name) => headers.indexOf(name);
  const seen = new Set();
  const rules = [];

  for (let i = headerIdx + 1; i < rawRules.length; i++) {
    const r = rawRules[i];
    const ruleId = toNullableString(r[col('rule_id')]);
    if (!ruleId) continue;
    if (seen.has(ruleId)) throw new Error(`Duplicate rule_id "${ruleId}"`);
    seen.add(ruleId);

    rules.push({
      rule_id: ruleId,
      item: toNullableNumber(r[col('item')]),
      instrument: toNullableString(r[col('instrument')]),
      article: toNullableString(r[col('article')]),
      eligibility: toNullableString(r[col('eligibility')]),
      duty_basis: toNullableString(r[col('duty_basis')]),
      duty_method: toNullableString(r[col('duty_method')]),
      duty_rate: toNullableNumber(r[col('duty_rate')]),
      duty_fixed_inr: toNullableNumber(r[col('duty_fixed_inr')]),
      duty_cap_inr: toNullableNumber(r[col('duty_cap_inr')]),
      step_size_inr: toNullableNumber(r[col('step_size_inr')]),
      duty_per_step_inr: toNullableNumber(r[col('duty_per_step_inr')]),
      lower_exclusive_inr: toNullableNumber(r[col('lower_exclusive_inr')]),
      upper_inclusive_inr: toNullableNumber(r[col('upper_inclusive_inr')]),
      duty_details: toNullableString(r[col('duty_details')]),
      fee_method: toNullableString(r[col('fee_method')]),
      fee_basis: toNullableString(r[col('fee_basis')]),
      fee_rate: toNullableNumber(r[col('fee_rate')]),
      fee_fixed_inr: toNullableNumber(r[col('fee_fixed_inr')]),
      fee_min_inr: toNullableNumber(r[col('fee_min_inr')]),
      fee_cap_inr: toNullableNumber(r[col('fee_cap_inr')]),
      registration_details: toNullableString(r[col('registration_details')]),
      capture: toNullableString(r[col('capture')]),
      additional_official_source: toNullableString(r[col('additional_official_source')]),
      conditions_and_exceptions: toNullableString(r[col('conditions_and_exceptions')]),
    });
  }

  let userCharge = existing.user_charge;
  const ucPath = findSheetPath(entries, 'User charge');
  if (ucPath && entries.has(ucPath)) {
    const ucRows = parseWorksheetRows(entries.get(ucPath).toString('utf8'), sharedStrings);
    if (ucRows[1]) {
      userCharge = {
        charge: toNullableString(ucRows[1][0]),
        base_inr: toNullableNumber(ucRows[1][1]),
        included_pages: toNullableNumber(ucRows[1][2]),
        extra_page_inr: toNullableNumber(ucRows[1][3]),
        source: toNullableString(ucRows[1][5]),
      };
    }
  }

  let expectedExamples = existing.expected_examples || [];
  const exPath = findSheetPath(entries, 'Expected examples');
  if (exPath && entries.has(exPath)) {
    const exRows = parseWorksheetRows(entries.get(exPath).toString('utf8'), sharedStrings);
    expectedExamples = exRows.slice(1).filter((r) => r[0] !== undefined).map((r) => ({
      document: toNullableString(r[0]),
      inputs: toNullableString(r[1]),
      stamp_duty: toNullableNumber(r[2]),
      registration_fee: toNullableNumber(r[3]),
      total: toNullableNumber(r[4]),
    }));
  }

  const output = {
    source: {
      ...existing.source,
      workbook: path.basename(xlsxPath),
      imported_at: new Date().toISOString(),
    },
    user_charge: userCharge,
    rules,
    expected_examples: expectedExamples,
    conveyance_history: existing.conveyance_history || [],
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
      console.log(`[import-wb] ${path.basename(xlsxPath)} not present; keeping existing JSON.`);
      process.exit(0);
    }
    console.error(`[import-wb] Workbook not found at ${xlsxPath}`);
    process.exit(1);
  }

  const result = importWBWorkbook(xlsxPath, OUTPUT_JSON);
  console.log(`[import-wb] Imported ${result.rules.length} rules to ${path.relative(ROOT, OUTPUT_JSON)}`);
}
