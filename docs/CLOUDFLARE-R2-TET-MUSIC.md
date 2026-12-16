# Cấu hình Cloudflare R2 cho nhạc nền trang Đếm ngược Tết

Tài liệu này dùng cho nhánh `fix/tet-google-drive-audio-player-16-12-2026`.

## 1. Tạo bucket

1. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Mở **R2 Object Storage** và tạo bucket, ví dụ `qlcldv-public-media`.
3. Trong bucket, mở **Settings → Public access**.
4. Bật public access bằng `r2.dev` để thử nghiệm, hoặc kết nối Custom Domain nếu muốn dùng ổn định cho production.
5. Không tạo API token hoặc S3 access key trong frontend. Website chỉ cần URL đọc công khai của file nhạc.

> Bucket mặc định là private. Chỉ bật public access cho bucket chứa tài nguyên công khai như nhạc nền; không lưu dữ liệu riêng tư trong bucket này.

## 2. Cấu hình CORS

Trong bucket, mở **Settings → CORS Policy → Add CORS policy** và dán:

```json
[
  {
    "AllowedOrigins": [
      "https://qlcldv.vercel.app",
      "http://localhost:5173"
    ],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["Range"],
    "ExposeHeaders": [
      "Accept-Ranges",
      "Content-Length",
      "Content-Range",
      "Content-Type",
      "ETag"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

Nếu website có custom domain khác, thêm origin chính xác vào `AllowedOrigins` (chỉ scheme + hostname, không thêm path).

## 3. Tải MP3 lên bucket

1. Chọn bucket vừa tạo.
2. Upload file MP3, ví dụ `nhac-tet-2027.mp3`.
3. Đảm bảo metadata `Content-Type` của file là `audio/mpeg`.
4. Mở object và sao chép URL công khai. URL phải trỏ thẳng đến object, ví dụ:

```
https://<public-bucket-domain>/nhac-tet-2027.mp3
```

Không dùng URL trang dashboard, URL bucket root hoặc Google Drive share link.

## 4. Cấu hình trong QLCL-DV

1. Đăng nhập bằng tài khoản Superadmin.
2. Mở **Cấu hình đếm ngược Tết**.
3. Dán URL MP3 công khai vào trường **URL nhạc Tết Cloudflare R2 (công khai)**.
4. Lưu cấu hình.
5. Mở trang Đếm ngược Tết và bấm **Bật nhạc Tết** để kiểm tra.

Trình phát dùng Howler.js với HTML5 Audio, phát sau thao tác nhấn của người dùng và lặp lại khi hết bài.

## 5. Kiểm tra nếu không phát

Mở URL MP3 trong cửa sổ ẩn danh. URL phải trả về file âm thanh, không yêu cầu đăng nhập và không trả về trang HTML/XML lỗi.

Trong Chrome DevTools → Network, chọn request MP3 và kiểm tra:
- Status là `200` hoặc `206`.
- `Content-Type: audio/mpeg`.
- `Content-Length` có giá trị phù hợp.
- Nếu dùng CORS cho truy cập JavaScript, response cần cho phép origin của website.

Nếu thay đổi CORS sau khi đã bật Cloudflare cache, purge cache cho hostname nếu response cũ vẫn được sử dụng.

## 6. Cài dependencies ở máy phát triển

Sau khi pull nhánh, chạy:

```bash
npm install
npm run build
```

Lệnh `npm install` sẽ đồng bộ `package-lock.json` với dependency Howler.js đã thêm trong `package.json`.
