# Security hardening trước khi triển khai GCP

## Phạm vi và nguyên tắc

- Sửa giới hạn mật khẩu bcrypt, sau đó tách quyền database cho runtime.
- Áp dụng trên volume Docker hiện tại theo yêu cầu; giữ nguyên dữ liệu và mật khẩu nhân viên.
- Giữ JavaScript, API, cookie và luồng nghiệp vụ. Không thay migration lịch sử.
- Không xóa/reset database hoặc volume. Không đưa credentials, dump hoặc token vào Git/log.
- Ghi nhận trạng thái container trước khi làm và khôi phục trạng thái đó sau xác minh.

## 1. Mật khẩu

- [x] Dùng helper chung kiểm tra giới hạn 72 byte UTF-8 cho seed và đăng nhập.
- [x] Giữ bcrypt cost, không trim/chuẩn hóa/cắt ngắn mật khẩu.
- [x] Đầu vào đăng nhập vượt giới hạn trả lỗi 400 theo cấu trúc hiện tại.
- [x] Regression test: ASCII/Unicode hợp lệ, ranh giới 72 byte, hai chuỗi khác hậu tố vượt giới hạn.

## 2. Database

- [x] Sao lưu database, cấu hình và trạng thái ban đầu vào thư mục local đã được Git bỏ qua.
- [x] Tài khoản `pizza` chỉ dùng cho quản trị/migration/setup; `pizza_app` dùng cho runtime.
- [x] Runtime chỉ đọc menu/tài khoản; thao tác phiên; tạo/đọc đơn, chi tiết, lịch sử; cập nhật cột trạng thái.
- [x] Runtime không có superuser, tạo role/database, DDL, truncate, xóa đơn hoặc quyền migration ledger.
- [x] SQL phân quyền nằm trong repository riêng, do setup gọi; cấp quyền có thể chạy lại.
- [x] URL runtime/migration tách riêng cho local và Docker. App không nhận credentials quản trị.
- [x] Mật khẩu runtime tạo ngẫu nhiên trong `.env`, mã hóa đúng trong URL, không thay credentials cũ trước khi kiểm tra quyền mới thành công.

## 3. Kiểm chứng và bàn giao

- [x] Unit/API, integration và E2E pass; negative tests quyền database pass trên database test riêng.
- [x] Lint, format check và Docker build pass.
- [x] So sánh dữ liệu và hash nhân viên trước/sau, không tạo đơn thử trên database đang dùng.
- [x] Xác minh app healthy với runtime role và khôi phục trạng thái container ban đầu.
- [x] README và `.env.example` mô tả cấu hình mới, giới hạn mật khẩu và cách khôi phục.

## Lưu ý vận hành

Hash bcrypt không cho biết mật khẩu gốc có từng bị cắt ngắn hay không. Không tự đổi mật khẩu tài khoản cũ; nếu mật khẩu cũ vượt 72 byte, cần thực hiện quy trình đặt lại riêng với sự cho phép của chủ tài khoản.

## Kết quả

Hoàn tất ngày 2026-12-07.

- 36 unit/API test, 20 integration test và 3 E2E test đều pass (59 tổng cộng).
- Lint, format check và Docker build bằng Node.js 24 pass.
- Negative test xác nhận runtime không tạo role/database/bảng/temp table, drop/truncate/xóa đơn, sửa thông tin khách, thêm menu hoặc đọc migration ledger.
- E2E chạy đủ luồng đặt và xử lý đơn bằng role hạn chế trên database test riêng.
- Đã áp dụng role `pizza_app` vào database Docker hiện tại sau khi sao lưu. App được xác minh healthy, frontend/menu trả 200 và API nội bộ trả 401 khi chưa đăng nhập.
- So sánh SHA-256 nội dung của cả 7 bảng trước/sau cho kết quả giống nhau, gồm hash nhân viên và migration records. Không tạo đơn thử trên database đang dùng.
- Archive pg_dump được kiểm tra đọc table of contents thành công; chưa thực hiện restore đè dữ liệu.
- Container app không chứa URL migration, mật khẩu quản trị, mật khẩu nhân viên hoặc biến mật khẩu dùng để cấp role.
- Docker ban đầu đang dừng; đã khôi phục app/db về trạng thái dừng sau kiểm tra.
- Backup và metadata khôi phục nằm trong `.tools/backups/security-*`, bị Git/Docker build bỏ qua. Không đưa nội dung backup vào commit hoặc chia sẻ công khai.
- Đã tách helper mật khẩu, vòng đời pool và repository tìm/đọc đơn. Quy tắc trong [backend coding rules](backend-coding-rules.md).

### Khôi phục khi cần

Dừng app trước khi can thiệp. Metadata local ghi image ID cũ, cấu hình `.env`/Compose trước rollout và trạng thái container. Có thể dùng các bản này để quay lại cấu hình/image cũ trong lúc chẩn đoán; bản cũ có quyền database rộng nên không dùng để triển khai public. Không tự nạp dump đè lên database: chỉ restore khi thực sự cần, đã xác nhận dữ liệu và có sự cho phép của chủ dự án.

### Việc để dành cho GCP

HTTPS/domain, cookie Secure theo môi trường, Secret Manager, IAM tối thiểu và cấu hình proxy/rate limit khi chạy nhiều instance chưa nằm trong đợt thay đổi này.
