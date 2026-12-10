# AGENTS.md — INuStore Web

## 1. Tổng quan dự án

- Xây console responsive để người học backend .NET thực hành. Register gọi API qua Vite proxy. Login và console dùng dữ liệu demo trong trình duyệt.
- Triển khai theo thứ tự Auth, User, Role, Permission, Application Parameter và Files.
- Đối chiếu Swagger/OpenAPI và mã nguồn ASP.NET Core để xác nhận route, payload và phân quyền. Backend xác thực bằng JWT Bearer.
- Viết luồng React dễ theo dõi cho người mới. Khi bàn giao, giải thích ngắn thao tác trên UI gọi API nào.

## 2. Lệnh thường dùng

Chạy từ `frontend/INuStore.Web`.

```powershell
npm ci
npm run dev
npm run build
npm run lint
npm run format:check
```

- Format file đang sửa bằng Prettier khi lưu hoặc chỉ định đường dẫn file qua npm. Chỉ chạy `npm run format` khi đã có yêu cầu chuẩn hóa toàn bộ frontend.
- **TODO: Test** — Điền lệnh sau khi test runner được duyệt và khai báo.
- **TODO: Typecheck** — Chốt có cần kiểm tra kiểu cho JavaScript hay không. Repo hiện dùng JSX và chưa có lệnh typecheck.
- **TODO: Sinh API client** — Điền công cụ, nguồn OpenAPI, thư mục đầu ra và lệnh chạy sau khi được duyệt.

## 3. Tech stack cố định

| Hạng mục | Công nghệ |
| --- | --- |
| Ngôn ngữ và giao diện | JavaScript, JSX, React |
| Build và package manager | Vite, npm |
| Điều hướng | React Router Declarative Mode theo Plan 00 |
| Styling | Tailwind CSS v4 với token neutral và font hệ thống trong src/index.css |
| UI và thông báo | shadcn/ui Radix Nova sinh JSX vào `src/components/ui`. Dùng Lucide và Toaster Sonner chung. |
| State | React state cho form và hộp thoại, Zustand cho dữ liệu demo dùng chung, URL cho phân trang Users |
| API | Axios qua lớp gọi API chung `src/lib/api.js`. Dùng client sinh từ OpenAPI sau khi công cụ được duyệt. |
| Cache dữ liệu API | TanStack Query với client dùng chung trong `src/lib/queryClient.js` |
| Form | Register dùng React Hook Form, Zod và validation từ backend. Các form demo dùng HTML constraint validation. |
| Lint | ESLint hiện có |

- **KHÔNG thêm, thay hoặc tự nâng cấp thư viện khi chưa hỏi chủ dự án.** Kiểm tra `package.json` trước khi dùng hoặc cài React Router.
- Đọc Plan 00–02 để biết thiết kế đã chốt. Dùng `package.json` và mã nguồn để xác nhận phần đã triển khai.

## 4. Cấu trúc thư mục

Tạo thư mục khi có tính năng đầu tiên cần dùng.

```text
src/
├── main.jsx         # Khởi động React và router
├── routes.jsx       # Khai báo route
├── index.css        # Kiểu chữ, bố cục và trạng thái dùng chung
├── layout/          # Khung console, sidebar và thanh tài khoản
├── components/      # Component dùng chung như RequestPanel
└── features/       # Màn hình và logic riêng theo tính năng
    ├── overview/
    └── auth/
plaining/            # Kế hoạch theo phase, giữ nguyên tên thư mục
```

- Đặt code chỉ phục vụ một tính năng trong thư mục của tính năng đó. Chuyển component lên `components/` khi có nơi sử dụng thứ hai.
- Đặt lớp gọi API chung và client sinh tự động theo quy ước được duyệt khi chốt công cụ OpenAPI.

## 5. Quy ước code

- Write new frontend code in English, including identifiers, comments, and internal error messages. Follow the screen's language for UI copy.
- Đặt tên component theo `PascalCase`, ví dụ `LoginPage.jsx`. Đặt tên hàm và biến theo `camelCase`, ví dụ `submitLogin`.
- Tách component theo trách nhiệm, ví dụ tách `RequestPanel` khỏi khung console. Giữ các phần nhỏ chỉ dùng một lần cạnh màn hình.
- Tách custom hook khi cần tái sử dụng logic có state hoặc effect. Đặt tên bắt đầu bằng `use` và đặt hook cạnh tính năng đang dùng.
- Dùng selector đọc dữ liệu và action từ store bộ nhớ `src/layout/demoStore.js`. Cập nhật dữ liệu theo cách bất biến. Reset phiên, dữ liệu và kết quả demo khi đăng xuất.
- Dùng `@/` để import từ `src/` thay cho đường dẫn đi lên bằng `../`. Dùng `./` cho file cùng thư mục.
- Thể hiện riêng trạng thái đang tải, rỗng, thành công và lỗi khi màn hình gọi API. Cho phép thử lại khi thao tác có thể gửi lại an toàn.
- Kiểm tra dữ liệu trước khi đọc thuộc tính từ phản hồi API. Dùng kiểu cụ thể khi bổ sung JSDoc hoặc công cụ kiểm tra kiểu.

