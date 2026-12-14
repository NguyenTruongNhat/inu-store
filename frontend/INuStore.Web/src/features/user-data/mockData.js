import { z } from "zod";

export const timeZone = "Asia/Bangkok";
const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function reportDay(timestamp) {
  const parts = Object.fromEntries(
    dateFormat
      .formatToParts(new Date(timestamp))
      .map(({ type, value }) => [type, value]),
  );
  return [parts.year, parts.month, parts.day].join("-");
}

export const seedUsers = [
  "alex.morgan",
  "bao.tran",
  "casey.lee",
  "dana.nguyen",
  "eli.chen",
  "finley.kim",
  "gia.pham",
  "harper.lo",
  "ivy.vo",
  "jordan.le",
  "kai.park",
  "linh.do",
  "minh.bui",
  "noah.tan",
  "olivia.ho",
  "quinn.lam",
  "riley.phan",
  "sam.wong",
].map((userName, index) => ({
  userId: index + 1,
  userName,
  email: userName + "@example.com",
  createdAtUtc: new Date(Date.now() - (index + 1) * 86400000).toISOString(),
}));

const sampleRows = [
  [" nora.tran ", "nora.tran@example.com"],
  ["", "missing-name@example.com"],
  ["leo.nguyen", "invalid-email"],
  [" ALEX.MORGAN ", "new.address@example.com"],
  ["an.vo", " BAO.TRAN@example.com "],
  ["NORA.TRAN", "another.address@example.com"],
  ["maya.le", "maya.le@example.com"],
];

const rowSchema = z.object({
  userName: z
    .string()
    .min(3, "Enter at least 3 characters.")
    .max(50, "Enter at most 50 characters.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, digits, dots, underscores or hyphens.",
    ),
  email: z
    .string()
    .min(1, "Enter an email address.")
    .max(254, "Enter at most 254 characters.")
    .email("Enter a valid email address."),
});
const fieldLabels = { userName: "Username", email: "Email" };

export function validateSample(users) {
  const names = new Set(users.map(({ userName }) => userName.toLowerCase()));
  const emails = new Set(users.map(({ email }) => email.toLowerCase()));

  return sampleRows.map(([rawName, rawEmail], index) => {
    const userName = rawName.trim();
    const email = rawEmail.trim();
    const nameKey = userName.toLowerCase();
    const emailKey = email.toLowerCase();
    const result = rowSchema.safeParse({ userName, email });
    const errors = new Map();
    for (const issue of result.error?.issues ?? []) {
      const field = fieldLabels[issue.path[0]];
      if (!errors.has(field)) errors.set(field, issue.message);
    }
    if (names.has(nameKey)) errors.set("Username", "Duplicate username.");
    if (emails.has(emailKey)) errors.set("Email", "Duplicate email.");
    if (!errors.size) {
      names.add(nameKey);
      emails.add(emailKey);
    }
    return { row: index + 2, userName, email, errors: [...errors] };
  });
}

function encodeCell(value) {
  const text = String(value);
  const safeText = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safeText.replaceAll('"', '""') + '"';
}

export function downloadCsv(fileName, columns, rows) {
  const csv = [columns, ...rows]
    .map((row) => row.map(encodeCell).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadUsers(fileName, users) {
  downloadCsv(
    fileName,
    ["ID", "Username", "Email", "Created at (UTC)"],
    users.map(({ userId, userName, email, createdAtUtc }) => [
      userId,
      userName,
      email,
      createdAtUtc,
    ]),
  );
}
