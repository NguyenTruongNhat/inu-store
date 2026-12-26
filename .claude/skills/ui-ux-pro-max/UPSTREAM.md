# Nguồn bộ skill UI UX Pro Max

- Repository: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- Commit được khóa: `56ea9cf174ed86786187daa9de0e6247cb0747e4`
- Thư mục nguồn: `.claude/skills/ui-ux-pro-max`
- Ngày cài: 2026-10-15 (Asia/Bangkok).
- Đích dùng chung: `.agents/skills/ui-ux-pro-max` trong dự án.
- Công cụ cài: `skill-installer/scripts/install-skill-from-github.py`, với `--ref 56ea9cf174ed86786187daa9de0e6247cb0747e4` và `--method download`.
- Giấy phép: MIT; file `LICENSE` được lấy nguyên bản từ gốc repository tại cùng commit.

## Điều chỉnh tương thích Codex

Chỉ điều chỉnh `SKILL.md`:

1. Thay 11 đường dẫn script dành riêng cho Claude bằng `<skill-dir>/scripts/search.py`; hướng dẫn lấy thư mục tuyệt đối từ vị trí `SKILL.md` do Codex cung cấp.
2. Thêm `-B` vào các ví dụ gọi Python để tránh ghi bytecode vào bộ skill dùng chung.
3. Bổ sung cách xác nhận Python 3, dùng interpreter bundled của host Codex khi cần và cú pháp PowerShell cho executable có đường dẫn đầy đủ.
4. Thay tham chiếu README không nằm trong bộ skill bằng liên kết đến tài liệu cài đặt của dự án.

Giữ nguyên frontmatter, quy trình thiết kế, scripts, dữ liệu CSV và tài liệu tham khảo upstream. Không bổ sung cấu hình hoặc dependency global.

## Kiểm chứng nguồn

Đối chiếu thành công toàn bộ **73 file** đã nhập với Git blob SHA-1 trong cây của commit nói trên trước khi điều chỉnh. Mọi file upstream ngoài `SKILL.md` giữ nguyên byte; hai file `LICENSE` và `UPSTREAM.md` được bổ sung phục vụ phân phối và truy xuất nguồn.

Git blob SHA-1 của `SKILL.md` upstream trước khi điều chỉnh: `41f8e2fd7f8c568228d0b55186ebe3f7b4007377`.

Hướng dẫn dùng chung và cập nhật: [docs/ui-ux-pro-max.md](../../../docs/ui-ux-pro-max.md).
