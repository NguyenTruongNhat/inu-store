# INuStore Web

Frontend React và Vite có form đăng ký kết nối API thật. Đăng nhập và các màn hình console dùng dữ liệu minh họa trong trình duyệt. Phiên demo và dữ liệu chỉnh sửa của console được đặt lại khi tải lại trang.

## Chạy frontend

Chạy từ `frontend/INuStore.Web`.

```powershell
npm ci
npm run dev
```

Mở địa chỉ Vite in ra terminal, mặc định là `http://localhost:5173`.

Đăng nhập bằng `demo.admin` hoặc `demo.manager` với một mật khẩu mẫu bất kỳ. Dùng mục **Kịch bản** để thử trạng thái tải, dữ liệu rỗng, thiếu quyền hoặc lỗi. Chọn **Lỗi lưu một lần** trước khi mở biểu mẫu để thử lỗi và gửi lại ngay trên form.

| URL | Màn hình |
| --- | --- |
| `/` | Tổng quan |
| `/login` | Đăng nhập |
| `/register` | Đăng ký |
| `/users` | Người dùng |
| `/users/101` | Chi tiết người dùng mẫu |
| `/roles` | Vai trò |
| `/permissions` | Quyền |
| `/parameters` | Tham số |
| `/files` | Tệp |
| `/api-lab` | API Lab |
| `/trang-khong-ton-tai` | Ví dụ trang 404 |

## Cấu hình API

`src/lib/api.js` cung cấp `apiRequest` để gọi các endpoint JSON qua đường dẫn tương đối `/api/...`. Import hàm từ `@/lib/api.js`. Interceptor Axios trả nguyên JSON thành công và chuyển lỗi HTTP hoặc `Result` thất bại thành `ApiError`.

Khi chạy `npm run dev`, Vite chuyển tiếp `/api` tới địa chỉ trong `API_PROXY_TARGET` của file `.env`, mặc định là `http://localhost:6000`. Nếu backend dùng địa chỉ khác, đặt biến này trong `.env.local` rồi khởi động lại Vite.

Để chạy backend local, chuẩn bị SQL Server và Redis, xác nhận database đích vì môi trường Development tự áp dụng migration, rồi chạy từ thư mục gốc repo bằng launch profile `http`.

```powershell
dotnet run --project src/INuStore.API/INuStore.API.csproj --launch-profile http
```

Mở `/register` và điền username, email và mật khẩu để gọi `POST /api/v1/Auth/Register`. Khi API tạo tài khoản thành công, frontend chuyển tới `/login` và điền sẵn username. Trang đăng nhập vẫn dùng phiên demo. Panel Request / Response của đăng ký hiển thị HTTP status, thời gian và tóm tắt kết quả.

## Tailwind CSS

Vite biên dịch Tailwind CSS v4 và phát hiện utility class trong `src/` và `index.html`. Trong JSX, dùng `className`, ví dụ `<div className="flex items-center gap-2">`.

Dự án giữ CSS nền trong `src/index.css` và tắt Preflight để giữ kiểu mặc định của giao diện hiện tại. Nếu cùng một thuộc tính được khai báo trong utility và CSS hiện tại bên ngoài các layer, CSS hiện tại được ưu tiên.

## shadcn/ui và Sonner

`components.json` cấu hình CLI sinh component JSX vào `src/components/ui` theo preset Radix Nova. Các màu dùng chung nằm trong `src/styles/shadcn.css`. Dùng tùy chọn `--dry-run` của lệnh `shadcn add` để xem trước thay đổi.

Sonner có một `Toaster` tại entry point. Khi tích hợp một thông báo, import `toast` từ `sonner` ở nơi phát sinh sự kiện.

## Quản lý state

Giữ state của từng màn hình trong React. Khi nhiều component cần chia sẻ client state, tạo store Zustand bằng `create` trong file JavaScript cạnh tính năng và đọc state qua selector. Store theo cách này dùng trực tiếp bằng hook. Dữ liệu lấy từ API dùng cache của TanStack Query.

## Format code

Trong VS Code, chọn **File → Open Folder…** và mở trực tiếp thư mục `frontend/INuStore.Web` để nạp cấu hình của nhóm. Cài extension **Prettier - Code formatter** (`esbenp.prettier-vscode`) theo đề xuất của workspace. Sau khi chạy `npm ci`, extension dùng Prettier 3.7.4 từ dự án. **Alt+Shift+F** và thao tác lưu file áp dụng cùng cấu hình cho JS, JSX, CSS và HTML.

```powershell
npm run format:check
npm run format
npm exec -- prettier --write src/layout/ConsoleSidebar.jsx
```

`format:check` chỉ kiểm tra. `format` chuẩn hóa toàn bộ file frontend thuộc phạm vi. Trong giai đoạn chuyển tiếp, lệnh kiểm tra toàn bộ có thể báo các file cũ. Khi chỉ sửa một file, có thể lưu trong VS Code hoặc chạy Prettier với đường dẫn của file đó như ví dụ trên.

## Kiểm tra

```powershell
npm run lint
npm run build
```

Mở trực tiếp một URL console và kiểm tra việc quay lại đúng trang sau khi đăng nhập. Dùng Tab để đi tới panel Request / Response, dùng Enter hoặc Space để mở, rồi Tab vào vùng JSON để cuộn. Các thao tác mô phỏng chạy trong trình duyệt. Hai liên kết demo ở trang Tệp mở backend Development tại `https://localhost:7005`.
