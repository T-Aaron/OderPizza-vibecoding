# Pizza House

Web đặt pizza bằng **React/Vite, Express và PostgreSQL 17**. Khách chọn món, đặt hàng, tra cứu trạng thái; người nhận đơn đăng nhập để xử lý đơn. Bản demo local/Docker: chỉ dùng thông tin khách hàng giả.

## Chạy bằng Docker

Cần Docker Desktop đang chạy (Linux containers), Docker Compose v2.

```powershell
Copy-Item .env.example .env
```

Điền `STAFF_PASSWORD` (12–72 ký tự). Mật khẩu PostgreSQL mẫu chỉ dùng local. Nếu đổi `POSTGRES_PASSWORD`, cập nhật cả `DATABASE_URL` và các URL test; URL-encode ký tự đặc biệt trong URL. Không commit `.env`.

```sh
docker compose build
docker compose up -d db
docker compose run --rm app npm run migrate
docker compose run --rm app npm run seed
docker compose up -d app
```

Mở **http://localhost:3000**. Khu nhận đơn: **http://localhost:3000/staff**, dùng thông tin đăng nhập đã cấu hình. Migration chạy riêng, không tự chạy lúc khởi động. Seed chạy lại không tạo menu/tài khoản trùng và **không đổi mật khẩu tài khoản đã tồn tại**.

```sh
docker compose logs -f app
docker compose restart app
docker compose down
```

`down` giữ dữ liệu. **`docker compose down -v` xóa toàn bộ database**, gồm đơn và tài khoản; chỉ dùng khi chủ động muốn làm lại từ đầu, sau đó migrate/seed lại.

## Phát triển trên máy

Cần **Node.js 24 LTS**, npm và PostgreSQL 17. `.nvmrc` ghi phiên bản Node. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay `npm`.

```sh
npm ci
docker compose up -d db
npm run migrate
npm run seed
```

Đặt `APP_ORIGIN=http://localhost:5173` trong `.env`, chạy `npm run dev`, mở **http://localhost:5173**. Vite proxy `/api` sang Express cổng 3000. Dùng đúng `localhost`, không đổi sang `127.0.0.1`, vì các thao tác ghi kiểm tra origin.

Để chạy bản build, dừng dev, đặt lại `APP_ORIGIN=http://localhost:3000`:

```sh
npm run build
npm start
```

Có thể thay Docker database bằng PostgreSQL cài trên máy: tạo database `pizza` và cập nhật `DATABASE_URL`.

## Cấu trúc và kiến trúc

```text
apps/web/src/           React, giỏ hàng, tra cứu, khu nhận đơn, CSS responsive
apps/server/src/        API, nghiệp vụ, xác thực, PostgreSQL
apps/server/migrations/ Schema có phiên bản (node-pg-migrate)
apps/server/scripts/    Migration và seed
tests/unit/            Quy tắc tính giá, dữ liệu, chuyển trạng thái
tests/api/             HTTP API với pg-mem
tests/integration/     PostgreSQL thật: migration, rollback, concurrency
tests/e2e/             Hai vai trò trên Chromium
```

Express phục vụ bản build React và API cùng origin. Docker gồm app và database với named volume; dữ liệu không lưu trong filesystem app. Các bảng: `pizzas`, `orders`, `order_items`, `staff`, `sessions`, `order_history`.

## Nghiệp vụ

- Menu mẫu 6 món, giá nguyên VND; miễn phí giao hàng, thanh toán khi nhận hàng.
- Backend tự tính tiền theo giá database; đơn giữ tên món và giá tại lúc mua. Mỗi món 1–20 chiếc.
- Khách nhận mã đơn và **đường dẫn tra cứu riêng chứa token**. Mã `PZ-…` một mình không đủ tra cứu. Giữ kín đường dẫn; trình duyệt chỉ lưu token đơn gần nhất, không lưu thông tin liên hệ.
- Tra cứu và danh sách nội bộ tự cập nhật mỗi 10 giây. API khách không trả thông tin liên hệ.
- Trạng thái: **Chờ xác nhận → Đã xác nhận → Đang chuẩn bị → Đang giao → Hoàn thành**.
- Chỉ hủy ở hai trạng thái đầu; lý do 3–300 ký tự. Không mở lại đơn đã hoàn thành/hủy.
- Nếu mất mạng khi gửi đơn: form khóa nội dung và cho thử lại cùng yêu cầu. Không tải lại tab lúc chưa rõ kết quả; kiểm tra đơn gần nhất hoặc hỏi người nhận đơn trước khi đặt lại.
- Một tài khoản nội bộ; phiên 8 giờ, cookie HttpOnly/SameSite, logout vô hiệu hóa phiên trong database. Origin HTTPS sẽ bật Secure cookie.

