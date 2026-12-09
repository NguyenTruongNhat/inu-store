# UI 05 — Permission

## Danh mục và panel

- `/permissions` dành cho Admin, có bảng **ID**, **Tên**, **Mô tả**. Một ô lọc tìm tên chứa từ khóa hoặc ID khớp chính xác trên dữ liệu đã tải. Có nút xóa bộ lọc và trạng thái khi bộ lọc không tìm thấy kết quả.
- Chọn dòng để xem chi tiết trong panel bên phải. **Tạo quyền** và **Sửa quyền** dùng chung bố cục form tên và mô tả. Xóa qua hộp xác nhận hiển thị tên quyền.

## Tiêu chí duyệt

- Thử lọc theo tên, theo ID và xóa bộ lọc. Kiểm tra khác biệt giữa danh mục rỗng và bộ lọc không có kết quả.
- Duyệt tạo, sửa, hủy xóa, lỗi tên trùng và lỗi khi xóa quyền đang được gán cho vai trò. Kiểm tra dữ liệu form khi lưu lỗi và trạng thái thiếu quyền.

## Quy ước bản duyệt

- Dùng khung console và Request Panel hiện tại. Dữ liệu và thao tác ghi được mô phỏng. Ghi rõ dữ liệu minh họa trong Request Panel và che thông tin xác thực.
- Dùng nhãn rõ ràng, hỗ trợ bàn phím, khóa gửi lặp khi đang chờ và giữ nội dung form nếu lưu lỗi.
- Duyệt trên desktop trước khi nối API thật.
