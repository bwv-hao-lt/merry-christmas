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

## Triển khai web tĩnh

### 1. GitHub Pages (GitHub Actions — có sẵn `.github/workflows/pages.yml`)

1. Trên GitHub, vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**. *(Lưu ý: tài khoản GitHub Free yêu cầu repo ở chế độ `Public` để bật Pages; GitHub Pro/Team hỗ trợ cả `Private`.)*
2. Mỗi lần push/merge vào nhánh `main`, workflow tự chạy `npm test`, đóng gói đúng các file web tĩnh (`index.html`, `config.js`, `lib/`, `robots.txt`, `.nojekyll` và `assets/` nếu có) rồi deploy lên `https://<username>.github.io/<repo>/`.
3. Trên GitHub Pages, chống lập chỉ mục tìm kiếm hoạt động qua `<meta name="robots" content="noindex, nofollow">` trong `index.html` (GitHub Pages không đọc file `_headers` của Cloudflare).

### 2. Cloudflare Pages (nếu muốn giữ repo `Private` miễn phí)

- **Build command:** để trống
- **Build output directory:** `/`
- Kết hợp `<meta name="robots" content="noindex, nofollow">`, `robots.txt` (`Allow: /` để bot đọc được `noindex`), và `_headers` (`X-Robots-Tag: noindex, nofollow`, áp dụng cho Cloudflare Pages & bản chạy cục bộ `server.js` để phủ cả link ảnh trực tiếp). Lưu ý: đây là chỉ thị chống lập chỉ mục tìm kiếm, không phải cơ chế khóa truy cập bằng mật khẩu.
