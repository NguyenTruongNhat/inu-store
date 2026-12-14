function encodeCell(value) {
  const text = String(value);
  const safeText = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safeText.replaceAll('"', '""') + '"';
}

export function downloadCsv(fileName, columns, rows) {
  const csv = [columns, ...rows]
    .map((row) => row.map(encodeCell).join(","))
    .join("\r\n");
  downloadBlob(
    fileName,
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
}

export function downloadBlob(fileName, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
