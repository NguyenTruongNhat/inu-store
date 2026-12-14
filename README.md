# Chạy INuStore bằng Docker Compose

Cấu hình này chạy React, ASP.NET Core API và Notification Worker trên Docker Desktop với Linux containers. SQL Server và Redis chạy cùng stack. Nginx phục vụ frontend và chuyển tiếp các request `/api/` tới API trên cùng origin.

## Khởi động

Mở Docker Desktop trên máy x86-64, rồi chạy các lệnh sau từ thư mục gốc repo.

```powershell
Copy-Item .env.example .env
# Điền MSSQL_SA_PASSWORD và JWT_SECRET_KEY trong .env, rồi chạy tiếp.
docker compose config --quiet
docker compose up --build -d
docker compose ps --all
```

Tạo mật khẩu SQL riêng đủ mạnh theo hướng dẫn trong `.env.example`. Nếu mật khẩu có ký tự `$`, đặt giá trị trong dấu nháy đơn ở `.env` để Compose đọc nguyên văn. Dùng khóa JWT ngẫu nhiên có ít nhất 32 byte. `.env` được loại khỏi Git và Docker build context. Nếu cổng 8080 đang bận, đổi `WEB_PORT` trong `.env`.

Mở [giao diện INuStore](http://localhost:8080). Hai endpoint [liveness](http://localhost:8080/health/live) và [readiness](http://localhost:8080/health/ready) đi qua Nginx tới API. Readiness của API kiểm tra kết nối SQL. Compose kiểm tra Redis riêng lúc khởi động.

SQL Server dùng database `INuStore` trong container. Service `migrate` chạy EF Core migration bundle sau khi SQL sẵn sàng. Trạng thái `Exited (0)` của service này là bình thường. API và worker đợi migration thành công. Worker tiếp tục tạo schema Hangfire theo cấu hình hiện có.

Migration tạo dữ liệu vai trò ban đầu. Tài khoản đăng ký qua giao diện nhận vai trò `Customer`. Các màn hình quản trị yêu cầu tài khoản được cấp quyền tương ứng.

Đăng ký tài khoản mới và đăng nhập để kiểm tra luồng auth. Để dùng tính năng file, điền các biến `S3_*` trong `.env` vì API khởi tạo cả storage S3 khi mở các endpoint file. Tham số ứng dụng `FileStorageProvider` chọn `Local` hoặc `S3` cho upload qua API. File lưu bằng `Local` nằm trong named volume. Với upload trực tiếp bằng URL ký sẵn, cấu hình S3 CORS cho origin frontend, mặc định là `http://localhost:8080`. Để kiểm tra gửi email, đặt tham số ứng dụng `EmailProvider` thành `resend` hoặc `ses` và điền nhóm biến tương ứng trong `.env`. Dùng bucket và địa chỉ email thử nghiệm.

Khi chạy frontend bằng Vite ngoài Compose, `API_PROXY_TARGET` trỏ đến API local theo cấu hình phát triển hiện có. Trong Compose, Nginx đảm nhiệm proxy.

## Kiểm tra và dừng

```powershell
docker compose logs migrate
docker compose logs --tail 100 api worker
docker compose down
```

`docker compose down` giữ lại dữ liệu SQL, Redis và file local trong named volumes. Cờ `--volumes` sẽ xóa các volume này cùng dữ liệu bên trong. Khi khởi động lại cùng volume SQL, tiếp tục dùng mật khẩu đã đặt lúc khởi tạo. Việc sửa `.env` không tự đổi mật khẩu trong database đã tồn tại.

## Đưa lên máy chủ

Compose hiện bind HTTP vào loopback và dùng SQL Server Developer với tài khoản `sa` cho môi trường thử nghiệm local. Trước khi dùng cho production công khai, cấu hình HTTPS, edition SQL Server có giấy phép phù hợp, quyền database riêng cho tiến trình migration và runtime, backup SQL nằm ngoài máy chủ, và cố định image theo bản đã kiểm thử. Rà soát cấu hình xác thực và ghi log của ứng dụng trước khi mở truy cập.
