# UI 04 — Role

## Danh sách, tra cứu và panel

- `/roles` hiển thị bảng **ID**, **Tên**, **Mô tả** cho Admin. Nút **Tạo vai trò** và thao tác trên từng dòng mở panel bên phải. Manager có form **Tra cứu theo ID** riêng, theo quyền đọc của API hiện tại.
- Panel hỗ trợ xem, tạo và sửa vai trò. Xóa qua hộp xác nhận ghi tên vai trò. Mô phỏng lỗi tên trùng, vai trò hệ thống và vai trò đang được gán cho người dùng.
- Trong panel, Admin chọn permission theo tên và ID từ danh mục. **Gán quyền** cho chọn nhiều mục. **Gỡ quyền** chọn một mục và yêu cầu xác nhận. Sau khi gửi, hiển thị mục vừa thao tác và kết quả. Bản duyệt dùng bộ chọn và kết quả thao tác vì API đọc Role chưa trả danh sách quyền đang gán.
- Dùng [Plan 04 — Quản lý vai trò](04-role.md) để đối chiếu API khi tích hợp. Chốt quyền thực thi các thao tác ghi ở bước đó, đặc biệt là gán permission.

## Tiêu chí duyệt

- Duyệt riêng góc nhìn Admin và Manager, gồm danh sách, trạng thái rỗng, tra cứu ID, lỗi và thiếu quyền.
- Thử tạo, sửa, hủy xóa, gán nhiều permission và gỡ một permission. Kiểm tra thông báo kết quả và dữ liệu form khi thao tác lỗi.

## Quy ước bản duyệt

- Dùng khung console và Request Panel hiện tại. Dữ liệu và thao tác ghi được mô phỏng. Ghi rõ dữ liệu minh họa trong Request Panel và che thông tin xác thực.
- Dùng nhãn rõ ràng, hỗ trợ bàn phím, khóa gửi lặp khi đang chờ và giữ nội dung form nếu lưu lỗi.
- Duyệt trên desktop trước khi nối API thật.