## API

Thao tác ghi cần `Origin` khớp `APP_ORIGIN` và `Content-Type: application/json`. API nội bộ dùng cookie phiên.

| Endpoint                                      | Chức năng                                             |
| --------------------------------------------- | ----------------------------------------------------- |
| `GET /api/menu`                               | Menu đang bán                                         |
| `POST /api/orders`                            | Tạo đơn; header `Idempotency-Key` là UUID             |
| `GET /api/orders/lookup/:token`               | Tra cứu bằng token                                    |
| `POST /api/auth/login`                        | Body `username`, `password`                           |
| `GET /api/auth/me`                            | Kiểm tra phiên                                        |
| `POST /api/auth/logout`                       | Đăng xuất, body `{}`                                  |
| `GET /api/staff/orders?status=pending&page=1` | Lọc trạng thái, 20 đơn/trang; bỏ status để lấy tất cả |
| `GET /api/staff/orders/:id`                   | Chi tiết và lịch sử                                   |
| `PATCH /api/staff/orders/:id/status`          | Body `expectedStatus`, `status`, `reason` khi hủy     |
| `GET /healthz`, `GET /readyz`                 | Liveness; readiness trả `503` khi database lỗi        |

Body tạo đơn (lấy id món từ menu):

```json
{
  "customerName": "Khách Demo",
  "phone": "0900000000",
  "address": "123 Đường Demo",
  "note": "Không thêm ớt",
  "items": [{ "pizzaId": 1, "quantity": 2 }]
}
```

Giá client không được dùng. Tạo đơn/chi tiết/lịch sử trong transaction. Cùng key và nội dung trả đơn cũ (`200`), đơn mới trả `201`; thay nội dung với key cũ trả `409`. Cập nhật trạng thái khóa hàng và so `expectedStatus`, trả `409` nếu màn hình cũ. Các lỗi: `400` dữ liệu sai, `401` chưa đăng nhập, `403` origin sai, `404` không tìm thấy, `429` quá nhiều yêu cầu, `500` thông báo chung.

## Kiểm thử

```sh
npm run lint
npm run format:check
npm test
npm run build
```

Unit/API không cần database. Integration/E2E **xóa schema trong database test**. Tạo database riêng một lần:

```sh
docker compose exec db psql -U pizza -d postgres -c "CREATE DATABASE pizza_test;"
docker compose exec db psql -U pizza -d postgres -c "CREATE DATABASE pizza_e2e_test;"
```

Điền `TEST_DATABASE_URL` và `E2E_DATABASE_URL` trong `.env`:

```sh
npm run test:integration
npx playwright install chromium
npm run build
npm run test:e2e
```

E2E tự chạy app cổng **3100**, dùng database/tài khoản giả riêng. Không chạy hai bộ kiểm thử trên cùng database. Guard yêu cầu tên `pizza*_test` và từ chối tên trùng `DATABASE_URL`. pg-mem chỉ kiểm tra HTTP; transaction/concurrency được kiểm tra trên PostgreSQL thật. Chưa đặt ngưỡng coverage tổng thể.

Các ca kiểm tra: giá server, dữ liệu sai, gửi lại đơn, phân quyền, hết phiên/logout, chuyển/hủy trạng thái, rollback khi lưu món lỗi, cạnh tranh cập nhật và luồng khách → nhận đơn → khách thấy hoàn thành.

Kiểm tra persistence sau Docker: tạo đơn, chạy `docker compose restart db app`, tra cứu lại. Dừng db rồi gọi `/readyz` để kiểm tra `503`; bật db trở lại sau đó.

## Giới hạn và xử lý lỗi

- Chưa có thanh toán online, đăng nhập khách, quản lý nhân viên/menu, GCP, CI/CD hoặc backup tự động.
- Demo một app instance; rate limit ở bộ nhớ, chưa phải cấu hình production.
- Log JSON chỉ có request ID, method, status và thời gian; không log body, cookie, điện thoại, địa chỉ hoặc URL token. Khi lỗi, kiểm tra health/readiness, log app rồi database.
- Seed giữ nguyên mật khẩu tài khoản cũ; đổi `.env` sau seed không đổi mật khẩu database.
- Khi lỗi kết nối, kiểm tra URL/cổng/mật khẩu: trong Docker dùng hostname `db`, trên máy dùng `localhost`.
- Không dùng `down -v` để sửa lỗi thông thường hoặc cập nhật app.
