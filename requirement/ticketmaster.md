# Ticketmaster trong INuStore: entity, quan hệ và các bước triển khai

## Context

Bạn đang học lại .NET và muốn đưa thiết kế Ticketmaster (video Hello Interview) vào INuStore. Hiện chỉ có màn hình
demo ở `frontend/INuStore.Web/src/features/ticketmaster/` chạy bằng `mockData.js`; backend chưa có gì.

Kết quả mong muốn: tìm sự kiện → xem sơ đồ ghế → giữ ghế → thanh toán → có vé, và **không bao giờ bán trùng ghế**.

**Bạn đã chọn:** giữ ghế bằng Redis lock + TTL · một ghế mỗi đơn · cổng thanh toán giả lập · **bạn tự code**.

## 1. Cần 7 entity mới

Video nêu 4 thực thể cốt lõi (Event, Venue, Performer, Ticket). Khi làm thật cần thêm 3:
`Seat` (để sinh vé tự động khi tạo sự kiện), `Booking` (đơn của ai, hết hạn khi nào), `Payment` (mỗi lần thử trả tiền).
`User` và `Notification` dùng lại bảng có sẵn.

```mermaid
erDiagram
    Venue ||--o{ Seat : "có ghế"
    Venue ||--o{ Event : "tổ chức"
    Performer ||--o{ Event : "biểu diễn"
    Event ||--o{ Ticket : "phát hành vé"
    Seat ||--o{ Ticket : "được bán qua"
    Ticket ||--o{ Booking : "được đặt trong"
    User ||--o{ Booking : "tạo đơn"
    Booking ||--o{ Payment : "thanh toán"

    Venue {
        int Id PK
        string Name
        string City
        string Address
    }
    Seat {
        int Id PK
        int VenueId FK
        string Row
        int Number
    }
    Performer {
        int Id PK
        string Name
        string Description
    }
    Event {
        int Id PK
        int VenueId FK
        int PerformerId FK
        string Name
        string Description
        int Category
        datetime StartsAtUtc
    }
    Ticket {
        int Id PK
        int EventId FK
        int SeatId FK
        decimal Price
        int Status
    }
    Booking {
        guid Id PK
        int TicketId FK
        int UserId FK
        decimal Amount
        int Status
        datetime ExpiresAtUtc
        rowversion RowVersion
    }
    Payment {
        guid Id PK
        guid BookingId FK
        decimal Amount
        int Status
        string ProviderPaymentId
        rowversion RowVersion
    }
    User {
        int Id PK
        string UserName
        string Email
    }
```

Đọc sơ đồ: `||` là một, `o{` là không hoặc nhiều. `User` là bảng có sẵn.

| Entity (key) | Field chính | Ràng buộc |
|---|---|---|
| `Venue` (int) | Name, City, Address | |
| `Seat` (int) | VenueId, Row, Number | UNIQUE (VenueId, Row, Number) |
| `Performer` (int) | Name, Description? | |
| `Event` (int) | VenueId, PerformerId, Name, Description?, Category (enum), StartsAtUtc | INDEX StartsAtUtc |
| `Ticket` (int) | EventId, SeatId, Price `decimal(18,2)`, Status | UNIQUE (EventId, SeatId) |
| `Booking` (Guid) | TicketId, UserId, Amount, Status, ExpiresAtUtc, RowVersion | UNIQUE (TicketId) **WHERE Status = Confirmed** |
| `Payment` (Guid) | BookingId, Amount, Status, ProviderPaymentId, RowVersion | UNIQUE (ProviderPaymentId) |

Enum:
- `TicketStatus`: Available = 0, Booked = 1. **Không có Reserved**, vì trạng thái giữ ghế nằm trong Redis.
- `BookingStatus`: Pending = 0, Confirmed = 1, Cancelled = 2. "Hết hạn" được tính khi đọc: Pending và `ExpiresAtUtc <= now`.
- `PaymentStatus`: Pending, Succeeded, Failed, RefundRequired.

