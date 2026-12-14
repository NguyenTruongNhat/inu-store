export const roleColumns = ["ID", "Name", "Description"];

export function roleRows(roles) {
  return roles.map(({ roleId, name, description }) => [
    roleId,
    name,
    description ?? "",
  ]);
}

function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, "");
  const field = /(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r\n|[\r\n]|$)/y;
  const records = [];
  let row = [];
  let offset = 0;
  let recordStart = 0;
  while (offset < input.length || row.length) {
    field.lastIndex = offset;
    const match = field.exec(input);
    if (!match) throw new Error(`Invalid CSV in record ${records.length + 1}.`);
    offset = field.lastIndex;
    row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] !== ",") {
      records.push(offset - match[3].length === recordStart ? null : row);
      if (records.length > 1001) {
        throw new Error("Use a CSV with up to 1,000 records after the header.");
      }
      row = [];
      recordStart = offset;
    }
  }
  return records;
}

export function previewRoleCsv(text, existingNames, isReserved) {
  const [header, ...records] = parseCsv(text);
  const columns = header?.map((name) => name.trim().toLowerCase()) ?? [];
  const nameIndex = columns.indexOf("name");
  const descriptionIndex = columns.indexOf("description");
  if (
    nameIndex === -1 ||
    columns.some((column) => !["id", "name", "description"].includes(column)) ||
    new Set(columns).size !== columns.length
  ) {
    throw new Error(
      "Use a Name column with optional Description and ID columns.",
    );
  }

  const known = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  const seen = new Set();
  return records.flatMap((cells, index) => {
    if (cells === null) return [];
    const name = cells[nameIndex]?.trim() ?? "";
    const normalized = name.toLowerCase();
    const errors = [];
    if (cells.length !== columns.length)
      errors.push("Unexpected column count.");
    if (!name) errors.push("Name is required.");
    if (name.length > 256) errors.push("Name must be at most 256 characters.");
    if (known.has(normalized) || isReserved(name)) {
      errors.push("Name already exists or is reserved.");
    }
    if (seen.has(normalized)) errors.push("Duplicate name in this file.");
    if (name) seen.add(normalized);
    return [
      {
        record: index + 2,
        name,
        description: cells[descriptionIndex] ?? "",
        errors,
      },
    ];
  });
}

export function printRoles(roles) {
  const popup = window.open("", "_blank", "popup");
  if (!popup) return false;
  popup.opener = null;
  const doc = popup.document;
  doc.title = "INuStore Roles";
  doc.documentElement.lang = "en";
  const style = doc.createElement("style");
  style.textContent = `
    @page { margin: 16mm; }
    body { font: 14px system-ui, sans-serif; color: #18181b; }
    table { width: 100%; border-collapse: collapse; }
    tr { break-inside: avoid; }
    th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left;
      overflow-wrap: anywhere; white-space: pre-wrap; }
    @media print { button { display: none; } }
  `;
  doc.head.append(style);
  const button = doc.createElement("button");
  button.textContent = "Print / Save as PDF";
  button.addEventListener("click", () => popup.print());
  const heading = doc.createElement("h1");
  heading.textContent = "INuStore Roles";
  const table = doc.createElement("table");
  const header = table.createTHead().insertRow();
  for (const column of roleColumns) {
    const cell = doc.createElement("th");
    cell.scope = "col";
    cell.textContent = column;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const values of roleRows(roles)) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  doc.body.append(button, heading, table);
  popup.focus();
  popup.print();
  return true;
}
