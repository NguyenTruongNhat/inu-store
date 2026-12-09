# Phase 00 — Khung giao diện INuStore API Demo Console

## Kết quả muốn thấy

Thay màn hình mẫu Vite bằng khung console chạy độc lập trên desktop. Khi mở `/`, người xem thấy bố cục sau đăng nhập và hiểu sẽ demo backend ở đâu. Phase 00 mô tả thiết kế. Phase 01 dựng giao diện với dữ liệu minh họa có nhãn. Phase 02 gắn phiên đăng nhập thật vào khung này.

## Bố cục

| Vùng | Nội dung Phase 00 | Hành vi dự kiến |
| --- | --- | --- |
| Thanh trên | Tên INuStore và khu vực tài khoản | Hiện trạng thái xem trước. Phase 02 thay bằng tên đăng nhập và thao tác đăng xuất. |
| Sidebar | Tổng quan, Người dùng, Vai trò, Quyền, Tham số, Tệp, API Lab | Hiện rõ mục đang chọn. Các mục thuộc phase sau dẫn đến trang giới thiệu ngắn về tính năng và API dự kiến. |
| Tổng quan | Các lối vào luồng demo phân trang người dùng, phân quyền và tải tệp | Mỗi lối vào mô tả thao tác người xem có thể thử khi phase tương ứng hoàn thành. |
| Request / Response | Panel thu gọn ở cuối vùng nội dung | Có một ví dụ ghi rõ là minh họa. Khi mở panel, hiển thị HTTP method, route, status, thời gian và JSON đã định dạng. Phase 02 dùng khung này để hiển thị kết quả xác thực đã che dữ liệu nhạy cảm. |

Dùng sidebar gọn, nền sáng, vùng nội dung trắng và màu xanh cho thao tác chính. Ưu tiên khả năng đọc bảng và JSON trên desktop. Các nút có nhãn rõ và trạng thái focus. Panel thu gọn được bằng bàn phím và JSON dài cuộn trong vùng riêng.

## Các bước triển khai

1. Giữ React, Vite và JavaScript hiện có. Bổ sung React Router ở Declarative Mode. Dùng CSS thuần và phần tử HTML gốc.
2. Tạo khung điều hướng dùng chung cho `/`, `/users`, `/roles`, `/permissions`, `/parameters`, `/files` và `/api-lab`. Đường dẫn không khớp hiển thị trang 404 có liên kết về tổng quan.
3. Thay nội dung Vite bằng tổng quan và các trang giới thiệu. Tạo panel Request / Response với mẫu `GET /api/v1/User/GetAllUsers?pageIndex=1&pageSize=10`.
4. Tách khung và panel thành component vì chúng sẽ xuất hiện trên nhiều màn hình. Giữ trang giới thiệu trong cấu hình route cho tới khi từng trang có nghiệp vụ riêng.
5. Cập nhật README về cách chạy và mục đích từng phase.

```text
src/
├── main.jsx                 # Khởi động React và BrowserRouter
├── App.jsx                  # Khai báo route
├── index.css                # Kiểu chữ, bố cục và trạng thái chung
├── layout/
│   └── ConsoleLayout.jsx    # Thanh trên, sidebar và vùng nội dung
├── components/
│   └── RequestPanel.jsx     # Hiển thị thông tin request và response
└── features/
    └── overview/
        └── OverviewPage.jsx
```

## Phạm vi các phase tiếp theo

| Phase | Màn hình và API trọng tâm |
| --- | --- |
| 01 — Web UI | Giao diện xem trước cho console, đăng nhập và đăng ký. |
| [02 — Auth](02-ui-login-and-register.md) | Đăng ký, đăng nhập, bảo vệ route và hiển thị phiên trong console. |
| [03 — User](03-ui-user.md) | Danh sách theo trang với `GetAllUsers`, tải thêm với `GetUsersLazy` và thao tác vai trò trên từng user. |
| [04 — Role](04-ui-role.md) | Quản lý vai trò và gán hoặc gỡ quyền của vai trò. `GetAllRoles` yêu cầu Admin, còn `GetRoleById` yêu cầu Manager. |
| [05 — Permission](05-ui-permission.md) | Quản lý danh mục quyền qua `PermissionController` bằng tài khoản Admin. |
| [06 — Application Parameter](06-ui-application-parameter.md) | Tra cứu theo key, tạo và cập nhật qua `ApplicationParameterController` bằng tài khoản Admin. |
| [07 — Files](07-ui-files.md) | Upload buffered, tải theo ID và sử dụng các demo presigned URL và multipart có sẵn. |

## Nghiệm thu

- Chạy `npm ci`, `npm run lint` và `npm run build` trong `frontend/INuStore.Web`.
- Mở bản dev trên desktop, kiểm tra toàn bộ liên kết sidebar, trạng thái mục đang chọn và trang 404.
- Mở và đóng panel bằng bàn phím. Kiểm tra JSON dài cuộn trong panel và mọi ví dụ đều có nhãn minh họa.
- Mở Network để xác nhận các trang Phase 00 hoạt động khi backend tắt.
