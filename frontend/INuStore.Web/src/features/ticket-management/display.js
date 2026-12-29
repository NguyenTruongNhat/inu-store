export const sampleDataNote =
  "Sample data. Changes are lost when you reload the page.";

const currencyFormat = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 2,
});
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatPrice(price) {
  return currencyFormat.format(price);
}

export function formatDate(timestamp) {
  return dateFormat.format(new Date(timestamp));
}
