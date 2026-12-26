import { downloadCsv } from "./download.js";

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