Vì sao thiết kế như vậy:
- **Seat khác Ticket:** Seat là cái ghế vật lý; Ticket là quyền ngồi ghế đó ở *một* sự kiện, với giá riêng.
- **Ticket 1–n Booking:** một vé có thể có nhiều đơn hết hạn hoặc bị hủy, nhưng tối đa một đơn Confirmed.
- **Booking 1–n Payment:** thẻ lỗi thì được thử lại. `Amount` là giá chụp lại lúc đặt.
- **Mọi FK mới dùng `DeleteBehavior.Restrict`:** Cascade sẽ bị SQL Server từ chối vì có hai đường từ Venue tới Ticket.
  Hệ quả: `DeleteUser` với user đã có đơn sẽ lỗi 500 do FK, cần xử lý ở bước 8.
- Venue, Performer, Event, Booking implement `IAuditable`, interceptor sẽ tự điền.

## 2. Luồng đặt vé

```text
Reserve:  SET ticket-lock:{ticketId} {bookingId} NX PX → đọc Ticket → INSERT Booking(Pending)
Pay:      kiểm tra + gia hạn lock (Lua) → INSERT Payment(Pending) → gọi gateway → trả "đang xử lý"
Webhook:  kiểm chữ ký → UPDATE Ticket ... WHERE Status = Available → Booking Confirmed + email
                                          └ 0 dòng → Payment RefundRequired
```

Redis lo trải nghiệm (ghế tự nhả sau 10 phút). SQL là chốt chặn cuối: mất Redis thì vẫn không bán trùng.

**6 cái bẫy cần nhớ**
1. **Value của lock phải là `bookingId`**, không phải `true` như video. Nếu không, đơn A hết hạn có thể xóa lock của đơn B.
   Xóa và gia hạn phải so sánh value rồi mới thao tác, trong một Lua script.
2. **Giữ lock trước, đọc Ticket sau.** Đọc trước thì có thể thấy Available trong khi người khác vừa mua xong.
3. **`ICacheService` không dùng làm lock được** vì không có `SET NX`. Cần `IConnectionMultiplexer`; StackExchange.Redis
   đã đi kèm package Redis hiện có nên không phải thêm package.
4. **Webhook trả status >= 400 thì `TransactionMiddleware` rollback hết.** Trường hợp cần hoàn tiền phải lưu
   `RefundRequired` và trả **200**, không throw `ConflictException`.
5. **`ExecuteUpdateAsync` bỏ qua change tracker và audit interceptor.** Mẫu có sẵn: `UserRepository.TryMarkFirstLoginAsync`.
6. **Webhook có thể đến trước khi request Pay commit.** Khi chưa thấy Payment thì trả 404 để gateway gửi lại.

## 3. API

Theo kiểu route và envelope `Result` hiện có, base `/api/v1`. `UserId` luôn lấy từ `ICurrentUser`, không nhận từ body.

| Endpoint | Quyền | Việc |
|---|---|---|
| `POST Venue/CreateVenue`, `GET Venue/GetAllVenues` | Admin | Tạo venue kèm ghế từ (số hàng, ghế mỗi hàng) |
| `POST Performer/CreatePerformer`, `GET Performer/GetAllPerformers` | Admin | |
| `POST Event/CreateEvent` | Admin | Tạo sự kiện và sinh một Ticket cho mỗi Seat |
| `GET Event/SearchEvents` | AllowAnonymous | term, city, category, from, to, phân trang |
| `GET Event/GetEventById` | AllowAnonymous | Event + venue + performer (cache) |
| `GET Event/GetSeatMap` | AllowAnonymous | Vé + `available/held/sold` (không cache) |
| `POST Booking/ReserveTicket` | Authorize | Body: `ticketId` → bookingId, expiresAtUtc |
| `POST Booking/PayBooking` | Authorize | Body: `bookingId`, `paymentToken` (`tok_success`/`tok_fail`) |
| `POST Booking/CancelBooking` | Authorize | Nhả ghế sớm |
| `GET Booking/GetMyBookings` | Authorize | Đơn đang chờ và vé đã mua |
| `POST PaymentWebhook/Receive` | AllowAnonymous + chữ ký HMAC | Gateway gọi vào |

## 4. Các bước triển khai

Làm lần lượt; mỗi bước build được và nên là một commit. File mẫu để làm theo: feature Permission.

