/**
 * Minimal dependency-free PDF writer (A4, Helvetica) used for payslips and
 * HR report exports. Supports text, lines and filled rectangles.
 */

const PAGE_W = 595.28;
const PAGE_H = 841.89;

const clean = (s) =>
    String(s ?? '')
        .replace(/[–—]/g, '-')
        .replace(/[‘’]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/•/g, '*')
        .replace(/[^\x20-\x7e]/g, '?')
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');

// Approximate Helvetica advance widths (per 1000 units) for alignment.
const widthOf = (text, size, bold) => {
    let w = 0;
    for (const ch of String(text ?? '')) {
        if ('il.,:;|!\'`'.includes(ch)) w += 250;
        else if ('fjrtI( )[]-'.includes(ch)) w += 333;
        else if ('mwMW'.includes(ch)) w += 833;
        else if (ch >= 'A' && ch <= 'Z') w += 667;
        else if (ch >= '0' && ch <= '9') w += 556;
        else w += 520;
    }
    return (w * size * (bold ? 1.05 : 1)) / 1000;
};

class PdfDoc {
    constructor() {
        this.pages = [];
        this.addPage();
    }

    addPage() {
        this.ops = [];
        this.pages.push(this.ops);
        return this;
    }

    /** y is measured from the top of the page. */
    text(x, y, str, { size = 10, bold = false, align = 'left', color = [0.06, 0.09, 0.16] } = {}) {
        let tx = x;
        if (align === 'right') tx = x - widthOf(str, size, bold);
        if (align === 'center') tx = x - widthOf(str, size, bold) / 2;
        this.ops.push(
            `${color.join(' ')} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${tx.toFixed(2)} ${(PAGE_H - y).toFixed(2)} Td (${clean(str)}) Tj ET`
        );
        return this;
    }

    line(x1, y1, x2, y2, { width = 0.5, color = [0.8, 0.83, 0.87] } = {}) {
        this.ops.push(`${color.join(' ')} RG ${width} w ${x1} ${PAGE_H - y1} m ${x2} ${PAGE_H - y2} l S`);
        return this;
    }

    rect(x, y, w, h, color = [0.12, 0.23, 0.37]) {
        this.ops.push(`${color.join(' ')} rg ${x} ${(PAGE_H - y - h).toFixed(2)} ${w} ${h} re f`);
        return this;
    }

    toBuffer() {
        const objects = [];
        const add = (body) => {
            objects.push(body);
            return objects.length;
        };
        const catalogId = add(null);
        const pagesId = add(null);
        const fontRegular = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        const fontBold = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        const pageIds = this.pages.map((ops) => {
            const stream = ops.join('\n');
            const contentId = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
            return add(
                `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
                    `/Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentId} 0 R >>`
            );
        });
        objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
        objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

        let out = '%PDF-1.4\n';
        const offsets = [];
        objects.forEach((body, i) => {
            offsets.push(Buffer.byteLength(out, 'latin1'));
            out += `${i + 1} 0 obj\n${body}\nendobj\n`;
        });
        const xref = Buffer.byteLength(out, 'latin1');
        out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
        offsets.forEach((o) => {
            out += `${String(o).padStart(10, '0')} 00000 n \n`;
        });
        out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
        return Buffer.from(out, 'latin1');
    }
}

const NAVY = [0.12, 0.23, 0.37];
const ORANGE = [0.94, 0.49, 0.13];
const MUTED = [0.4, 0.45, 0.53];

function header(doc, { title, subtitle, organisation }) {
    doc.rect(0, 0, PAGE_W, 64, NAVY);
    doc.rect(0, 64, PAGE_W, 3, ORANGE);
    doc.text(40, 30, organisation || 'HooyRent', { size: 15, bold: true, color: [1, 1, 1] });
    doc.text(40, 48, subtitle || '', { size: 9, color: [0.85, 0.88, 0.93] });
    doc.text(PAGE_W - 40, 38, title, { size: 13, bold: true, color: [1, 1, 1], align: 'right' });
}

/** Tabular report with automatic page breaks. columns: [{ label, key, width, align }] */
function tablePdf({ title, subtitle, organisation, columns, rows, footer }) {
    const doc = new PdfDoc();
    const left = 40;
    const totalWidth = columns.reduce((s, c) => s + (c.width || 80), 0);
    const scale = Math.min(1, (PAGE_W - 80) / totalWidth);
    const cols = columns.map((c) => ({ ...c, w: (c.width || 80) * scale }));

    const drawHead = (y) => {
        doc.rect(left, y - 12, PAGE_W - 80, 18, [0.94, 0.95, 0.97]);
        let x = left + 4;
        cols.forEach((c) => {
            doc.text(c.align === 'right' ? x + c.w - 8 : x, y, c.label, { size: 8, bold: true, align: c.align === 'right' ? 'right' : 'left' });
            x += c.w;
        });
        return y + 18;
    };

    header(doc, { title, subtitle, organisation });
    let y = drawHead(92);
    const fit = (value, width, size) => {
        let s = String(value ?? '');
        while (s.length > 3 && widthOf(s, size) > width - 8) s = s.slice(0, -3) + '..';
        return s;
    };
    rows.forEach((row) => {
        if (y > PAGE_H - 50) {
            doc.addPage();
            header(doc, { title, subtitle, organisation });
            y = drawHead(92);
        }
        let x = left + 4;
        cols.forEach((c) => {
            const value = typeof c.format === 'function' ? c.format(row[c.key], row) : row[c.key];
            doc.text(c.align === 'right' ? x + c.w - 8 : x, y, fit(value, c.w, 8), { size: 8, align: c.align === 'right' ? 'right' : 'left' });
            x += c.w;
        });
        doc.line(left, y + 5, PAGE_W - 40, y + 5, { width: 0.3 });
        y += 15;
    });
    if (!rows.length) doc.text(left, y + 4, 'No records for the selected filters.', { size: 9, color: MUTED });
    doc.pages.forEach((ops, i) => {
        doc.ops = ops;
        doc.text(left, PAGE_H - 24, footer || `Generated ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, { size: 7, color: MUTED });
        doc.text(PAGE_W - 40, PAGE_H - 24, `Page ${i + 1} of ${doc.pages.length}`, { size: 7, color: MUTED, align: 'right' });
    });
    return doc.toBuffer();
}

module.exports = { PdfDoc, tablePdf, header, PAGE_W, PAGE_H, NAVY, ORANGE, MUTED, widthOf };
