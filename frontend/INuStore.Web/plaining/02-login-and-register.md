# Phase 02 — Đăng ký, đăng nhập và phiên trong console

## Kết quả muốn thấy

Người dùng mở console, được chuyển đến trang đăng nhập, đăng ký nếu cần, rồi dùng tài khoản mới để vào tổng quan. Thanh trên hiển thị tên đăng nhập và nút đăng xuất. Panel Request / Response cho phép xem kết quả của các API xác thực ngay trong lúc demo.

## Luồng màn hình

| Điểm vào | Giao diện và hành vi |
| --- | --- |
| `/login` | Form tên đăng nhập và mật khẩu, nút Đăng nhập, liên kết Đăng ký. Từ trang đăng ký thành công, điền sẵn tên đăng nhập. |
| `/register` | Form tên đăng nhập, email và mật khẩu. Hiện quy tắc mật khẩu bên dưới trường. Đăng ký thành công thì quay lại `/login` kèm thông báo. |
| Route thuộc console | Khi chưa có phiên, chuyển đến `/login` và giữ đường dẫn nội bộ đã yêu cầu. Sau khi đăng nhập, quay lại đường dẫn đó hoặc mở `/` nếu vào từ trang login. |
| `/` sau đăng nhập | Dùng khung đã dựng ở Phase 01, hiển thị tên đăng nhập, các lối vào demo và panel Request / Response. |
| Đăng xuất | Xóa phiên trong bộ nhớ và dữ liệu request của phiên, rồi chuyển về `/login`. Tải lại trang cũng kết thúc phiên cục bộ. |

Khi đã đăng nhập, truy cập `/login` hoặc `/register` sẽ về tổng quan. Hai form dùng cùng kiểu trình bày một cột, nhãn hiển thị, autocomplete phù hợp, focus rõ và vùng thông báo cho trình đọc màn hình.

## Hợp đồng API

| Thao tác | Request | Xử lý kết quả |
| --- | --- | --- |
| Đăng ký | `POST /api/v1/Auth/Register` với `userName`, `email`, `password` | Chuyển sang đăng nhập khi HTTP thành công và `isSuccess` là `true`. |
| Đăng nhập | `POST /api/v1/Auth/Login` với `userName`, `password` | Tạo phiên khi HTTP thành công, `isSuccess` là `true` và `value.accessToken` có giá trị. |
| Đăng xuất | Xóa phiên cục bộ | Kịch bản thử `RevokeToken` và `RefreshToken` thuộc nhóm Auth và có thể trình diễn trong API Lab. |

- Đăng ký kiểm tra các trường bắt buộc. Username dài 3–50 ký tự và dùng chữ ASCII, số, dấu chấm, gạch dưới hoặc gạch ngang. Email đúng định dạng, tối đa 254 ký tự. Mật khẩu dài 8–72 ký tự, dùng chữ ASCII hoặc số. Form đăng nhập kiểm tra các trường bắt buộc và hiển thị lỗi theo phản hồi backend.
- Giữ access token, tên đăng nhập và trạng thái phiên trong React state. Chuyển access token vào lớp gọi API khi request cần Bearer. Thông tin phân quyền của từng tính năng sẽ được gắn vào UI ở phase của tính năng đó.
- Panel ghi method, route, status, thời gian và dữ liệu phản hồi đã lọc. Che mật khẩu trong payload và access token, refresh token trong phản hồi trước khi đưa vào panel. Giữ metadata đã lọc từ lần đăng nhập qua lần chuyển trang để người xem có thể mở panel ngay tại tổng quan.

## Stack Phase 02

| Phần | Công nghệ |
| --- | --- |
| Giao diện và build | React 19, JavaScript/JSX, Vite, npm và CSS thuần |
| Điều hướng | React Router Declarative Mode và route guard |
| Gọi API | Orval sinh client TypeScript dùng Fetch API từ Swagger V1 |
| Phiên đăng nhập | React Context và state chia sẻ phiên giữa route guard, màn hình và thanh điều hướng |
| Form | HTML constraint validation và ánh xạ lỗi backend về từng trường |
| Kiểm tra | ESLint, Vite build và kiểm thử thủ công |

### Sinh client với Orval

