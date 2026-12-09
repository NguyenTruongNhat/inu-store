# UI 06 — Application Parameter

## Tra cứu và chỉnh sửa

- `/parameters` dành cho Admin, ưu tiên ô **Tra cứu theo key**. Khi tìm thấy, hiển thị key, giá trị và nút **Sửa**.
- Nút **Tạo tham số** mở panel bên phải. Luồng sửa dùng cùng bố cục, với key ở chế độ chỉ đọc.
- Dùng ô văn bản nhiều dòng cho giá trị. Giữ nguyên nội dung đã nhập, kể cả xuống dòng và khoảng trắng. Cho phép giá trị rỗng và ghi rõ khi hiển thị kết quả.

## Tiêu chí duyệt

- Thử tra cứu, tạo và cập nhật. Kiểm tra key không tồn tại, key trùng, giá trị dài, nhiều dòng hoặc rỗng.
- Mô phỏng lỗi lưu để xác nhận giá trị đang nhập được giữ lại. Kiểm tra trạng thái đang tải và thiếu quyền.

## Quy ước bản duyệt

- Dùng khung console và Request Panel hiện tại. Dữ liệu và thao tác ghi được mô phỏng. Ghi rõ dữ liệu minh họa trong Request Panel và che thông tin xác thực.
- Dùng nhãn rõ ràng, hỗ trợ bàn phím, khóa gửi lặp khi đang chờ và giữ nội dung form nếu lưu lỗi.
- Duyệt trên desktop trước khi nối API thật.
