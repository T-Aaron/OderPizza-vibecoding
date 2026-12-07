# Pizza House

Web đặt pizza bằng **React/Vite, Express và PostgreSQL 17**. Khách chọn món, đặt hàng, tra cứu trạng thái; người nhận đơn đăng nhập để xử lý đơn. Bản demo local/Docker: chỉ dùng thông tin khách hàng giả.

## Chạy bằng Docker

Cần Docker Desktop đang chạy (Linux containers), Docker Compose v2.

```powershell
Copy-Item .env.example .env
```

Điền `STAFF_PASSWORD` (ít nhất 12 ký tự, tối đa **72 byte UTF-8**). Mật khẩu có tiếng Việt hoặc emoji có thể chiếm nhiều byte cho mỗi ký tự; hệ thống từ chối đầu vào quá giới hạn, không tự cắt ngắn.

Tạo mật khẩu database runtime ngẫu nhiên, tối thiểu 24 ký tự, ví dụ bằng Node.js 24:

```sh
node -e "console.log(require('node:crypto').randomBytes(24).toString('hex'))"
```

Đặt chuỗi đó vào `APP_DATABASE_PASSWORD`, đồng thời thay phần `replace_with_random_runtime_password` trong `DATABASE_URL` và `DOCKER_DATABASE_URL`. Hai URL này dùng role **`pizza_app`**. `MIGRATION_DATABASE_URL` và `DOCKER_MIGRATION_DATABASE_URL` dùng tài khoản quản trị **`pizza`**; mật khẩu quản trị mẫu chỉ dùng local. Nếu đổi `POSTGRES_PASSWORD`, cập nhật các URL migration và URL test tương ứng, không dùng nó làm mật khẩu runtime.

Trong URL, mã hóa ký tự đặc biệt của mật khẩu, ví dụ `@` thành `%40`; các biến mật khẩu riêng giữ giá trị gốc. Không commit `.env` hoặc sao chép URL thật vào issue/log.

```sh
docker compose up -d --build --wait
```

Mở **http://localhost:3000**. Khu nhận đơn: **http://localhost:3000/staff**, dùng `STAFF_USERNAME` và `STAFF_PASSWORD` trong `.env`.

Compose dùng project name `pizza-house` với hai dịch vụ chạy lâu dài: `db` (PostgreSQL 17) và `app` (React/Express, Node.js 24). Dịch vụ `setup` dùng cùng image app, chạy migration, seed và cấp quyền runtime rồi thoát với mã `0`; đây là trạng thái bình thường. App chỉ khởi động sau khi database healthy và setup thành công. Setup không xóa đơn, không tạo menu/tài khoản trùng và **không đổi mật khẩu tài khoản đã tồn tại**. App chỉ nhận URL của `pizza_app`, không nhận URL quản trị hoặc mật khẩu nhân viên.

| Biến                               | Mục đích                                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`                | Mật khẩu PostgreSQL gốc, dùng khi khởi tạo volume mới                               |
| `APP_DATABASE_PASSWORD`            | Mật khẩu riêng của `pizza_app`, tối thiểu 24 ký tự                                  |
| `DOCKER_DATABASE_URL`              | Kết nối runtime từ app container bằng `pizza_app`; hostname `db`                    |
| `DATABASE_URL`                     | Kết nối runtime trên máy bằng `pizza_app`; hostname `localhost`                     |
| `MIGRATION_DATABASE_URL`           | URL quản trị cho CLI migration/seed/setup trên máy                                  |
| `DOCKER_MIGRATION_DATABASE_URL`    | URL quản trị chỉ cấp cho setup container; hostname `db`                             |
| `STAFF_USERNAME`, `STAFF_PASSWORD` | Tài khoản được tạo bởi seed; không cập nhật tài khoản cũ                            |
| `APP_ORIGIN`, `PORT`               | Dùng khi chạy Node trên máy; Compose cố định `http://localhost:3000` và cổng `3000` |

App và database chỉ mở cổng trên `127.0.0.1`; thiết bị khác không truy cập được. Cấu hình này phục vụ local, chưa phải triển khai public có domain/HTTPS. Với volume đã tồn tại, đổi `POSTGRES_PASSWORD` trong `.env` không tự đổi mật khẩu PostgreSQL.

Kiểm tra trạng thái và readiness:

```powershell
docker compose ps -a
Invoke-RestMethod http://localhost:3000/readyz
```

```sh
docker compose logs --tail=100 app db setup
docker compose restart app
docker compose down
```

`down` giữ dữ liệu. **`docker compose down -v` xóa toàn bộ database**, gồm đơn và tài khoản; chỉ dùng khi chủ động muốn làm lại từ đầu, sau đó migrate/seed lại.