- Thêm Orval làm dev dependency và khai báo lệnh `npm run api:generate`. Đọc tài liệu OpenAPI từ `http://localhost:6000/swagger/v1/swagger.json`. Xác nhận database Development trước khi chạy API vì startup tự áp dụng migration.
- Dùng cấu hình `client: 'fetch'` và lọc đúng hai operation POST `/api/v1/Auth/Login` và `/api/v1/Auth/Register`. Sinh vào `src/api/generated/` và lưu đầu ra cùng mã nguồn để build frontend khi backend tắt. Giữ màn hình ở JSX và chạy lại lệnh sinh client khi hợp đồng thay đổi. [Orval Fetch](https://orval.dev/docs/guides/fetch/)
- Giữ URL request tương đối để Vite proxy xử lý. Dùng lớp API chung để đo thời gian, giữ HTTP status, xử lý `Result` và lọc dữ liệu trước khi đưa vào panel. Gắn Bearer ở lớp này cho request cần xác thực.
- Đối chiếu schema sinh ra với DTO và response thực tế. Các action auth hiện trả `IActionResult`, nên Swagger có thể thiếu kiểu body. Khi gặp trường hợp đó, kiểm tra cấu trúc response ở lớp API chung, gồm `isSuccess` và `value.accessToken` cho đăng nhập. Giữ lớp kiểm tra bên ngoài thư mục sinh tự động.

## Xử lý trạng thái và lỗi

| Trạng thái | Hành vi UI |
| --- | --- |
| Đang gửi | Đổi nhãn nút, khóa gửi lặp cho tới khi request hoàn tất. |
| Validation từ API | Đưa lỗi trong `errors[]` về trường tương ứng khi nhận diện được mã trường. Đưa lỗi còn lại vào vùng thông báo của form. |
| Đăng nhập trả 401 | Hiển thị lỗi thông tin đăng nhập ngay trên form, giữ tên đăng nhập để người dùng thử lại. |
| Lỗi nghiệp vụ khi đăng ký | Hiển thị `detail` nếu phản hồi có trường này. Giữ username và email để người dùng sửa. |
| Mất kết nối, 5xx hoặc sai định dạng | Hiển thị thông báo phù hợp và bật lại nút gửi. Panel giữ HTTP status nếu đã nhận được phản hồi. |

## Thứ tự triển khai

1. Cấu hình Vite proxy `/api` đến `http://localhost:6000`. Frontend gọi URL tương đối.
2. Cấu hình Orval, sinh client auth và nối với lớp API chung để đọc kết quả, đo thời gian và cung cấp metadata cho panel.
3. Tạo form đăng ký và đăng nhập trong `features/auth/`. Tách cấu hình gọi Auth API để thấy rõ request đi từ form tới backend.
4. Nối React state với route guard và khung console. Kiểm tra chuyển trang sau đăng ký, đăng nhập và đăng xuất.
5. Cập nhật README với lệnh sinh client, cách chạy frontend và backend, cùng yêu cầu SQL Server và Redis.

## Nghiệm thu

- Chạy `npm ci`, `npm run lint` và `npm run build`.
- Chạy `npm run api:generate` khi Swagger sẵn sàng, xác nhận client có đúng hai operation. Tắt backend và kiểm tra lại `npm run build`.
- Đăng ký tài khoản demo, xác nhận tên đăng nhập được điền sẵn, rồi đăng nhập. Mở panel ở trang tổng quan và kiểm tra route, status, thời gian và dữ liệu đã che.
- Mở trực tiếp `/users` khi chưa đăng nhập. Đăng nhập và xác nhận quay lại `/users`. Đăng xuất, thử nút Back và tải lại trang để kiểm tra route guard.
- Thử tên đăng nhập trùng, email sai định dạng, mật khẩu sai quy tắc, đăng nhập sai và backend tắt. Kiểm tra vị trí lỗi, khả năng gửi lại và nhấn liên tiếp chỉ tạo một request đang xử lý.
- Kiểm tra gửi form bằng bàn phím và dùng DevTools để đối chiếu route, payload và việc token chỉ nằm trong bộ nhớ của ứng dụng.

## Công nghệ cân nhắc ở các phase sau

| Công nghệ | Khi cân nhắc |
| --- | --- |
| Vitest + React Testing Library, thêm MSW khi cần | Tự động hóa kiểm tra route guard, submit và các lỗi API. MSW giúp mô phỏng phản hồi ở tầng HTTP. |
| TanStack Query | Khi có các danh sách User, Role và Permission cần cache theo trang hoặc bộ lọc và tải lại sau khi lưu. |
| React Hook Form + Zod | Khi form có nhiều trường, ràng buộc liên trường hoặc trường động. |
| TanStack Table | Khi nhiều màn hình dùng chung chức năng lọc, sắp xếp, phân trang phía server hoặc chọn dòng. |
| Playwright | Khi cần kiểm tra luồng xuyên suốt, chẳng hạn đăng nhập, tìm người dùng và gán vai trò. |
