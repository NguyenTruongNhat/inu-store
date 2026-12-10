# INuStore Web

Console học API của INuStore, dùng React, Vite và shadcn/ui Radix Nova. Giao diện sáng dùng theme neutral, font hệ thống và icon Lucide.

## Chạy frontend

Chạy từ `frontend/INuStore.Web`.

```powershell
npm ci
npm run dev
```

Mở địa chỉ Vite in ra terminal, mặc định là `http://localhost:5173`. Đăng nhập bằng `demo.admin` hoặc `demo.manager` với một mật khẩu mẫu bất kỳ. Tên được điền sẵn sau đăng ký cũng dùng được cho phiên demo.

| URL | Màn hình |
| --- | --- |
| `/` | Tổng quan |
| `/login`, `/register` | Đăng nhập demo và đăng ký qua API |
| `/users`, `/users/101` | Phân trang hoặc tải thêm, chi tiết người dùng và gán vai trò |
| `/roles` | Danh sách cho Admin, tra cứu theo ID cho Manager, thao tác vai trò theo quyền hiện có |
| `/permissions`, `/parameters` | Quản lý quyền và tham số cho Admin |
| `/files` | Upload trực tiếp, presigned URL, multipart và tải tệp mẫu |
| `/api-lab` | Trang 404 |

Console hoạt động với backend tắt. Store Zustand trong bộ nhớ giữ phiên, dữ liệu đã sửa và vị trí quay lại danh sách Users. Đăng xuất hoặc tải lại trang đặt lại dữ liệu demo. Trang hiện tại và số lượt tải được giữ trong URL. Request / Response xuất hiện sau thao tác có kết quả; các thao tác demo hiển thị kết quả mô phỏng. Hai liên kết hướng dẫn upload mở trang demo của backend Development tại `https://localhost:7005`.

## Đăng ký qua API

Vite chuyển tiếp `/api` tới `API_PROXY_TARGET` trong `.env`, mặc định `http://localhost:6000`. Có thể đặt địa chỉ backend mô phỏng bằng biến môi trường trước khi chạy Vite rồi khởi động lại lần nữa khi đổi địa chỉ.

`/register` gửi `POST /api/v1/Auth/Register` qua Axios và mutation TanStack Query. React Hook Form cùng Zod kiểm tra dữ liệu trước khi gửi. Lỗi xác định được từ API hiển thị ở trường tương ứng. Sau khi thành công, Sonner hiện một toast và trình duyệt tới `/login` với username được điền sẵn. Panel chỉ hiển thị phương thức, route, HTTP status, thời gian và tóm tắt kết quả.

Khi dùng backend thật, chuẩn bị SQL Server và Redis, xác nhận database đích vì Development tự áp dụng migration, rồi chạy lệnh sau từ thư mục gốc repo.

```powershell
dotnet run --project src/INuStore.API/INuStore.API.csproj --launch-profile http
```

## Giao diện và kiểm tra

`components.json` cấu hình CLI sinh JSX theo Radix Nova vào `src/components/ui`. Tailwind CSS v4 và các token theme đặt trong `src/index.css`. Toaster Sonner dùng chung đặt trong `src/main.jsx`.

```powershell
npm run lint
npm run build
npm run format:check
```

Dùng Prettier cho file đang sửa, ví dụ `npm exec -- prettier --write src/layout/ConsoleSidebar.jsx`. Khi kiểm tra giao diện, dùng cả màn hình hẹp và desktop để thử sidebar, cuộn ngang bảng, điều hướng bằng bàn phím và focus sau khi đóng hộp thoại. Kiểm tra các thao tác console với backend tắt và luồng Register qua proxy với backend mô phỏng.