Sau khi sửa code, chạy lại `docker compose up -d --build --wait`; `restart` không build lại image. Nếu cần chạy lại setup thủ công, đợi db healthy rồi dùng `docker compose run --rm setup`. Không chạy song song nhiều tiến trình setup. Nếu chỉ chạy database để phát triển local, dùng `docker compose up -d --wait db` rồi chạy migration/seed bằng npm như bên dưới.

## Phát triển trên máy

Cần **Node.js 24 LTS**, npm và PostgreSQL 17. `.nvmrc` ghi phiên bản Node. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay `npm`.

```sh
npm ci
docker compose up -d db
npm run setup
```

Đặt `APP_ORIGIN=http://localhost:5173` trong `.env`, chạy `npm run dev`, mở **http://localhost:5173**. Vite proxy `/api` sang Express cổng 3000. Dùng đúng `localhost`, không đổi sang `127.0.0.1`, vì các thao tác ghi kiểm tra origin.

Để chạy bản build, dừng dev, đặt lại `APP_ORIGIN=http://localhost:3000`:

```sh
npm run build
npm start
```

Có thể thay Docker database bằng PostgreSQL cài trên máy: tạo database `pizza` và cập nhật `DATABASE_URL`.

`npm run setup` dùng `MIGRATION_DATABASE_URL`, chạy migration/seed và cấp quyền runtime. `npm run migrate` và `npm run seed` cũng dùng URL migration, không fallback sang `DATABASE_URL`. Khi dùng PostgreSQL trên máy, cần cấu hình cả URL quản trị và runtime; tài khoản chạy setup cần quyền tạo/cấp role.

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

Các URL test dùng tài khoản quản trị **trên database test** vì migration/reset cần DDL. Kiểm thử quyền tạo role runtime riêng; server E2E kết nối bằng `pizza_e2e_app` với cùng bộ quyền hạn chế như app thật. Không dùng URL runtime của database `pizza` làm URL test.

Các ca kiểm tra: giá server, dữ liệu sai, gửi lại đơn, phân quyền, hết phiên/logout, chuyển/hủy trạng thái, rollback khi lưu món lỗi, cạnh tranh cập nhật và luồng khách → nhận đơn → khách thấy hoàn thành.

Kiểm tra persistence sau Docker: tạo đơn, chạy `docker compose restart db app`, tra cứu lại. Dừng db rồi gọi `/readyz` để kiểm tra `503`; bật db trở lại sau đó.

## Giới hạn và xử lý lỗi

### Quyền database và cập nhật bảo mật

- `pizza_app` chỉ đọc menu/tài khoản; đọc, tạo và xóa phiên; đọc/tạo đơn, chi tiết và lịch sử. Trên đơn hàng chỉ được cập nhật `status`, `cancellation_reason`, `updated_at`.
- Runtime không được tạo database/role/bảng/temp table, truncate, xóa đơn, sửa thông tin khách hoặc đọc migration ledger. Tài khoản `pizza` giữ quyền quản trị/migration; không cấp credentials đó cho app.
- Setup cấp lại quyền theo danh sách tường minh, không đổi ownership hoặc migration lịch sử. Bảng mới cần được đánh giá quyền riêng; không tự cấp quyền cho mọi bảng tương lai.
- Trước khi áp dụng trên volume đã có dữ liệu, sao lưu database, `.env`, Compose và image ID vào thư mục local bị Git bỏ qua. Không dùng `down -v` để chuyển quyền. Dùng URL quản trị cũ để tạo/cấp quyền `pizza_app`, xác minh kết nối/quyền trước khi chuyển URL runtime.
- Nếu rollout lỗi, dừng app và giữ bản sao lưu. Có thể khôi phục cấu hình/image trước đó để chẩn đoán; không tự restore dump đè lên database đang dùng. Không chạy cấu hình quyền rộng ra public.
- Hash bcrypt không cho biết mật khẩu gốc từng vượt 72 byte hay chưa. Seed không đổi hash cũ; nếu tài khoản dùng mật khẩu vượt giới hạn, cần đặt lại riêng sau khi được chủ tài khoản cho phép.
- Kế hoạch và kết quả: [security hardening](agents/security-hardening.md). Quy tắc backend: [backend coding rules](agents/backend-coding-rules.md).

### Phạm vi demo

- Chưa có thanh toán online, đăng nhập khách, quản lý nhân viên/menu, GCP, CI/CD hoặc backup tự động.
- Demo một app instance; rate limit ở bộ nhớ, chưa phải cấu hình production.
- Log JSON chỉ có request ID, method, status và thời gian; không log body, cookie, điện thoại, địa chỉ hoặc URL token. Khi lỗi, kiểm tra health/readiness, log app rồi database.
- Seed giữ nguyên mật khẩu tài khoản cũ; đổi `.env` sau seed không đổi mật khẩu database.
- Khi lỗi kết nối, kiểm tra URL/cổng/mật khẩu: trong Docker dùng hostname `db`, trên máy dùng `localhost`.
- Không dùng `down -v` để sửa lỗi thông thường hoặc cập nhật app.
