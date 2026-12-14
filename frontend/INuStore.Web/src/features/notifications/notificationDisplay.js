const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatNotificationDate(value) {
  return value ? dateTime.format(new Date(value)) : "—";
}