### Bước 1: Domain và database
- `src/INuStore.Domain`: 7 entity trong `Entities/Ticketing/`, các enum, `TicketingException.cs`
  (kế thừa `NotFoundException`, `ConflictException`, `BadRequestException`).
- `src/INuStore.Infrastructure`: 7 file `Configurations/`, tên bảng trong `TableNames.cs`, `DbSet` trong `ApplicationDbContext`.
  Filtered index: `HasIndex(b => b.TicketId).IsUnique().HasFilter("[Status] = 1")`. RowVersion: `IsRowVersion()`.
- Chạy `dotnet ef migrations add AddTicketing ...` (lệnh đầy đủ trong `CLAUDE.md`) và đọc kỹ file sinh ra.
- **Lưu ý:** chạy API ở Development sẽ tự migrate; kiểm tra connection string trước.
- ✅ Database có 7 bảng, đủ unique index, không FK mới nào là Cascade.

### Bước 2: Admin tạo dữ liệu
- Repository Venue, Performer, Event, Ticket: thêm vào `IUnitOfWork`, `EFUnitOfWork` và `AddRepositoryBaseConfiguration`.
- Contract DTO, validator, service, controller. Contract không tham chiếu Domain nên category/status trong DTO là `string`.
- Giới hạn số ghế trong validator (ví dụ tối đa 26 hàng × 50 ghế).
- ✅ Tạo venue 4×8 rồi tạo event thì có đúng 32 Ticket Available. Thêm request vào `INuStore.API.http`.

### Bước 3: Tìm kiếm và xem sự kiện
- `SearchEvents`: ghép `Where` theo từng filter có giá trị, `Select` thẳng ra DTO, `PagedResult.CreateAsync`.
- `GetEventById`: cache-aside bằng `ICacheService`, key `event:{id}`, hết hạn sau 5 phút.
- `GetSeatMap`: tạm thời chỉ trả available/sold từ SQL.
- ✅ Gọi lần hai không còn câu SQL lấy event trong log.

### Bước 4: Redis lock và giữ ghế (phần quan trọng nhất)
- `ITicketLockService` ở `INustore.UseCase/Abstractions/Caching/`, `RedisTicketLockService` ở `Infrastructure/Caching/`:
  `TryAcquireAsync`, `TryExtendAsync`, `ReleaseAsync`, `GetOwnerAsync`, `GetHeldTicketIdsAsync` (MGET).
- Đăng ký `IConnectionMultiplexer` singleton trong `AddRedisInfrastructure`, dùng chung qua `ConnectionMultiplexerFactory`.

```csharp
public Task<bool> TryAcquireAsync(int ticketId, Guid bookingId, TimeSpan duration)
    => _database.StringSetAsync(GetKey(ticketId), bookingId.ToString("N"), duration, When.NotExists);

private const string ReleaseScript = """
    if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
    return 0
    """;
```

- `BookingService.ReserveTicket`: tạo bookingId → acquire (thất bại thì 409) → đọc Ticket, kiểm tra Available và sự kiện
  chưa diễn ra → thêm Booking. Lỗi giữa chừng thì release lock rồi throw lại.
- `GetSeatMap` ghép thêm `held` cho vé Available đang có lock. Viết luôn `GetMyBookings`, `CancelBooking`.
- Thời gian giữ là option `Ticketing:HoldMinutes` (mặc định 10; đặt 1 khi thử).
- ✅ Hai user giữ cùng ghế: một 200, một 409. Hết TTL ghế tự trống lại.

### Bước 5: Thanh toán và xác nhận
- `IPaymentGateway` ở UseCase. Infrastructure có `FakePaymentGateway` (đẩy vào `Channel<T>`) và một `BackgroundService`
  đợi khoảng 2 giây rồi POST webhook có chữ ký HMAC, thử lại vài lần nếu nhận status >= 400.
- Secret HMAC đặt bằng user-secrets hoặc biến môi trường, không commit. So sánh bằng `CryptographicOperations.FixedTimeEquals`
  trên raw body.
