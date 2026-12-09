# UI 02 — Đăng nhập và đăng ký

## Bố cục

Dùng lại `AuthLayout` và hai màn hình mẫu ở `/login` và `/register`. Mỗi trang có form một cột, nút chính và liên kết chuyển sang form còn lại. Bản duyệt mô phỏng kết quả gửi form và trạng thái đăng nhập.

## Đăng nhập

- Hiển thị **Tên đăng nhập**, **Mật khẩu**, nút **Đăng nhập** và liên kết **Đăng ký**. Hai trường đều bắt buộc.
- Khi gửi, đổi nhãn nút thành **Đang đăng nhập…** và khóa gửi lặp. Nếu sai thông tin, hiển thị lỗi chung ngay trong form, giữ tên đăng nhập và đưa focus về trường mật khẩu.
- Khi thành công, mở lại trang console mà người dùng đã yêu cầu trước đó. Nếu mở thẳng trang đăng nhập, chuyển về **Tổng quan**. Thanh tài khoản hiển thị tên đăng nhập và nút **Đăng xuất**.

## Đăng ký

- Hiển thị **Tên đăng nhập**, **Email**, **Mật khẩu**, nút **Đăng ký** và liên kết **Đăng nhập**. Hiển thị hướng dẫn mật khẩu ngay dưới trường nhập.
- Tên đăng nhập dài 3–50 ký tự, dùng chữ cái ASCII, chữ số, dấu chấm, gạch dưới hoặc gạch ngang. Email tối đa 254 ký tự. Mật khẩu dài 8–72 ký tự, dùng chữ cái ASCII hoặc chữ số.
- Hiển thị lỗi định dạng cạnh trường. Nếu tên đã được dùng hoặc gửi thất bại, giữ tên đăng nhập và email để người dùng sửa. Khi thành công, quay về **Đăng nhập**, điền sẵn tên đăng nhập và hiện thông báo **Đăng ký thành công**.

## Tiêu chí duyệt

- Mở trực tiếp một trang console khi chưa đăng nhập. Duyệt chuyển đến form, quay lại đúng trang sau khi đăng nhập và trở về form khi đăng xuất.
- Duyệt đăng ký thành công, dữ liệu sai định dạng, tên đăng nhập trùng, đăng nhập sai và lỗi kết nối mô phỏng. Sau lỗi, người dùng có thể sửa và gửi lại.
- Dùng bàn phím để chuyển trường và gửi form. Kiểm tra nhãn, focus và thông báo lỗi. Nếu xem kết quả mẫu trong Request Panel, panel ghi rõ dữ liệu minh họa và che mật khẩu, access token và refresh token.

## Kế hoạch liên quan

- [Plan 02 — Tích hợp đăng nhập, đăng ký và phiên](02-login-and-register.md)
- [Plan 02.1 — Refresh và revoke token](02.1-refresh-and-revoke-token.md)
