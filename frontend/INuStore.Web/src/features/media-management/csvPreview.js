export function parseCsvPreview(text) {
  const csv = text.replace(/^\uFEFF/, "");
  const field = /(?:"((?:""|[^"])*)"|([^",\r\n]*))([,\r\n]|$)/y;
  const rows = [];
  let position = 0;
  let columnsTruncated = false;

  // Keep the header and up to 100 data rows.
  while (position < csv.length && rows.length <= 100) {
    const row = [];
    let separator;
    do {
      field.lastIndex = position;
      const match = field.exec(csv);
      if (!match) throw new Error("This file contains invalid CSV data.");
      if (row.length < 100) {
        row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
      } else {
        columnsTruncated = true;
      }
      separator = match[3];
      position = field.lastIndex;
    } while (separator === ",");

    if (separator === "\r" && csv[position] === "\n") position++;
    rows.push(row);
  }

  return { rows, truncated: position < csv.length || columnsTruncated };
}
