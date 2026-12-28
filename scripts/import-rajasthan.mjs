import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DEFAULT_XLSX = path.join(ROOT, 'Rajasthan_Stamp_Duty.xlsx');
const OUTPUT_JSON = path.join(ROOT, 'src', 'data', 'rajasthan_schedule.json');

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
  const cleaned = String(val).replace(/,/g, '').replace(/\/-/g, '').trim();
  if (!cleaned || cleaned === '-') return null;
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

export function importRajasthanWorkbook(xlsxPath = DEFAULT_XLSX, outputPath = OUTPUT_JSON) {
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

  const buyerPath = findSheetPath(entries, 'Buyer categories');
  const buyerRows = parseWorksheetRows(entries.get(buyerPath).toString('utf8'), sharedStrings);
  const buyer_categories = buyerRows.slice(1).filter((r) => r[0]).map((r) => ({
    category: toStr(r[0]),
    rate: toNum(r[1]),
    notification: toStr(r[2]),
    condition: toStr(r[3]),
  }));

  const docPath = findSheetPath(entries, 'Document master');
  const docRows = parseWorksheetRows(entries.get(docPath).toString('utf8'), sharedStrings);
  let currentDocHeading = null;
  let currentMainHead = null;
  let currentCategory = null;
  const document_master = docRows.slice(1).filter((r) => r[0]).map((r) => {
    const entryType = toStr(r[19]);
    const docCategory = toStr(r[4]);
    const subtype = toStr(r[5]);
    const mainHead = toNum(r[3]);
    if (mainHead !== null && mainHead !== currentMainHead) {
      currentMainHead = mainHead;
      currentDocHeading = null;
    }
    if (docCategory && docCategory !== currentCategory) {
      currentCategory = docCategory;
      currentDocHeading = null;
    }
    if (entryType === 'Section heading') {
      currentDocHeading = subtype;
    }
    return {
      id: toStr(r[0]),
      pdf_page: toNum(r[1]),
      serial: toNum(r[2]),
      main_head: mainHead,
      document_category: docCategory,
      section_heading: entryType === 'Section heading' ? null : currentDocHeading,
      document_subtype: subtype,
      article: toStr(r[6]),
      sd_as_published: toStr(r[7]),
      sd_after_rebate: toStr(r[8]),
      sd_notification: toStr(r[9]),
      rf_as_published: toStr(r[10]),
      rf_after_rebate: toStr(r[11]),
      rf_notification: toStr(r[12]),
      scanning_fee_inr: toNum(r[13]),
      property_detail: toStr(r[14]),
      book: toStr(r[15]),
      category_applies: toStr(r[16]),
      inspection: toStr(r[17]),
      remark: toStr(r[18]),
      entry_type: entryType,
    };
  });

  const miscPath = findSheetPath(entries, 'Misc fees master');
  const miscRows = parseWorksheetRows(entries.get(miscPath).toString('utf8'), sharedStrings);
  let currentMiscHeading = null;
  const misc_fees_master = miscRows.slice(1).filter((r) => r[0]).map((r) => {
    const entryType = toStr(r[17]);
    const subtype = toStr(r[5]);
    if (entryType === 'Section heading') {
      currentMiscHeading = subtype;
    }
    return {
      id: toStr(r[0]),
      pdf_page: toNum(r[1]),
      serial: toNum(r[2]),
      main_head: toNum(r[3]),
      document_category: toStr(r[4]),
      section_heading: entryType === 'Section heading' ? null : currentMiscHeading,
      document_subtype: subtype,
      article: toStr(r[6]),
      sd_as_published: toStr(r[7]),
      sd_after_rebate: toStr(r[8]),
      sd_notification: toStr(r[9]),
      rf_as_published: toStr(r[10]),
      rf_after_rebate: toStr(r[11]),
      rf_notification: toStr(r[12]),
      property_detail: toStr(r[13]),
      book: toStr(r[14]),
      category_applies: toStr(r[15]),
      remark: toStr(r[16]),
      entry_type: entryType,
    };
  });

  const compPath = findSheetPath(entries, 'Components');
  const compRows = parseWorksheetRows(entries.get(compPath).toString('utf8'), sharedStrings);
  const components_by_id = {};
  for (const r of compRows.slice(1)) {
    const id = toStr(r[0]);
    if (!id) continue;
    if (!components_by_id[id]) components_by_id[id] = {};
    const compName = toStr(r[2]);
    components_by_id[id][compName] = {
      pdf_page: toNum(r[1]),
      published_text: toStr(r[3]),
      amount_format: toStr(r[4]),
      rate: toNum(r[5]),
      fixed_inr: toNum(r[6]),
      cap_inr: toNum(r[7]),
      basis_text: toStr(r[8]),
    };
  }

  const inspPath = findSheetPath(entries, 'Inspections');
  const inspRows = parseWorksheetRows(entries.get(inspPath).toString('utf8'), sharedStrings);
  const inspections = inspRows.slice(1).filter((r) => r[0]).map((r) => ({
    rule: toStr(r[0]),
    status: toStr(r[1]),
    scope: toStr(r[2]),
  }));

  const exPath = findSheetPath(entries, 'Example estimates');
  const exRows = parseWorksheetRows(entries.get(exPath).toString('utf8'), sharedStrings);
  const example_estimates = exRows.slice(1).filter((r) => r[0]).map((r) => ({
    id: toStr(r[0]),
    scenario: toStr(r[1]),
    market_value_inr: toNum(r[2]),
    sd_inr: toNum(r[3]),
    surcharge_inr: toNum(r[4]),
    rf_inr: toNum(r[5]),
    csi_inr: toNum(r[6]),
    total_inr: toNum(r[7]),
  }));

  const output = {
    source: {
      ...existing.source,
      workbook: path.basename(xlsxPath),
      applicable_on: '1 May 2024',
      source_pdf: start_here['Source PDF'] || 'https://rajnivesh.rajasthan.gov.in/Uploads/3fc839e7-2e7f-44c0-8e19-9c539e5b7f7b.pdf',
      imported_at: new Date().toISOString(),
    },
    start_here,
    buyer_categories,
    document_master,
    misc_fees_master,
    components_by_id,
    inspections,
    example_estimates,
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
      console.log(`[import-rajasthan] ${path.basename(xlsxPath)} not present; keeping existing JSON.`);
      process.exit(0);
    }
    console.error(`[import-rajasthan] Workbook not found at ${xlsxPath}`);
    process.exit(1);
  }

  const result = importRajasthanWorkbook(xlsxPath, OUTPUT_JSON);
  console.log(`[import-rajasthan] Imported ${result.document_master.length} docs, ${result.misc_fees_master.length} misc, ${Object.keys(result.components_by_id).length} component sets, ${result.example_estimates.length} examples to ${path.relative(ROOT, OUTPUT_JSON)}`);
}
