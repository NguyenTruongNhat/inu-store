export const events = [
  {
    id: "orbit",
    name: "Quỹ Đạo Âm Thanh",
    category: "Âm nhạc",
    date: "Thứ bảy, 17/04/2027 · 19:30",
    venue: "Nhà hát Hạ Lam",
    city: "TP. Hồ Chí Minh",
    basePrice: 350000,
  },
  {
    id: "jazz",
    name: "Jazz Sau Hoàng Hôn",
    category: "Jazz",
    date: "Chủ nhật, 25/04/2027 · 20:00",
    venue: "Phòng hòa nhạc Bến Gió",
    city: "TP. Hồ Chí Minh",
    basePrice: 280000,
  },
  {
    id: "stage",
    name: "Một Tối Ở Sân Khấu",
    category: "Kịch",
    date: "Thứ bảy, 08/05/2027 · 19:00",
    venue: "Sân khấu Mộc",
    city: "Hà Nội",
    basePrice: 220000,
  },
];

export const seatRows = ["A", "B", "C", "D"].map((row) => ({
  row,
  seats: Array.from({ length: 8 }, (_, index) => `${row}${index + 9}`),
}));

export const initiallySoldSeats = ["A10", "B13", "C15"];

export function getSeatPrice(event, seat) {
  return event.basePrice + (seat.startsWith("A") ? 100000 : 0);
}
