/*
  Demo data for the ticketing tables. Local databases only.

  Venues 2, Seats 20, Performers 6, Events 3, Tickets 50, Bookings 40, Payments 40.
  Needs at least one row in Users. Stops without changes if any ticketing table already has data.

  All events are held at venue 1 (17 seats): with 20 seats in total, this is the only way to get 50 tickets
  while each ticket uses a seat of the event's own venue.
*/
SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Required to write to tables that have filtered indexes (sqlcmd turns it off by default).
SET QUOTED_IDENTIFIER ON;

BEGIN TRANSACTION;

IF NOT EXISTS (SELECT 1 FROM Users)
    THROW 50001, 'Create at least one user before seeding.', 1;

IF EXISTS (SELECT 1 FROM Venues) OR EXISTS (SELECT 1 FROM Performers) OR EXISTS (SELECT 1 FROM Events)
    THROW 50002, 'Ticketing tables already contain data.', 1;

DECLARE @Now datetime2 = SYSUTCDATETIME();

-- ========== Venues ==========
SET IDENTITY_INSERT Venues ON;
INSERT INTO Venues (Id, Name, City, Address, CreatedAtUtc) VALUES
(1, N'Nhà hát Hạ Lam', N'TP. Hồ Chí Minh', N'25 Nguyễn Đình Chiểu, Phường Đa Kao, Quận 1', @Now),
(2, N'Sân khấu Mộc', N'Hà Nội', N'48 Tràng Tiền, Quận Hoàn Kiếm', @Now);
SET IDENTITY_INSERT Venues OFF;

-- ========== Seats: venue 1 has 17, venue 2 has 3 ==========
SET IDENTITY_INSERT Seats ON;
INSERT INTO Seats (Id, VenueId, [Row], Number) VALUES
(1, 1, N'A', 1), (2, 1, N'A', 2), (3, 1, N'A', 3), (4, 1, N'A', 4), (5, 1, N'A', 5), (6, 1, N'A', 6),
(7, 1, N'B', 1), (8, 1, N'B', 2), (9, 1, N'B', 3), (10, 1, N'B', 4), (11, 1, N'B', 5), (12, 1, N'B', 6),
(13, 1, N'C', 1), (14, 1, N'C', 2), (15, 1, N'C', 3), (16, 1, N'C', 4), (17, 1, N'C', 5),
(18, 2, N'A', 1), (19, 2, N'A', 2), (20, 2, N'A', 3);
SET IDENTITY_INSERT Seats OFF;

-- ========== Performers ==========
SET IDENTITY_INSERT Performers ON;
INSERT INTO Performers (Id, Name, Description, CreatedAtUtc) VALUES
(1, N'Ban nhạc Quỹ Đạo', N'Ban nhạc indie pop thành lập tại Sài Gòn năm 2018.', @Now),
(2, N'Trần Minh Khuê Quartet', N'Tứ tấu jazz chơi các bản phối lại nhạc Việt thập niên 90.', @Now),
(3, N'Kịch đoàn Bến Gió', N'Đoàn kịch nói chuyên về đề tài gia đình và đô thị.', @Now),
(4, N'Lê Hoàng Vy', N'Ca sĩ kiêm nhạc sĩ dòng acoustic.', @Now),
(5, N'Nhóm hài Tiếng Cười Phố', N'Nhóm hài độc thoại biểu diễn hằng tuần.', @Now),
(6, N'Dàn nhạc Thính phòng Phương Nam', N'Dàn nhạc thính phòng 20 nghệ sĩ.', @Now);
SET IDENTITY_INSERT Performers OFF;

-- ========== Events (Category: 0 Music, 1 Theatre, 3 Comedy) ==========
SET IDENTITY_INSERT Events ON;
INSERT INTO Events (Id, VenueId, PerformerId, Name, Description, Category, StartsAtUtc, CreatedAtUtc) VALUES
(1, 1, 1, N'Quỹ Đạo Âm Thanh', N'Đêm nhạc ra mắt album mới, có khách mời đặc biệt.', 0, '2027-04-17T12:30:00', @Now),
(2, 1, 2, N'Jazz Sau Hoàng Hôn', N'Buổi hòa nhạc jazz trong không gian ấm cúng.', 0, '2027-04-25T13:00:00', @Now),
(3, 1, 3, N'Một Tối Ở Sân Khấu', N'Vở kịch hai màn về ba thế hệ trong một căn nhà cũ.', 1, '2027-05-08T12:00:00', @Now);
SET IDENTITY_INSERT Events OFF;

-- ========== Tickets: 17 + 17 + 16 = 50, priced by seat row ==========
SET IDENTITY_INSERT Tickets ON;
INSERT INTO Tickets (Id, EventId, SeatId, Price, Status)
SELECT
    (e.Id - 1) * 17 + s.Id,
    e.Id,
    s.Id,
    CASE s.[Row] WHEN N'A' THEN 900000 WHEN N'B' THEN 650000 ELSE 450000 END
        - CASE e.Id WHEN 2 THEN 100000 WHEN 3 THEN 150000 ELSE 0 END,
    0
