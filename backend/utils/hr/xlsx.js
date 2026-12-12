// Minimal .xlsx writer (one sheet) so reports open natively in Excel without extra dependencies.
const zlib = require('zlib');

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc32 = (buffer) => {
    let c = 0xffffffff;
    for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
};

/** Zip a list of [name, text] entries (deflated). */
function zip(entries) {
    const parts = [];
    const directory = [];
    let offset = 0;
    for (const [name, text] of entries) {
        const file = Buffer.from(name);
        const raw = Buffer.from(text);
        const data = zlib.deflateRawSync(raw);
        const meta = Buffer.alloc(12);
        meta.writeUInt32LE(crc32(raw), 0);
        meta.writeUInt32LE(data.length, 4);
        meta.writeUInt32LE(raw.length, 8);
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(20, 4);
        local.writeUInt16LE(8, 8);
        local.writeUInt16LE(0x21, 12); // 1980-01-01
        meta.copy(local, 14);
        local.writeUInt16LE(file.length, 26);
        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(20, 4);
        central.writeUInt16LE(20, 6);
        central.writeUInt16LE(8, 10);
        central.writeUInt16LE(0x21, 14);
        meta.copy(central, 16);
        central.writeUInt16LE(file.length, 28);
        central.writeUInt32LE(offset, 42);
        directory.push(central, file);
        parts.push(local, file, data);
        offset += local.length + file.length + data.length;
    }
    const size = directory.reduce((sum, b) => sum + b.length, 0);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(entries.length, 8);
    end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(size, 12);
    end.writeUInt32LE(offset, 16);
    return Buffer.concat([...parts, ...directory, end]);
}

const escapeXml = (value) =>
    String(value)
        // Characters XML 1.0 does not allow would make Excel reject the whole file.
        .replace(/[^\t\n\r\x20-퟿-�]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const columnName = (index) => {
    let n = index + 1;
    let name = '';
    while (n > 0) {
        name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
        n = Math.floor((n - 1) / 26);
    }
    return name;
};

/**
 * columns: { key, label, align?, format? }. Right-aligned and numeric values become
 * numbers; everything else is stored as text, so no cell is ever run as a formula.
 */
function toXlsx({ sheet = 'Report', columns, rows }) {
    const cell = (ref, value, column, style = '') => {
        if (value === null || value === undefined || value === '') return '';
        const numeric = typeof value === 'number' || (column?.align === 'right' && /^-?\d+(\.\d+)?$/.test(String(value)));
        if (numeric && Number.isFinite(Number(value))) return `<c r="${ref}"${style}><v>${Number(value)}</v></c>`;
        return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
    };
    const header = columns.map((c, i) => cell(`${columnName(i)}1`, c.label, null, ' s="1"')).join('');
    const body = rows
        .map((row, r) => {
            const cells = columns
                .map((c, i) => cell(`${columnName(i)}${r + 2}`, typeof c.format === 'function' ? c.format(row[c.key], row) : row[c.key], c))
                .join('');
            return `<row r="${r + 2}">${cells}</row>`;
        })
        .join('');
    const widths = columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(10, Math.round((c.width || 80) / 6))}" customWidth="1"/>`).join('');
    const sheetName = escapeXml(String(sheet).replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31) || 'Report');
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

    return zip([
        ['[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`],
        ['_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
        ['xl/workbook.xml', `${xml}<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
        ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
        ['xl/styles.xml', `${xml}<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
        ['xl/worksheets/sheet1.xml', `${xml}<worksheet xmlns="${main}"><cols>${widths}</cols><sheetData><row r="1">${header}</row>${body}</sheetData></worksheet>`],
    ]);
}

module.exports = { toXlsx };
