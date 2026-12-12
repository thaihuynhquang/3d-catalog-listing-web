# Oak & Atlas — Danh mục nội thất (Frontend)

> **Repo này được xây dựng bằng [Claude Code](https://claude.com/claude-code)** (trợ lý lập trình AI của Anthropic).
> Claude Code viết mã nguồn, test và tài liệu. Tôi chịu trách nhiệm hiểu đề bài, phân tích yêu cầu, đưa ra các
> quyết định kỹ thuật và đọc hiểu source code. Chi tiết ở mục [Sử dụng AI và mã tái sử dụng](#sử-dụng-ai-và-mã-tái-sử-dụng).

Frontend React + Vite + TanStack Query cho Phiro mock backend, gồm 3 trang:

1. **Catalog** (`/`): toàn bộ 10.000 sản phẩm, có infinite scrolling, tìm kiếm theo tên và lazy loading ảnh.
2. **Chi tiết sản phẩm** (`/products/:productId`): trình xem 360° (đủ 36 góc; xoay bằng kéo, thanh trượt hoặc
   bàn phím; zoom bằng pinch hoặc Ctrl + cuộn; kéo để di chuyển ảnh khi zoom) và nút khởi chạy job xuất bản render.
3. **Jobs** (`/jobs`): mọi job kèm trạng thái (Queued, In progress, Completed, Cancelled, Failed), thanh tiến độ
   và nút hủy.

Ứng dụng chạy trên desktop, tablet và điện thoại.

> **Demo phải chạy với backend fork của tôi:**
> [thaihuynhquang/phiro-mock-backend](https://github.com/thaihuynhquang/phiro-mock-backend), nhánh `main`.
> Backend gốc ([Phiro-An/phiro-mock-backend](https://github.com/Phiro-An/phiro-mock-backend)) thiếu 2 API mà
> frontend cần. Với backend gốc, trang Jobs báo lỗi và không cập nhật trạng thái job, còn trang sản phẩm mở bằng link
> trực tiếp chỉ hiện ID thay cho tên. Chi tiết ở mục [Backend đã thay đổi gì](#backend-đã-thay-đổi-gì).

---

## Yêu cầu

- Node.js **22+** và npm **10+**
- Docker Desktop kèm Docker Compose (để chạy backend, và tùy chọn để chạy frontend)

## 1. Chạy backend

Dùng backend fork của tôi, nhánh `main`:
[thaihuynhquang/phiro-mock-backend](https://github.com/thaihuynhquang/phiro-mock-backend). Không dùng backend gốc
`Phiro-An/phiro-mock-backend` (xem [Backend đã thay đổi gì](#backend-đã-thay-đổi-gì)). Clone hai repo nằm cạnh nhau:

```bash
git clone https://github.com/thaihuynhquang/phiro-mock-backend.git
git clone https://github.com/thaihuynhquang/3d-catalog-listing-web.git frontend
```

```
3d-catalog-listing-web/
├── phiro-mock-backend/   # API (FastAPI, Docker)
└── frontend/             # project này
```

1. Tải file ZIP thư viện ảnh từ thư mục Google Drive ghi trong đề bài.
2. Giải nén sao cho có file `phiro-mock-backend/assets/manifest.json`.
3. Khởi chạy API:

   ```bash
   cd phiro-mock-backend
   docker compose up --build -d
   curl http://localhost:8000/health   # {"status":"ok","assets_loaded":10000}
   ```

4. Dừng API bằng `docker compose down`.

Sau khi kéo code backend mới (ví dụ API `GET /api/assets/{asset_id}`), container cũ vẫn chạy code cũ và trả `404`
cho API mới. Build lại bằng `docker compose up --build -d`. Muốn chạy backend không cần Docker (có tự tải lại khi
sửa code), xem README của backend, mục "Chạy không cần Docker".

### Backend đã thay đổi gì

So với backend gốc `Phiro-An/phiro-mock-backend`, bản fork thêm 2 API cho frontend này. Các API cũ và dữ liệu trả
về của chúng không đổi.

| Thay đổi | PR | Frontend dùng ở đâu | Nếu chạy với backend gốc |
| --- | --- | --- | --- |
| Thêm `GET /api/jobs`: trả về mọi job mà service đang giữ, mới nhất trước, kèm `label`. `POST /api/jobs` giờ lưu `label` (trước đây kiểm tra rồi bỏ đi). | [#1](https://github.com/thaihuynhquang/phiro-mock-backend/pull/1) | Trang Jobs và badge số job trên menu | `GET /api/jobs` trả `405`: trang Jobs báo "Couldn’t refresh job statuses", không cập nhật trạng thái và chỉ hiện job đã lưu trong `localStorage` của trình duyệt |
| Thêm `GET /api/assets/{asset_id}`: trả về một sản phẩm với các trường giống một item của `GET /api/assets`, hoặc `404 not_found` nếu ID không tồn tại. | [#2](https://github.com/thaihuynhquang/phiro-mock-backend/pull/2) | Trang sản phẩm khi mở bằng link trực tiếp (chưa tải Catalog) | API trả `404`: trang chỉ hiện ID thay cho tên, bộ sưu tập, trạng thái và ngày thêm |

Thay đổi khác, không ảnh hưởng tới API:

- `test_real_library` từng kiểm tra ảnh 200×200, nhưng thư viện ảnh được cung cấp là 500×500. Test giờ so kích
  thước với `manifest.json`.
- `./assets/` (thư viện ảnh đã giải nén) được bỏ qua trong git.
- README backend có thêm hướng dẫn build lại container, chạy không cần Docker và chạy test.

Chạy test backend: `cd phiro-mock-backend && uv run --group dev pytest`.

## 2. Chạy frontend (môi trường phát triển)

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Vite dev server chuyển tiếp (proxy) `/api` và `/img` tới `http://localhost:8000`, nên trình duyệt gọi API cùng
origin. Nếu API chạy ở cổng khác, copy `.env.example` thành `.env.local` rồi sửa:

```bash
API_PROXY_TARGET=http://localhost:8001
```

Dừng dev server bằng `Ctrl+C`.

## 3. Chạy test

```bash
cd frontend
npm test               # Vitest + Testing Library + MSW, chạy một lần
npm run test:watch     # chế độ watch
npm run typecheck      # TypeScript
npm run lint           # oxlint
```

Test không cần backend: MSW giả lập API.

| Phạm vi | File |
| --- | --- |
| API client, định dạng lỗi, chính sách retry khi gặp 429 / `Retry-After` | `src/lib/api.test.ts` |
| Tính toán bố cục lưới (≥ 10 sản phẩm trên desktop) | `src/features/catalog/gridLayout.test.ts` |
| Catalog: trang đầu, ảnh lazy / ưu tiên, phân trang bằng cursor, tìm kiếm có debounce, trạng thái rỗng và lỗi | `src/features/catalog/CatalogPage.test.tsx` |
| Tính toán 360°: thứ tự tải dần, frame đã tải gần nhất, kéo xoay, giới hạn zoom / pan | `src/features/product/frameMath.test.ts` |
| Trang sản phẩm: thông tin từ cache Catalog hoặc từ API khi mở link trực tiếp, mọi góc qua thanh trượt, 404, nút job bị khóa tới khi backend xác nhận, lỗi | `src/features/product/ProductPage.test.tsx` |
| Lưu job: quy tắc gộp, lưu trữ, đánh dấu hết hạn | `src/features/jobs/jobArchive.test.ts` |
| Trang Jobs: trạng thái, tiến độ, polling, xác nhận hủy, 409, giữ job sau khi backend xóa, badge trên menu | `src/features/jobs/JobsPage.test.tsx` |

## 4. Build production

```bash
npm run build          # kiểm tra kiểu rồi ghi ra dist/
npm run preview        # phục vụ dist/ tại http://localhost:4173, dùng cùng proxy API
```

## 5. Chạy frontend bằng Docker (bonus)

Image build ứng dụng và phục vụ bằng nginx. nginx cũng proxy `/api` và `/img` tới backend.

```bash
cd frontend
docker compose up --build -d        # http://localhost:8080
docker compose down                 # dừng
```

Tùy chọn: `WEB_PORT=3000` đổi cổng. `BACKEND_URL=http://host.docker.internal:8001` trỏ tới API khác.

Image tự chạy `npm run build` bên trong, không cần build trên máy trước. Sau khi sửa code, chạy lại
`docker compose up --build -d` để build image mới. Nếu vẫn thấy bản cũ:

```bash
docker compose build --no-cache && docker compose up -d
docker compose logs -f              # xem log nginx
```

Kiểm tra nhanh: mở thẳng http://localhost:8080/products/ast_04321 (không qua Catalog). Trang phải hiện tên sản
phẩm. Nếu chỉ hiện `Product ast_04321`, backend đang chạy bản cũ: build lại backend như ở mục 1.

---

## Cách hoạt động

### Hiệu năng trang Catalog (10.000 sản phẩm)

- **Phân trang bằng cursor với `useInfiniteQuery`.** Mỗi request lấy 100 sản phẩm (`next_cursor` gửi lại nguyên
  vẹn). Tìm kiếm mới thì bắt đầu lại, không gửi cursor. Trang tiếp theo được tải khi người dùng còn cách cuối
  danh sách 4 hàng.
- **Ảo hóa theo window (`@tanstack/react-virtual`).** DOM chỉ chứa các hàng đang hiển thị và thêm 3 hàng dự phòng
  (khoảng 60 thẻ trên desktop), kể cả khi đã cuộn hết 10.000 sản phẩm. Chiều cao mỗi hàng là cố định và được tính
  sẵn, nên không cần đo và không bị xô lệch bố cục (CLS 0 trên Chrome).
- **Ảnh.** `loading="lazy"` và `decoding="async"` từ hàng thứ hai trở đi; hai ảnh đầu dùng `fetchpriority="high"`
  để cải thiện LCP. `width`/`height` và `aspect-ratio` giữ sẵn chỗ cho ảnh.
- **Tìm kiếm.** Ô nhập có debounce 300 ms, từ khóa lưu trên URL (`?q=`), kết quả cũ vẫn hiển thị
  (`placeholderData: keepPreviousData`) cho tới khi có kết quả mới. Request cũ bị hủy.
- **Quay lại (Back)** trả về đúng vị trí cuộn cũ; dữ liệu lấy từ cache của TanStack Query.
- **Giới hạn request.** Backend cho phép 120 request mỗi phút. Khi gặp `429`, ứng dụng thử lại sau thời gian ghi
  trong `Retry-After`.
- **Tách code.** Trang sản phẩm và trang Jobs là lazy route.

### Trình xem 360°

- 36 frame là ảnh PNG 1920×1920 (khoảng 1 MB mỗi ảnh). Ảnh được tải 4 ảnh một lúc theo thứ tự từ thô đến mịn
  (0°, 180°, 90°, 270°, …), nên xoay thô được gần như ngay lập tức, rồi mượt dần khi có thêm frame. Khi một frame
  chưa tải xong, góc gần nhất đã tải sẽ được hiển thị.
- Frame được giải mã ngoài main thread bằng `createImageBitmap`, thu nhỏ về kích thước hiển thị và vẽ lên
  `<canvas>`. Cách này giúp xoay mượt và giới hạn bộ nhớ. Khi zoom, frame độ phân giải đầy đủ được hiển thị đè lên.
- Điều khiển: kéo (chuột, bút hoặc chạm), thanh trượt (phím mũi tên; mọi góc từ 0° đến 350°), tự xoay, nút zoom,
  pinch, Ctrl/⌘ + cuộn, double-click, và kéo để di chuyển ảnh khi đang zoom. Trên màn hình cảm ứng, vuốt dọc vẫn
  cuộn trang (`touch-action: pan-y`).

### Thông tin sản phẩm

- Tên, bộ sưu tập, trạng thái và ngày thêm lấy từ cache của Catalog (hoặc state của link), nên mở từ Catalog thì
  hiện ngay mà không cần request.
- Khi mở bằng link trực tiếp (chưa tải Catalog), trang gọi `GET /api/assets/{asset_id}` một lần và giữ kết quả
  trong cache. Trong lúc chờ, hoặc nếu request lỗi, trang hiển thị ID sản phẩm thay cho tên; trình xem 360° không
  phụ thuộc vào request này.

### Jobs

- **Khởi chạy:** nút bị khóa và hiện "Sending request…" cho tới khi backend trả `202`. Sau đó hiện thông báo
  "Request accepted. Job … is queued." kèm link tới trang Jobs.
- **Trạng thái:** gọi `GET /api/jobs` định kỳ mỗi 1,5 giây trên trang Jobs (mỗi 5 giây ở trang khác, để cập nhật
  badge trên menu), và chỉ khi còn job đang chờ hoặc đang chạy.
- **Hủy:** nút bị khóa trong lúc gửi request; hiện "Sending cancellation request…" rồi
  "Cancellation received. The job stopped at N%.". Trường hợp `409` (job đã kết thúc trước đó) có giải thích riêng.
- **Job không bao giờ tự biến mất.** Backend xóa job đã kết thúc sau 10 phút. Frontend lưu trạng thái cuối cùng của
  mọi job vào `localStorage` và đánh dấu job đã bị xóa là "Removed from the server after completion". Vì vậy, job đã
  bị backend xóa chỉ còn hiển thị trên trình duyệt đã từng thấy nó.

### Khả năng truy cập (accessibility)

Landmark ngữ nghĩa và skip link, thẻ `<search>` với ô `type="search"` có nhãn, `<progress>` và
`<input type="range">` gốc của trình duyệt, thông báo `role="status"` khi job được xác nhận, kiểu focus dễ thấy,
vùng chạm tối thiểu 44 px, và hỗ trợ `prefers-reduced-motion`.

## Cấu trúc project

```
src/
├── components/          Layout, trang lỗi, badge trạng thái
├── features/
│   ├── catalog/         lưới vô hạn, tìm kiếm, tính toán bố cục
│   ├── product/         trang sản phẩm, trình xem 360°, nút job
│   └── jobs/            trang Jobs, polling, lưu job vào localStorage
├── lib/                 API client, query client, kiểu dữ liệu, hook
├── styles/global.css    design token và style dùng chung
└── test/                MSW server, dữ liệu mẫu, hàm render cho test
```

## Hạn chế đã biết


## Sử dụng AI và mã tái sử dụng

- **Repo này được xây dựng bằng Claude Code** (Anthropic). Claude Code viết mã nguồn, test và tài liệu.
- **Phần việc của tôi:** hiểu đề bài, phân tích yêu cầu, đưa ra các quyết định kỹ thuật và đọc hiểu source code.
- Không tái sử dụng mã từ project khác. Project bắt đầu từ template React + TypeScript chính thức của
  `npm create vite`.