FROM Events AS e
JOIN Seats AS s ON s.VenueId = e.VenueId
WHERE NOT (e.Id = 3 AND s.Id = 17);
SET IDENTITY_INSERT Tickets OFF;

-- ========== Booking plan ==========
-- Status: 0 Pending, 1 Confirmed, 2 Cancelled
DECLARE @Plan TABLE (
    No int IDENTITY(1, 1) PRIMARY KEY,
    BookingId uniqueidentifier NOT NULL DEFAULT NEWID(),
    TicketId int NOT NULL,
    Status int NOT NULL,
    Scenario varchar(20) NOT NULL
);

-- 28 confirmed bookings; the first 4 needed a second payment attempt.
INSERT INTO @Plan (TicketId, Status, Scenario) VALUES
(1, 1, 'Retried'), (2, 1, 'Retried'), (3, 1, 'Retried'), (4, 1, 'Retried'),
(5, 1, 'Paid'), (6, 1, 'Paid'), (7, 1, 'Paid'), (8, 1, 'Paid'), (9, 1, 'Paid'), (10, 1, 'Paid'),
(11, 1, 'Paid'), (12, 1, 'Paid'), (13, 1, 'Paid'), (14, 1, 'Paid'),
(18, 1, 'Paid'), (19, 1, 'Paid'), (20, 1, 'Paid'), (21, 1, 'Paid'), (22, 1, 'Paid'),
(23, 1, 'Paid'), (24, 1, 'Paid'), (25, 1, 'Paid'), (26, 1, 'Paid'), (27, 1, 'Paid'),
(35, 1, 'Paid'), (36, 1, 'Paid'), (37, 1, 'Paid'), (38, 1, 'Paid');

-- 6 cancelled: ticket 5 lost the race and waits for a refund.
INSERT INTO @Plan (TicketId, Status, Scenario) VALUES
(5, 2, 'Refund'), (19, 2, 'CardFailed'), (28, 2, 'CardFailed'), (29, 2, 'CardFailed'),
(39, 2, 'CardFailed'), (40, 2, 'NoPayment');

-- 4 expired (still Pending) and 2 active holds.
INSERT INTO @Plan (TicketId, Status, Scenario) VALUES
(30, 0, 'ExpiredFailed'), (31, 0, 'ExpiredFailed'), (41, 0, 'Expired'), (42, 0, 'Expired'),
(15, 0, 'Processing'), (32, 0, 'Holding');

INSERT INTO Bookings (Id, TicketId, UserId, Amount, Status, ExpiresAtUtc, CreatedByUserId, CreatedAtUtc)
SELECT
    p.BookingId,
    p.TicketId,
    u.Id,
    t.Price,
    p.Status,
    DATEADD(MINUTE, 10, c.CreatedAtUtc),
    u.Id,
    c.CreatedAtUtc
FROM @Plan AS p
JOIN Tickets AS t ON t.Id = p.TicketId
CROSS APPLY (
    SELECT CASE
        WHEN p.Scenario IN ('Processing', 'Holding') THEN DATEADD(MINUTE, -2, @Now)
        -- The booking that lost ticket 5 is older than the one that got it.
        WHEN p.Scenario = 'Refund' THEN DATEADD(HOUR, -200, @Now)
        ELSE DATEADD(HOUR, -5 * (41 - p.No), @Now)
    END AS CreatedAtUtc
) AS c
JOIN (
    SELECT Id, ROW_NUMBER() OVER (ORDER BY Id) - 1 AS Position, COUNT(*) OVER () AS Total
    FROM Users
) AS u ON u.Position = p.No % u.Total;

UPDATE t
SET t.Status = 1
FROM Tickets AS t
JOIN @Plan AS p ON p.TicketId = t.Id AND p.Status = 1;

-- ========== Payments ==========
-- Status: 0 Pending, 1 Succeeded, 2 Failed, 3 RefundRequired
INSERT INTO Payments (Id, BookingId, Amount, Status, ProviderPaymentId)
SELECT
    NEWID(),
    p.BookingId,
    b.Amount,
    a.Status,
    CONCAT('fake_pay_', LOWER(REPLACE(CONVERT(varchar(36), NEWID()), '-', '')))
FROM @Plan AS p
JOIN Bookings AS b ON b.Id = p.BookingId
JOIN (VALUES
    ('Retried', 2), ('Retried', 1),
    ('Paid', 1),
    ('Refund', 3),
    ('CardFailed', 2),
    ('ExpiredFailed', 2),
    ('Processing', 0)
) AS a (Scenario, Status) ON a.Scenario = p.Scenario;

COMMIT TRANSACTION;

SELECT 'Venues' AS TableName, COUNT(*) AS Total FROM Venues
UNION ALL SELECT 'Seats', COUNT(*) FROM Seats
UNION ALL SELECT 'Performers', COUNT(*) FROM Performers
UNION ALL SELECT 'Events', COUNT(*) FROM Events
UNION ALL SELECT 'Tickets', COUNT(*) FROM Tickets
UNION ALL SELECT 'Bookings', COUNT(*) FROM Bookings
UNION ALL SELECT 'Payments', COUNT(*) FROM Payments;
