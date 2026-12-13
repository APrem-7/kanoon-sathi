import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_XLSX = path.join(ROOT, 'Uttarakhand_Stamp_Duty.xlsx');
const OUTPUT_JSON = path.join(ROOT, 'src', 'data', 'uttarakhand_schedule.json');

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

function toNum(val) {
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

function toStr(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s === '' ? null : s;
}

export function importUttarakhandWorkbook(xlsxPath = DEFAULT_XLSX, outputPath = OUTPUT_JSON) {
  const buf = fs.readFileSync(xlsxPath);
  const entries = readZipEntries(buf);
  const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml')?.toString('utf8'));
  const existing = fs.existsSync(outputPath) ? JSON.parse(fs.readFileSync(outputPath, 'utf8')) : { source: {} };

  const startPath = findSheetPath(entries, 'Start here');
  const startRows = parseWorksheetRows(entries.get(startPath).toString('utf8'), sharedStrings);
  const start_here = {};
  for (const r of startRows.slice(1)) {
    if (r[0]) start_here[toStr(r[0])] = toStr(r[1]);
  }

  const rulesPath = findSheetPath(entries, 'Rules');
  const ruleRows = parseWorksheetRows(entries.get(rulesPath).toString('utf8'), sharedStrings);
  const rules = ruleRows.slice(1).filter((r) => r[1]).map((r) => ({
    item: toNum(r[0]),
    rule_id: toStr(r[1]),
    case: toStr(r[2]),
    duty_basis: toStr(r[3]),
    rate: toNum(r[4]),
    fixed_duty_inr: toNum(r[5]),
    duty_cap_inr: toNum(r[6]),
    duty_calculation: toStr(r[7]),
    registration_fee: toStr(r[8]),
    eligibility_notes: toStr(r[9]),
    additional_source: toStr(r[10]),
  }));

  const pubPath = findSheetPath(entries, 'Published schedule');
  const pubRows = parseWorksheetRows(entries.get(pubPath).toString('utf8'), sharedStrings);
  const groupedPub = new Map();
  for (const r of pubRows.slice(1)) {
    const item = toNum(r[0]);
    if (!item) continue;
    if (!groupedPub.has(item)) groupedPub.set(item, []);
    groupedPub.get(item).push({
      item,
      pdf_page: toStr(r[1]),
      document_or_service: toStr(r[2]),
      part: toNum(r[3]) ?? 1,
      stamp_duty_text: toStr(r[4]),
      registration_fee_text: toStr(r[5]),
      rebate_text: toStr(r[6]),
    });
  }
  const published_schedule = [...groupedPub.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([item, parts]) => {
      parts.sort((a, b) => a.part - b.part);
      return {
        item,
        kind: item <= 43 ? 'instrument' : 'service',
        pdf_page: parts[0].pdf_page,
        document_or_service: parts[0].document_or_service.replace(/\s+/g, ' ').trim(),
        stamp_duty_published: parts.map((p) => p.stamp_duty_text).filter(Boolean).join(' '),
        registration_fee_published: parts.map((p) => p.registration_fee_text).filter(Boolean).join(' '),
        rebate_published: parts.map((p) => p.rebate_text).filter(Boolean).join(' '),
      };
    });

  const exPath = findSheetPath(entries, 'Examples');
  const exRows = parseWorksheetRows(entries.get(exPath).toString('utf8'), sharedStrings);
  const examples = exRows.slice(1).filter((r) => r[0]).map((r) => ({
    case: toStr(r[0]),
    chargeable_amount_inr: toNum(r[1]),
    stamp_duty_inr: toNum(r[2]),
    registration_fee_inr: toNum(r[3]),
    sum_inr: toNum(r[4]),
  }));

  const noticePath = findSheetPath(entries, 'Notice index');
  const noticeRows = parseWorksheetRows(entries.get(noticePath).toString('utf8'), sharedStrings);
  const notice_index = noticeRows.slice(1).filter((r) => r[0]).map((r) => ({
    dept_index: toStr(r[0]),
    subject: toStr(r[1]),
    date_listed: toStr(r[2]),
    url: toStr(r[3]),
  }));

  const srcPath = findSheetPath(entries, 'Sources');
  const srcRows = parseWorksheetRows(entries.get(srcPath).toString('utf8'), sharedStrings);
  const sources = srcRows.slice(1).filter((r) => r[0]).map((r) => ({
    source: toStr(r[0]),
    url: toStr(r[1]),
    purpose: toStr(r[2]),
  }));

  const output = {
    source: {
      ...existing.source,
      workbook: path.basename(xlsxPath),
      imported_at: new Date().toISOString(),
    },
    start_here,
    rules,
    published_schedule,
    examples,
    notice_index,
    sources,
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
      console.log(`[import-uttarakhand] ${path.basename(xlsxPath)} not present; keeping existing JSON.`);
      process.exit(0);
    }
    console.error(`[import-uttarakhand] Workbook not found at ${xlsxPath}`);
    process.exit(1);
  }

  const result = importUttarakhandWorkbook(xlsxPath, OUTPUT_JSON);
  console.log(`[import-uttarakhand] Imported ${result.published_schedule.length} items, ${result.rules.length} rules, ${result.examples.length} examples to ${path.relative(ROOT, OUTPUT_JSON)}`);
}
