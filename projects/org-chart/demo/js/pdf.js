"use strict";

/* Builds a one-page A4 portrait PDF: title, date line, one JPEG and a footer. No library needed. */
function buildPdf({ title, subtitle, footer, jpeg, width, height }) {
  const [pageW, pageH, margin] = [595, 842, 40];
  const encoder = new TextEncoder();
  // The built-in PDF fonts use one byte per character; anything outside Latin-1 becomes "?".
  const hex = text => `<${[...text].map(ch => (ch.codePointAt(0) < 256 ? ch.codePointAt(0) : 63).toString(16).padStart(2, "0")).join("")}>`;
  const line = (font, size, y, grey, text) => `BT /${font} ${size} Tf ${grey} g ${margin} ${y} Td ${hex(text)} Tj ET\n`;

  const scale = Math.min((pageW - margin * 2) / width, (pageH - 190) / height);
  const [w, h] = [width * scale, height * scale];
  const content = line("F2", 18, 780, 0.07, title)
    + line("F1", 10, 762, 0.4, subtitle)
    + `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((pageW - w) / 2).toFixed(2)} ${(738 - h).toFixed(2)} cm /Im1 Do Q\n`
    + `0.85 G 0.5 w ${margin} 52 m ${pageW - margin} 52 l S\n`
    + line("F1", 9, 36, 0.4, footer);

  const parts = [];
  const offsets = [];
  let size = 0;
  const add = chunk => {
    const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    parts.push(bytes);
    size += bytes.length;
  };
  const object = (...chunks) => {
    offsets.push(size);
    add(`${offsets.length} 0 obj\n`);
    chunks.forEach(add);
    add("\nendobj\n");
  };

  add("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << /Im1 7 0 R >> >> >>`);
  object(`<< /Length ${content.length} >>\nstream\n`, content, "endstream");
  object("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  object("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  object(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  const xref = size;
  add(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  add(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return parts;
}

if (typeof module !== "undefined") module.exports = buildPdf;
