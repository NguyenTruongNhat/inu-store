# INuStore Web

INuStore Web là ứng dụng React để thực hành đăng nhập và quản trị người dùng, vai trò, quyền, tham số và tệp qua ASP.NET Core API. Trang Overview cung cấp liên kết đến các màn hình.

## Chạy trên máy local

Cài Node.js và npm. Có thể bắt đầu với Node.js 24.x, tương thích với yêu cầu của các công cụ trong [package-lock.json](package-lock.json).

**Terminal backend.** Chuẩn bị .NET SDK 10 và cấu hình kết nối SQL Server, Redis cùng các giá trị JWT. Tên biến môi trường nằm trong [hướng dẫn repository](../../.claude/rules/security.md). Xác nhận database đích trước khi chạy vì API ở môi trường Development tự áp dụng migration khi khởi động. Từ thư mục gốc repository, chạy:

```powershell
dotnet run --project src/INuStore.API/INuStore.API.csproj --launch-profile https
```

Profile `https` mở API tại `https://localhost:7005` và `http://localhost:6000`. Nếu API báo thiếu chứng chỉ phát triển HTTPS, chạy `dotnet dev-certs https --trust` rồi khởi động lại API.

**Terminal frontend.** Từ thư mục gốc repository, chạy:

```powershell
cd frontend/INuStore.Web
npm ci
npm run dev
```