## 6. Quy tắc gọi API

- Gọi API qua client đã sinh khi client có mặt. Dùng `apiRequest` từ `@/lib/api.js` cho các request JSON viết tay. Xử lý lỗi HTTP và `Result` trong interceptor Axios của lớp này.
- Dùng TanStack Query để quản lý cache dữ liệu API dùng chung. `queryFn` gọi API qua client của dự án.
- Lấy contract từ OpenAPI và DTO backend khi cần đối chiếu. Dùng contract sinh tự động khi có generator.
- Login chấp nhận tài khoản demo và mật khẩu mẫu. Quyền Admin và Manager ở console dùng dữ liệu phiên demo. Nếu triển khai xác thực thật, tập trung quản lý phiên và gắn `Authorization: Bearer` ở lớp gọi API.
- Bổ sung refresh và revoke trong lớp quản lý phiên khi luồng đó được duyệt. Xử lý `401` là lỗi xác thực hoặc phiên và `403` là thiếu quyền.
- Gọi URL tương đối `/api/...` từ UI. Đọc địa chỉ backend từ biến môi trường trong cấu hình proxy Vite. Ghi tên biến trong README khi triển khai.
- Che mật khẩu, access token và refresh token trước khi lưu hoặc hiển thị request/response trong panel.

## 7. UI và form

- Dùng component shadcn/ui đã có cho sidebar, bảng, tab, form và hộp thoại. Giữ nhãn trường hiển thị, bảng cuộn ngang khi hẹp và trả focus về nút mở khi đóng hộp thoại.
- Áp dụng ràng buộc đầu vào theo DTO và validator backend. Đặt schema Zod cạnh form trong file riêng. Đưa lỗi API về trường tương ứng khi xác định được.
- Khai báo schema cho từng form sau khi chủ dự án duyệt công cụ schema validation. Giữ quy tắc kiểm tra ở một chỗ cho mỗi form.
- Khóa gửi lặp khi request đang chạy. Giữ dữ liệu có thể sửa lại khi form báo lỗi.

## 8. Testing

- Kiểm tra Register thành công và lỗi tại trường qua Vite proxy với backend mô phỏng. Kiểm tra quyền, CRUD và upload demo khi backend tắt.
- Dùng checklist trong plan và kiểm tra trên trình duyệt khi chưa có test runner. Ghi rõ kết quả thực tế và phụ thuộc cần có.
- Khi đã có test runner và được chủ dự án cho phép sửa test, viết test hồi quy cho lỗi được sửa và test hành vi chính cho thay đổi auth, form hoặc phân quyền. Đặt test cạnh tính năng theo quy ước đã chốt.

## 9. Quy trình làm việc

1. Đọc plan của phase, code frontend liên quan và controller, DTO, validator backend trước khi sửa.
2. Chia việc thành thay đổi nhỏ, đi theo luồng từ màn hình đến API và giữ diff trong phạm vi yêu cầu.
3. Chạy `npm run lint` và `npm run build`. Chạy thêm typecheck và test khi repo có lệnh tương ứng.
4. Báo ngắn gọn phần đã sửa, lệnh đã chạy và phần còn cần xác minh.

## 10. Ranh giới

### ✅ Luôn làm

- Đọc hướng dẫn gốc của repo và đối chiếu hành vi API với mã nguồn hiện tại.
- Kiểm tra quyền yêu cầu theo từng API trước khi nối UI.
- Kiểm tra thay đổi trong luồng thao tác thực tế trước khi báo xong.

### ⚠️ Hỏi tôi trước

- Hỏi trước khi thêm hoặc đổi thư viện, đổi cấu trúc thư mục, sửa cấu hình build hoặc đổi cách xác thực.
- Hỏi trước khi cài generator, thêm test runner, sửa file test, đổi hợp đồng API hoặc chạy backend Development với database chưa xác nhận.

### 🚫 Không bao giờ

- Commit secret hoặc lưu thông tin xác thực vào fixture, log hay panel demo.
- Sửa file sinh tự động bằng tay.
- Dùng `any`, `@ts-ignore` hoặc tắt rule để bỏ qua lỗi lint hay lỗi kiểu.
- Thêm abstraction cho nhu cầu giả định hoặc làm lại phần ngoài phạm vi task.

## TODO cần chốt

- **TODO:** Chọn generator OpenAPI, nguồn spec, thư mục đầu ra và lệnh sinh client.
- **TODO:** Chốt công cụ và lệnh test, typecheck nếu cần bổ sung.
