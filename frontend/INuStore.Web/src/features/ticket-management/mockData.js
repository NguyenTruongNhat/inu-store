// In-memory sample data. Reloading the page restores it.
const minute = 60_000;
const day = 24 * 60 * minute;
const now = Date.now();

function fromNow(milliseconds) {
  return new Date(now + milliseconds).toISOString();
}

export const performers = [
  { id: 1, name: "Ban nhạc Quỹ Đạo" },
  { id: 2, name: "Trần Minh Khuê Quartet" },
  { id: 3, name: "Kịch đoàn Bến Gió" },
  { id: 4, name: "Lê Hoàng Vy" },
  { id: 5, name: "Nhóm hài Tiếng Cười Phố" },
];

export const venues = [
  {
    id: 1,
    name: "Nhà hát Hạ Lam",
    city: "TP. Hồ Chí Minh",
    address: "25 Nguyễn Đình Chiểu, Quận 1",
    rowCount: 6,
    seatsPerRow: 10,
  },
  {
    id: 2,
    name: "Sân khấu Mộc",
    city: "Hà Nội",
    address: "48 Tràng Tiền, Quận Hoàn Kiếm",
    rowCount: 4,
    seatsPerRow: 8,
  },
  {
    id: 3,
    name: "Nhà thi đấu Sông Vàng",
    city: "Đà Nẵng",
    address: "12 Bạch Đằng, Quận Hải Châu",
    rowCount: 10,
    seatsPerRow: 20,
  },
];

export const events = [
  {
    id: 1,
    venueId: 1,
    performerId: 1,
    name: "Quỹ Đạo Âm Thanh",
    description: "Đêm nhạc ra mắt album mới, có khách mời đặc biệt.",
    category: "Music",
    startsAtUtc: fromNow(45 * day),
  },
  {
    id: 2,
    venueId: 2,
    performerId: 3,
    name: "Một Tối Ở Sân Khấu",
    description: "Vở kịch hai màn về ba thế hệ trong một căn nhà cũ.",
    category: "Theatre",
    startsAtUtc: fromNow(60 * day),
  },
  {
    id: 3,
    venueId: 2,
    performerId: 5,
    name: "Tiếng Cười Cuối Tuần",
    description: null,
    category: "Comedy",
    startsAtUtc: fromNow(75 * day),
  },
  {
    id: 4,
    venueId: 1,
    performerId: 2,
    name: "Jazz Sau Hoàng Hôn",
    description: "Buổi hòa nhạc jazz trong không gian ấm cúng.",
    category: "Music",
    startsAtUtc: fromNow(-7 * day),
  },
];

export const tickets = [];
export const bookings = [];

// The backend also creates one ticket per venue seat when an event is created.
export function addTickets(event, price) {
  const venue = venues.find(({ id }) => id === event.venueId);
  let id = Math.max(0, ...tickets.map((ticket) => ticket.id));
  for (let rowIndex = 0; rowIndex < venue.rowCount; rowIndex++) {
    const row = String.fromCharCode(65 + rowIndex);
    for (let number = 1; number <= venue.seatsPerRow; number++) {
      id += 1;
      tickets.push({
        id,
        eventId: event.id,
        row,
        number,
        price,
        status: "Available",
      });
    }
  }
}

const seedPrices = { 1: 650_000, 2: 320_000, 3: 250_000, 4: 480_000 };
for (const event of events) addTickets(event, seedPrices[event.id]);

const userNames = ["alex.morgan", "bao.tran", "casey.lee", "gia.pham"];

function addBooking(eventId, seatIndex, status, expiresInMinutes) {
  const ticket = tickets.filter((item) => item.eventId === eventId)[seatIndex];
  const index = bookings.length + 1;
  const prefix = (Math.imul(index, 0x9e3779b1) >>> 0)
    .toString(16)
    .padStart(8, "0");
  if (status === "Confirmed") ticket.status = "Booked";
  bookings.push({
    id: `${prefix}-0000-4000-8000-${String(index).padStart(12, "0")}`,
    ticketId: ticket.id,
    userName: userNames[index % userNames.length],
    amount: ticket.price,
    status,
    createdAtUtc: fromNow((expiresInMinutes - 10) * minute),
    expiresAtUtc: fromNow(expiresInMinutes * minute),
  });
}

for (let index = 0; index < 14; index++)
  addBooking(1, index, "Confirmed", -60 * (index + 2));
addBooking(1, 20, "Pending", 9);
addBooking(1, 21, "Pending", 30);
addBooking(1, 22, "Pending", -45);
addBooking(1, 23, "Cancelled", -90);
for (let index = 0; index < 4; index++)
  addBooking(2, index * 3, "Confirmed", -300 * (index + 1));
addBooking(2, 20, "Pending", 60);
addBooking(2, 21, "Cancelled", -200);
for (let index = 0; index < 5; index++)
  addBooking(4, index * 4, "Confirmed", -14 * 24 * 60 - index);
