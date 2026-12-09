# Phase 04 — Quản lý vai trò

## Phạm vi

Thay trang giới thiệu `/roles` bằng màn hình demo API Role V1. Màn hình hỗ trợ xem danh sách, tra cứu theo ID, tạo, sửa, xóa vai trò và gán hoặc gỡ permission của vai trò. Gán vai trò cho người dùng thuộc màn hình User.

Trong mã frontend hiện tại, `/roles` đã có trong sidebar, còn thông tin tài khoản và Request Panel đang dùng dữ liệu minh họa. Trước khi nối API thật, hoàn thành phiên đăng nhập, route guard và lớp gọi API chung của Phase 02. Dùng client sinh từ OpenAPI nếu Phase 02 đã thiết lập công cụ, hoặc dùng `fetch` qua lớp API chung theo quy ước frontend.

## Hợp đồng API

Các đường dẫn Role bên dưới có tiền tố `/api/v1/Role`. Quyền truy cập lấy từ metadata đang có hiệu lực trong `RoleController`.

| Thao tác | Method và đường dẫn | Dữ liệu gửi | Quyền hiện tại |
| --- | --- | --- | --- |
| Xem danh sách | `GET /GetAllRoles` | — | Admin |
| Tra cứu theo ID | `GET /GetRoleById` | Query `roleId` | Manager |
| Tạo | `POST /CreateRole` | JSON `{ name, description }` | Đã đăng nhập |
| Sửa | `PUT /UpdateRole` | JSON `{ roleId, name, description }` | Đã đăng nhập |
| Xóa | `DELETE /DeleteRole` | JSON `{ roleId }` | Đã đăng nhập |
| Gán permission | `PATCH /{roleId}/permissions` | JSON `{ permissionIds: [1, 2] }` | Đã đăng nhập |
| Gỡ permission | `DELETE /{roleId}/permissions/{permissionId}` | ID trong URL | Admin |

Danh sách đọc từ `value.roles`, tra cứu đọc từ `value.role`. Mỗi bản ghi gồm `roleId`, `name` và `description`. Các thao tác ghi trả về `Result` báo thành công, vì vậy sau khi tạo hoặc sửa cần tải lại dữ liệu mà tài khoản được phép xem.

Trước khi phát hành các thao tác ghi, chốt với chủ dự án quyền mong muốn cho tạo, sửa, xóa và đặc biệt là gán permission. Hiện chúng chỉ yêu cầu đăng nhập ở cấp controller. Nếu cần siết quyền, xử lý tại API sau khi được duyệt. UI dùng quyền để điều khiển thao tác hiển thị và xử lý `403` dựa trên phản hồi của API.

## Thứ tự triển khai

1. **Nối route và lớp gọi API.** Tạo `src/features/roles/RolePage.jsx` cùng module gọi API trong thư mục tính năng. Thay nội dung route có sẵn trong `App.jsx`. Dùng phiên chung để gửi Bearer token và Request Panel để hiển thị method, route, status, thời gian và phản hồi đã lọc.
2. **Làm hai luồng đọc.** Admin xem danh sách ID, tên và mô tả từ `GetAllRoles`. Manager có form nhập ID để gọi `GetRoleById`. Khi chọn một dòng để sửa, dùng dữ liệu đã có trên dòng vì tài khoản Admin có thể thiếu quyền Manager. Thể hiện trạng thái đang tải, danh sách rỗng và lỗi, kèm nút thử lại cho thao tác đọc.
3. **Thêm tạo, sửa và xóa.** Dùng chung form tên và mô tả cho tạo và sửa. Tên sau khi trim phải có từ 1 đến 256 ký tự, mô tả có thể bỏ trống và ID phải là số nguyên dương. Giữ dữ liệu nhập khi API báo lỗi, khóa nút gửi trong lúc chờ và yêu cầu xác nhận trước khi xóa. Xử lý thông báo tên trùng, vai trò hệ thống và vai trò đã được gán cho người dùng. Backend cho phép sửa mô tả của vai trò hệ thống khi giữ nguyên tên.
4. **Thêm gán và gỡ permission.** Form gán nhận một hoặc nhiều permission ID dương, loại ID trùng trước khi gửi. API gán thêm quyền và kiểm tra toàn bộ ID trước khi ghi. Form gỡ của Admin nhận một permission ID và xác nhận trước khi gửi. Có thể lấy danh mục để chọn ID qua `GET /api/v1/Permission/GetAllPermissions` khi tài khoản có quyền Admin. DTO đọc vai trò chỉ có ID, tên và mô tả, nên màn hình báo kết quả thao tác theo phản hồi API. Việc hiển thị danh sách quyền đang gán cần hợp đồng đọc riêng được duyệt.
5. **Nối trạng thái và thông báo.** Phân biệt `400` do dữ liệu nhập, `401` do xác thực, `403` do thiếu quyền, `404` do ID thiếu và lỗi nghiệp vụ do API trả về. Sau thao tác ghi thành công, làm mới dữ liệu đọc hiện tại nếu có và giữ thông báo thao tác riêng với lỗi tải lại.

## Checklist kiểm tra

- Chạy `npm run lint` và `npm run build` trong `frontend/INuStore.Web`.
- Mở trực tiếp `/roles` khi chưa đăng nhập. Sau khi đăng nhập, kiểm tra quay lại đúng route và Request Panel hiển thị request thật.
- Dùng tài khoản Admin chỉ có role Admin và tài khoản Manager chỉ có role Manager để kiểm tra quyền danh sách và tra cứu theo ID. Kiểm tra trạng thái khi phiên hết hạn.
- Tạo, sửa và xóa một vai trò thử nghiệm. Thử tên trống hoặc trùng, ID không tồn tại và xóa vai trò đã được gán cho người dùng. Kiểm tra UI giữ dữ liệu sau lỗi.
- Trên vai trò thử nghiệm, kiểm tra gán nhiều ID hợp lệ, xử lý ID không tồn tại, gán lại cùng ID và Admin gỡ một quyền. Đối chiếu request và phản hồi trong DevTools, bao gồm JSON body của `DELETE /DeleteRole`.
- Chạy kiểm tra trình duyệt với backend và database thử nghiệm đã xác nhận.