- `PayBooking`: kiểm tra chủ đơn, đơn Pending, không có Payment nào đang Pending, tối đa 3 lần thử; `TryExtendAsync` thất bại
  thì 409. Cập nhật `ExpiresAtUtc` để RowVersion chặn bấm Pay hai lần. Idempotency key: `{bookingId}:{lần thử}`.
- `CancelBooking` trả 409 khi còn Payment Pending.
- Webhook, theo thứ tự:
  1. Sai chữ ký → 401. Không thấy Payment → 404. Payment đã xử lý → 200, không làm gì.
  2. Thất bại → `Failed`; đơn vẫn Pending để thử lại.
  3. Thành công, đơn còn Pending, lock không thuộc đơn khác, và `TryMarkBookedAsync` trả true → `Succeeded` + `Confirmed`.
  4. Các trường hợp thành công còn lại → `RefundRequired`, trả 200.

```csharp
public async Task<bool> TryMarkBookedAsync(int ticketId, CancellationToken cancellationToken = default)
{
    var affectedRows = await _context.Tickets
        .Where(ticket => ticket.Id == ticketId && ticket.Status == TicketStatus.Available)
        .ExecuteUpdateAsync(setters => setters.SetProperty(ticket => ticket.Status, TicketStatus.Booked), cancellationToken);

    return affectedRows == 1;
}
```

- Không cần xóa lock sau khi Booked: sơ đồ ghế ưu tiên trạng thái sold, lock tự hết hạn.
- ✅ `tok_success` ra vé; `tok_fail` cho trả lại; gửi trùng webhook không đổi kết quả.

### Bước 6: Email xác nhận
- Thêm `NotificationType.BookingConfirmed = 2`, template `BookingConfirmed.html` (khai báo `EmbeddedResource` trong
  `INustore.UseCase.csproj`). Webhook thêm một `Notification` Pending trong cùng transaction, theo mẫu
  `FirstLoginNotificationService`. Worker gửi được ngay, không cần sửa.
- ✅ Có dòng Notification Pending. Chỉ chạy worker khi chấp nhận gửi email thật.

### Bước 7: Nối frontend
- Đọc `frontend/INuStore.Web/AGENTS.md`. Tạo `features/ticketmaster/api.js`, thay `mockData.js` và `demoBooking.js` bằng
  TanStack Query, giữ `TicketSeatMap.jsx`. Lấy số hàng/ghế từ API thay vì cố định 8 cột.
- Sơ đồ ghế dùng `refetchInterval` 3–5 giây. Sau khi Pay, poll `GetMyBookings` tới khi có kết quả.
- ✅ Hai trình duyệt: người này giữ ghế, người kia thấy "Đang giữ" sau vài giây.

### Bước 8: Hoàn thiện và nâng cao (chọn làm sau)
- `DeleteUser` trả 409 khi user có đơn.
- Đẩy sơ đồ ghế bằng SSE + Redis pub/sub thay cho polling.
- Virtual waiting queue bằng Redis Sorted Set.
- SQL Server Full-Text Search, rồi mới tới Elasticsearch + CDC. `LIKE '%term%'` đủ cho dữ liệu học tập.

## 5. Kiểm tra toàn bộ

1. Sau mỗi bước: `dotnet build INuStore.slnx --no-restore`, `dotnet test INuStore.slnx --no-build` (có architecture test).
   Bước 7 thêm `npm run lint` và `npm run build`.
2. **Tranh ghế:** gửi 50 request `ReserveTicket` song song cho một vé → đúng một request 200, còn lại 409.
3. **Hết hạn:** `HoldMinutes = 1`, giữ ghế rồi chờ → ghế trống, `PayBooking` trả 409.
4. **Mất Redis:** hai đơn cùng một vé (xóa key `ticket-lock:*` giữa hai lần giữ, đơn đầu đã bấm Pay trước khi xóa), cho cả hai
   webhook về → tối đa một đơn Confirmed, tiền của đơn kia thành `RefundRequired`.
5. **Bất biến cuối cùng**, phải luôn trả 0 dòng:

```sql
SELECT TicketId FROM Bookings WHERE Status = 1 GROUP BY TicketId HAVING COUNT(*) > 1;
```

Test tự động cho `BookingService` (xUnit + Moq) nên viết sau bước 5 nếu bạn muốn luyện thêm.
