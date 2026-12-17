# Merry Christmas, Nguyệt ❄

Thiệp Giáng sinh tương tác tông **Xanh băng – Trắng tuyết** với hiệu ứng cây thông hạt ánh sáng, nhạc hộp Web Audio, bộ đếm ngày yêu từ `04/04/2024`, nhật ký mùa đông và lá thư nhỏ.

## Chạy cục bộ (Node.js)

Không cần cài thêm package ngoài; chỉ dùng module dựng sẵn của Node.js.

```powershell
npm start
```

Mở trình duyệt tại `http://127.0.0.1:8765/`.

Chạy kiểm thử tự động:

```powershell
npm test
```

## Tùy chỉnh nội dung

- Chỉnh lời chúc, *Nhật ký mùa đông*, nội dung lá thư và cấu hình đếm ngày yêu tại `config.js`.
- Thêm ảnh kỷ niệm / nhạc riêng sau này vào thư mục `assets/` (ví dụ `assets/photos/`) rồi khai báo đường dẫn tương đối trong `config.js`.

## Triển khai web tĩnh (khuyên dùng Cloudflare Pages)

- **Build command:** để trống
- **Build output directory:** `/`
- Đã bật sẵn chống lập chỉ mục trên công cụ tìm kiếm qua `<meta name="robots" content="noindex, nofollow">` (và `_headers` gửi `X-Robots-Tag: noindex, nofollow` trên **Cloudflare Pages** & `server.js` để phủ cả link ảnh trực tiếp). File `robots.txt` để `Allow: /` để bot đọc được chỉ thị `noindex` thay vì bị chặn trước khi thấy thẻ/header. Lưu ý: đây là chỉ thị chống lập chỉ mục tìm kiếm, không phải cơ chế khóa truy cập bằng mật khẩu.
