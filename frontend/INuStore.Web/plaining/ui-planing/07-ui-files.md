# UI 07 — Files

## Ba tab tải lên

| Tab | Luồng duyệt |
| --- | --- |
| **Tải trực tiếp** | Tab mặc định. Dùng nút chọn tệp HTML, nhận một tệp và hiển thị tên, dung lượng. Mô phỏng gửi lên API, sau đó hiển thị kết quả và nút sao chép ID. |
| **Presigned URL** | Mô phỏng **Lấy URL**, **Tải tệp lên S3** và **Xác nhận hoàn tất**. Hiển thị bước hiện tại và lỗi tương ứng. Có liên kết mở demo Development `/upload-test` trong tab mới. |
| **Multipart Upload** | Mô phỏng **Tạo phiên**, **Tải các phần** và **Hoàn tất**. Hiển thị số phần đã tải trên tổng số phần, trạng thái từng phần và thao tác thử lại phần lỗi hoặc hủy phiên. Có liên kết mở demo Development `/multipart-upload-test` trong tab mới. |

## Tải xuống theo ID

Đặt form **Tải xuống theo ID** bên dưới ba tab tại `/files`. Khi tải lên thành công, nút **Dùng ID này** điền kết quả vào form. Hiển thị lỗi khi ID sai định dạng hoặc không tìm thấy tệp. Che URL S3 đã ký trong Request Panel.

## Tiêu chí duyệt

- Duyệt từng tab với thao tác chọn hoặc đổi tệp, lỗi giữa luồng và hoàn tất. Thử tải lại một phần và hủy phiên multipart.
- Kiểm tra sao chép hoặc chuyển ID sang form tải xuống, các trạng thái của form và liên kết mở từng demo.

## Quy ước bản duyệt

- Dùng khung console và Request Panel hiện tại. Dữ liệu và thao tác ghi được mô phỏng. Ghi rõ dữ liệu minh họa trong Request Panel và che thông tin xác thực.
- Dùng nhãn rõ ràng, hỗ trợ bàn phím, khóa gửi lặp khi đang chờ và giữ nội dung form nếu lưu lỗi.
- Duyệt trên desktop trước khi nối API thật.
