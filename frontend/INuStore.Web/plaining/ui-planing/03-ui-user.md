# UI 03 — User

## Danh sách và chi tiết

- `/users` hiển thị ID, tên đăng nhập và email. Có hai tab **Theo trang** và **Tải thêm**. Mặc định mở **Theo trang**, hiển thị số trang, tổng số bản ghi và nút trước/sau. **Tải thêm** nối kết quả vào bảng và báo khi đã hết dữ liệu. Mỗi tab giữ trạng thái riêng khi chuyển qua lại.
- Chọn một dòng để mở trang chi tiết `/users/:userId`. Trang hiển thị thông tin người dùng, danh sách vai trò hiện tại và thao tác thêm, gỡ hoặc thay danh sách vai trò. Hiển thị các thay đổi cần xác nhận khi thay thế, kể cả khi danh sách mới rỗng.
- Mục **Quyền của người dùng** chỉ hiển thị cho Admin. Phạm vi phase này gồm danh sách User, quản lý vai trò và xem quyền.

## Tiêu chí duyệt

- Chuyển tab và quay lại đúng trang hoặc vị trí trong danh sách sau khi xem chi tiết. Mở trực tiếp trang chi tiết bằng URL.
- Kiểm tra trạng thái đang tải, danh sách rỗng, lỗi tải và thiếu quyền. Thử thêm, gỡ, thay danh sách vai trò, hủy thao tác và lưu thất bại. Xác nhận thao tác luôn áp dụng đúng người dùng đã chọn.

## Quy ước bản duyệt

- Dùng khung console và Request Panel hiện tại. Dữ liệu và thao tác ghi được mô phỏng. Ghi rõ dữ liệu minh họa trong Request Panel và che thông tin xác thực.
- Dùng nhãn rõ ràng, hỗ trợ bàn phím, khóa gửi lặp khi đang chờ và giữ nội dung form nếu lưu lỗi.
- Duyệt trên desktop trước khi nối API thật.