Mở địa chỉ Vite in ra terminal, mặc định là [http://localhost:5173](http://localhost:5173). Đăng nhập bằng tài khoản INuStore hoặc tạo tài khoản ở `/register`. Dùng tài khoản có vai trò `Admin` khi cần thử các màn hình dành cho Admin.

[.env](.env) đặt `API_PROXY_TARGET=https://localhost:7005` để Vite gọi thẳng HTTPS. Khi trình duyệt gửi request tới `/api/…`, Vite chuyển tiếp theo [vite.config.js](vite.config.js). Proxy phát triển chấp nhận chứng chỉ tự ký riêng cho đích `https://localhost:7005`. Nếu dùng backend ở địa chỉ khác, đổi `API_PROXY_TARGET` rồi khởi động lại Vite. Với request gọi thẳng sang API, CORS của backend Development hiện cho phép origin `http://localhost:5173`. [Cấu hình API](../../src/INuStore.API/Program.cs)

## Các màn hình hiện có

| Đường dẫn                     | Có thể thử                                                                           |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| `/login`, `/register`         | Đăng nhập và tạo tài khoản qua API.                                                  |
| `/`                           | Tổng quan console sau khi đăng nhập.                                                 |
| `/users`, `/users/:userId`    | Admin phân trang, tải thêm, tạo/sửa/xóa tài khoản, quản lý vai trò và xem quyền qua API. |
| `/roles`                      | Admin xem danh sách, chi tiết, tạo/sửa/xóa role và gán/gỡ permission qua API.          |
| `/permissions`                | Admin lọc, xem chi tiết và tạo/sửa/xóa permission qua API.                            |
| `/parameters`                 | Admin tìm theo key, tạo parameter và sửa value qua API.                          |
| `/files`                      | Direct, Presigned, Multipart Upload và tải file theo ID. |
| `/ticketmaster`               | Tìm sự kiện theo tên hoặc nghệ sĩ, lọc thể loại qua API. |
| `/ticketmaster/events/:eventId` | Xem sơ đồ ghế, tự cập nhật mỗi 4 giây, và giữ ghế qua API. |
| `/ticketmaster/events/:eventId/checkout/:bookingId` | Thanh toán bằng thẻ thử hoặc nhả ghế qua API. |
| `/ticketmaster/bookings`      | Xem ghế đang giữ, vé đã mua và đơn cần hoàn tiền qua API. |
| `/ticketing/venues`           | Admin tìm và tạo venue qua API. |
| `/ticketing/venues/:venueId`  | Admin xem chi tiết và sơ đồ ghế, sửa và xóa venue qua API. |
| `/ticketing/events`           | Admin xem, tạo, sửa và xóa event qua API. |
| `/ticketing/tickets`          | Admin lọc vé và đổi giá vé còn trống qua API. |
| `/ticketing/bookings`         | Admin lọc, xem chi tiết và hủy booking đang chờ qua API. |

Users, Roles, Permissions và Parameters quản lý dữ liệu API bằng TanStack Query và dùng phiên đăng nhập hiện tại. Users lưu chế độ hiển thị và phân trang trong URL.

Các trang `/ticketing/*` yêu cầu Admin và gọi API dưới `/api/v1`:

- Venues: `GetAllVenues`, `GetVenueById`, `CreateVenue`, `UpdateVenue`, `DeleteVenue` trong `Venue`. Không xóa được venue còn event.
- Events: `GetAllEvents`, `CreateEvent`, `UpdateEvent`, `DeleteEvent` trong `Event` và `GetAllPerformers` trong `Performer`. Không xóa được event đã có booking.
- Tickets: `GetTickets`, `UpdateTicketPrice` trong `Ticket`. Trạng thái `Held` được tính từ booking `Pending` còn hạn; chỉ đổi được giá vé `Available`.
- Bookings: `GetBookings`, `CancelBookingAsAdmin` trong `Booking`. `Expired` là booking `Pending` đã quá hạn. Không hủy được khi thanh toán đang xử lý.

Các trang `/ticketmaster` dành cho mọi tài khoản đã đăng nhập:

- Danh sách và sơ đồ ghế: `SearchEvents`, `GetEventById`, `GetSeatMap` trong `Event`. Giữ ghế gọi `ReserveTicket` trong `Booking`.
- Checkout: `GetMyBookings`, `PayBooking`, `CancelBooking` trong `Booking`. Sau khi trả tiền, trang gọi lại `GetMyBookings` mỗi 1,5 giây tới khi có kết quả.
- Cổng thanh toán là giả lập: `tok_success` thành công, `tok_fail` bị từ chối.
- API chưa có endpoint đọc một booking, nên các trang chỉ thấy 100 booking mới nhất của tài khoản.

Trong **Import & Export → Users**, Export gọi `GET /api/v1/User/GetAllUsers` bằng phiên Admin và tạo CSV hoặc Excel (.xlsx) theo bộ lọc và phạm vi đã chọn. Reports dùng dữ liệu demo.

Import Users tạo file mẫu `users-import-template.xlsx` với sheet `Users` và các cột `Username`, `Email` và `Password`. Frontend gửi file dưới trường multipart `file` đến `POST /api/v1/User/ImportUsers` bằng phiên Admin. Backend nhận tối đa 2 MiB và 200 dòng dữ liệu. Nếu username hoặc email bị lặp trong file hoặc đã tồn tại trong database, cả lô bị từ chối. File hợp lệ được lưu trong một transaction và trả `value.importedCount`. Lỗi dữ liệu trả HTTP 422 với mảng `errors` gồm `row`, `field` và `message`.

Trong **Import & Export → Roles**, frontend lấy danh sách role thật qua `GET /api/v1/Role/GetAllRoles` bằng phiên Admin. Bộ lọc, tải CSV và Excel `.xlsx`, in hoặc lưu PDF từ hộp thoại trình duyệt dùng các dòng đang hiển thị. Import CSV chỉ kiểm tra và xem trước trên trình duyệt. File dùng UTF-8, tối đa 1 MiB và 1.000 bản ghi sau tiêu đề. Cột `Name` bắt buộc, `Description` tùy chọn, và `ID` được bỏ qua khi kiểm tra.

Trang Roles gọi `GetAllRoles`, `GetRoleById`, `CreateRole`, `UpdateRole` và `DeleteRole` dưới `/api/v1/Role`. Sheet chi tiết đọc quyền đã gán qua `GET /api/v1/Role/{roleId}/permissions`. Danh mục quyền lấy từ `GET /api/v1/Permission/GetAllPermissions`; gán qua `PATCH /api/v1/Role/{roleId}/permissions` và gỡ qua `DELETE /api/v1/Role/{roleId}/permissions/{permissionId}`. Các thao tác này yêu cầu Admin. Role hệ thống có tên cố định và được phép sửa description cùng danh sách permission.

Mục **Audit** trong sheet chi tiết lấy dữ liệu từ `value.role` của `GetRoleById`. Backend định dạng `createdAtDisplay` và `updatedAtDisplay` theo `dd/MM/yyyy HH:mm:ss` ở múi giờ `Asia/Ho_Chi_Minh`, đồng thời trả timestamp UTC. Mục **Created by** và **Updated by** dùng username hiện tại từ `createdByUserName` và `updatedByUserName`. Khi không tìm được tài khoản nhưng vẫn có ID, giao diện hiển thị `ID: 42` (với ID tương ứng). Trường không có dữ liệu hiển thị `—`.

TODO cho tùy chọn múi giờ người dùng: thêm cột nullable `ApplicationUser.TimeZoneId` để lưu mã IANA như `Asia/Ho_Chi_Minh` hoặc `America/New_York`. Khi có cột, truyền múi giờ của người đang xem vào `DateTimeFormatter` và dùng `Asia/Ho_Chi_Minh` nếu người dùng chưa chọn.

Direct Upload gửi một trường `file` bằng FormData tới `POST /api/v1/Files/buffered`. Backend chọn nơi lưu theo application parameter `FileStorageProvider` có giá trị `Local` hoặc `S3`, với cấu hình storage tương ứng. Sau thành công, dùng Copy ID hoặc Use this ID để tải qua `GET /api/v1/Files/{id}`. Download nhận nội dung thật và tên file từ `Content-Disposition`. Thao tác dùng phiên đăng nhập của console.

Presigned URL gọi `POST /api/v1/Files/presigned-upload`, PUT file lên S3 bằng URL và headers backend trả về, rồi gọi `POST /api/v1/Files/{id}/complete-upload`. Khi xác nhận thất bại, dùng Retry confirmation với cùng ID. Nếu PUT thất bại, UI thử xác nhận vì S3 có thể đã nhận file. Khi xác nhận trả 404, có thể retry upload bằng ticket còn hạn hoặc dùng Start new upload. Ticket và file được giữ trong bộ nhớ khi chuyển tab, được xóa khi rời trang hoặc đổi tài khoản.

Download trong tab Presigned gọi `GET /api/v1/Files/{id}/download` và hiển thị liên kết cùng thời hạn. Khi hết hạn, dùng Get download link để lấy URL mới. Bucket S3 cần cho phép origin frontend thực tế (ví dụ `http://localhost:5173`), phương thức PUT và các header `Content-Type`, `If-None-Match`, `x-amz-meta-original-name`. Nếu đổi cổng Vite, cập nhật origin tương ứng trong CORS của bucket.

Multipart Upload nhận file từ 1 byte đến 640 MiB. UI gọi `POST /api/v1/Files/multipart-uploads` để tạo phiên, lấy URL qua `POST /{id}/parts`, PUT từng phần tuần tự lên S3 và giữ ETag. Khi đủ phần, UI gửi `{ parts }` tới `POST /{id}/complete`. Retry upload tiếp tục từ phần chưa có ETag và xin URL mới. Retry completion dùng lại session cùng danh sách phần đã tải.

Cancel session dừng request hiện tại, đợi vòng upload dừng rồi gọi `DELETE /api/v1/Files/multipart-uploads/{id}`. UI giữ session khi hủy thất bại. Sau khi bắt đầu complete, dùng Retry completion vì S3 có thể đã ghép file. Session hết hạn hoặc không còn truy cập được thì có thể bắt đầu upload mới. File và ETag nằm trong bộ nhớ của trang và được giữ khi chuyển tab. Rời trang hoặc đổi tài khoản sẽ dừng request phía trình duyệt và xóa state cục bộ.

Multipart cần bucket CORS cho phép PUT từ origin frontend và expose response header `ETag`. Nếu trình duyệt không đọc được ETag, kiểm tra `ExposeHeaders` trong CORS S3 rồi retry upload. Download file multipart đã hoàn tất dùng panel liên kết Presigned và endpoint `GET /api/v1/Files/{id}/download`.

## Công nghệ sử dụng

| Công nghệ                              | Vai trò trong project                                                                                                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JavaScript, JSX, React 19              | Xây dựng màn hình và component. JSX cho phép mô tả giao diện trong code JavaScript.                                                                                   |
| Vite 8, npm                            | Cài dependency từ lockfile, chạy dev server và đóng gói bản build.                                                                                                    |
| React Router 7                         | Ánh xạ URL tới màn hình, chuyển về Login khi thiếu phiên và tải phần lớn màn hình theo route.                                                                         |
| Tailwind CSS 4, shadcn/ui (Radix Nova) | Định kiểu và cung cấp component UI như bảng, sidebar, form và hộp thoại. Lucide cung cấp icon, Sonner hiển thị thông báo ngắn.                                        |
| Axios, TanStack Query 5                | Axios gửi request và chuẩn hóa lỗi HTTP hoặc lỗi trong `Result` của backend. TanStack Query quản lý cache dữ liệu API và điều phối đăng ký qua `useMutation`. |
| React Hook Form, Zod                   | Quản lý dữ liệu và kiểm tra đầu vào cho Login và Register.                                                                                                            |
| Zustand 5 | Quản lý và khôi phục phiên đăng nhập. |
| ESLint, Prettier                       | Kiểm tra code và định dạng.                                                                                                                                           |

Phiên bản khai báo và danh sách script nằm trong [package.json](package.json).

## Đọc code theo một luồng

1. Mở [main.jsx](src/main.jsx) để xem router, Query Client, thông báo Sonner và phần theo dõi phiên được khởi tạo ở đâu.
2. Mở [routes.jsx](src/routes.jsx) để tìm component ứng với URL. `ConsoleEntry` kiểm tra phiên trước khi hiển thị [ConsoleLayout.jsx](src/layout/ConsoleLayout.jsx).
3. Theo luồng đăng nhập từ [LoginPage.jsx](src/features/auth/LoginPage.jsx) qua [loginSchema.js](src/features/auth/loginSchema.js) sang [session.js](src/features/auth/session.js). [api.js](src/lib/api.js) gửi `POST /api/v1/Auth/Login` qua Vite proxy tới [AuthController.cs](../../src/INuStore.API/Controllers/AuthController.cs). Đăng ký đi qua [RegisterPage.jsx](src/features/auth/RegisterPage.jsx) và `POST /api/v1/Auth/Register`. Đăng ký thành công sẽ chuyển về Login với username điền sẵn.
4. Mở [UsersPage.jsx](src/features/users/UsersPage.jsx) để xem cách màn hình tải dữ liệu qua TanStack Query và đồng bộ phân trang vào URL. Component tái sử dụng nằm trong [src/components](src/components), component shadcn/ui nằm trong [src/components/ui](src/components/ui), theme nằm trong [index.css](src/index.css). Alias `@/` trỏ vào `src/`.

## Phiên đăng nhập và request có xác thực

- [sessionStore.js](src/features/auth/sessionStore.js) dùng Zustand persist lưu access token, refresh token và hạn refresh vào `localStorage` dưới key `inustore-auth`. F5 khôi phục phiên khi storage dùng được. Nếu storage bị chặn, phiên chỉ tồn tại trong bộ nhớ của tab. JavaScript chạy trên cùng origin có thể đọc token trong storage, nên đây là cách lưu phiên của môi trường học tập.
- [session.js](src/features/auth/session.js) gọi `POST /api/v1/Auth/RefreshToken` khi access token hết hạn và tab đang hiển thị. App kiểm tra lại khi người dùng quay về tab. Backend cấp hạn refresh 7 ngày sau mỗi lần đăng nhập hoặc làm mới thành công. Đăng xuất gửi `POST /api/v1/Auth/RevokeToken` rồi xóa phiên cục bộ.
- Khi nối một màn hình với API JSON cần xác thực, dùng `authenticatedRequest` trong `session.js`. Hàm này gắn `Authorization: Bearer` và có thể gửi lại request một lần sau `401` nếu phiên được làm mới. Console đọc vai trò từ claim JWT để điều chỉnh giao diện. API chịu trách nhiệm kiểm tra quyền khi nhận request.

## Lệnh kiểm tra

Chạy trong `frontend/INuStore.Web`.

| Lệnh                   | Kết quả                                       |
| ---------------------- | --------------------------------------------- |
| `npm run lint`         | Kiểm tra code với ESLint.                     |
| `npm run format:check` | Kiểm tra định dạng JS, JSX, CSS và HTML.      |
| `npm run build`        | Tạo bản build trong `dist/`.                  |
| `npm run preview`      | Mở bản build để xem local sau khi chạy build. |

Để kiểm tra thủ công, thử đăng ký, đăng nhập, tải lại trang và đăng xuất. Mở tab Network trong DevTools khi thử luồng Auth để đối chiếu request với ứng dụng. Có thể xem hợp đồng API ở [Swagger UI](https://localhost:7005/swagger/index.html) khi backend chạy profile `https`. Khi sửa code frontend, xem thêm [quy ước của project](AGENTS.md).

Trang Permissions dùng các endpoint `GetAllPermissions`, `GetPermissionById`, `CreatePermission`, `UpdatePermission` và `DeletePermission` dưới `/api/v1/Permission`. Bộ lọc theo tên hoặc ID chạy trên danh sách đã tải. Xóa permission đang gán cho role sẽ hiển thị lỗi từ backend. Sau thay đổi, cache Permission cùng dữ liệu liên quan trên Role và User được làm mới.

Trang Notifications dành cho Admin. Bảng gọi `GET GetNotifications`, nút **View details** mở trang `/notifications/:notificationId` và gọi `GET GetNotificationById` và nút **Save** gọi `PUT UpdateNotificationBody` dưới `/api/v1/Notification`. Body được hiển thị dưới dạng mã nguồn HTML và chỉ chỉnh được khi bản ghi ở trạng thái `Pending`.

## Media Management

Admin mở **Administration → Media Management** để xem các bản ghi `StoredFile`. Bảng gọi `GET /api/v1/MediaManagement?pageIndex=1&pageSize=10` và hiển thị file mới nhất trước. Nút **Detail** mở `/media-management/:fileId` và gọi `GET /api/v1/MediaManagement/{id}` để lấy metadata, bao gồm khóa lưu trữ. **Back to media** quay về đúng trang trước đó.

Nút **View** gọi `GET /api/v1/MediaManagement/{id}/preview` và hiển thị file dưới metadata. Hỗ trợ ảnh JPEG, PNG, GIF, WebP, video MP4 và WebM, PDF và CSV. Ảnh, video và PDF trên S3 dùng URL xem có thời hạn. CSV hiển thị tối đa 100 dòng dữ liệu và 100 cột. Giới hạn preview là 5 MiB cho CSV và 64 MiB cho các file Local còn lại.

Trang Parameters gọi `GET /api/v1/ApplicationParameter/GetByKey?key=…`, `POST /api/v1/ApplicationParameter/Create` và `PUT /api/v1/ApplicationParameter/Update`. Các thao tác yêu cầu Admin. Key được trim và giới hạn 256 ký tự, value cho phép rỗng và giữ nguyên khoảng trắng cùng xuống dòng. Khi sửa, key được khóa. Sau khi lưu, trang tải lại giá trị từ server; nếu đọc lại thất bại, dùng nút Try again để thử lại truy vấn.
