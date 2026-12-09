# Phase 01 — Giao diện INuStore Web

## Kết quả muốn thấy

Thay trang mẫu Vite bằng giao diện console có thể duyệt trong trình duyệt khi backend tắt. Phase 00 là bản thiết kế khung console. Phase 01 dựng khung đó và hai màn hình Auth ở mức giao diện. Phase 02 nối đăng ký, đăng nhập và phiên thật.

## Màn hình

| Đường dẫn | Nội dung | Tương tác giao diện |
| --- | --- | --- |
| `/login` | Tên đăng nhập, mật khẩu, nút Đăng nhập và liên kết Đăng ký | Nhập liệu để xem form, chuyển sang đăng ký bằng liên kết. |
| `/register` | Tên đăng nhập, email, mật khẩu, gợi ý quy tắc mật khẩu và nút Đăng ký | Nhập liệu để xem form, quay lại đăng nhập bằng liên kết. |
| `/` | Tổng quan với liên kết tới demo phân trang người dùng, phân quyền và tải tệp | Đi đến từng mục từ tổng quan hoặc sidebar. |
| `/users`, `/roles`, `/permissions`, `/parameters`, `/files`, `/api-lab` | Tiêu đề và mô tả ngắn cho từng mục | Sidebar đánh dấu trang đang mở. |
| Đường dẫn khác | Trang 404 | Có liên kết về tổng quan. |

## Phạm vi

- Hai form có chung bố cục một cột, nhãn rõ ràng, autocomplete phù hợp và focus dễ thấy. Gợi ý đăng ký ghi quy tắc mật khẩu 8–72 ký tự, dùng chữ ASCII hoặc số.
- Console gồm thanh trên, sidebar và vùng nội dung. Dùng tên tài khoản minh họa trên thanh trên. Nút Đăng nhập, Đăng ký và Đăng xuất xuất hiện ở trạng thái vô hiệu hóa, kèm ghi chú ngắn về Phase 02.
- Panel Request / Response dùng ví dụ tĩnh có nhãn **Dữ liệu minh họa**, gồm method, route, HTTP status, thời gian và JSON. Mở và đóng bằng chuột hoặc bàn phím. JSON dài cuộn trong panel.
- Dùng nền sáng và màu xanh cho thao tác chính. Ở cửa sổ hẹp, chuyển sidebar lên phía trên nội dung và giữ form vừa chiều rộng.
- Phase 01 chỉ triển khai JSX, CSS, điều hướng và tương tác hiển thị. Phase 02 phụ trách gửi form, validation nghiệp vụ, API, proxy, Orval, JWT, route guard và quản lý phiên. Mọi trang Phase 01 mở trực tiếp ở chế độ xem trước.

## Cấu trúc dự kiến

Dùng React, JSX, Vite, npm và CSS thuần. Dùng React Router Declarative Mode theo Phase 00 sau khi thư viện được duyệt.

```text
src/
├── main.jsx
├── App.jsx
├── index.css
├── components/
│   └── RequestPanel.jsx
├── layout/
│   └── ConsoleLayout.jsx
└── features/
    ├── auth/
    │   ├── AuthLayout.jsx
    │   ├── LoginPage.jsx
    │   └── RegisterPage.jsx
    └── overview/
        └── OverviewPage.jsx
```

Giữ các trang giới thiệu và trang 404 trong cấu hình route cho đến khi chúng có nội dung riêng.

## Thứ tự triển khai

1. Thay màn hình mẫu Vite và khai báo các route xem trước.
2. Dựng console, tổng quan và các trang giới thiệu. Kiểm tra trạng thái sidebar và route 404.
3. Dựng bố cục form Auth và nối liên kết giữa hai màn hình.
4. Thêm panel minh họa, hoàn thiện focus bàn phím và CSS cho màn hình hẹp.
5. Cập nhật README với lệnh chạy và danh sách URL xem trước.

## Nghiệm thu

- Chạy `npm ci`, `npm run lint` và `npm run build` trong `frontend/INuStore.Web`.
- Khi backend tắt, mở trực tiếp `/`, `/login`, `/register`, `/users` và một URL sai. Kiểm tra liên kết điều hướng, mục sidebar đang chọn và trang 404.
- Dùng Tab qua form và các liên kết. Mở panel bằng bàn phím và kiểm tra JSON dài cuộn trong vùng riêng.
- Thu hẹp cửa sổ để kiểm tra bố cục. Trong Network, xác nhận các thao tác xem trước không gọi `/api`.
