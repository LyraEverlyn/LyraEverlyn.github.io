# lyraeverlyn.github.io

Trang giới thiệu Lyra Everlyn. HTML/CSS/JS tĩnh, không có bước build (`.nojekyll`).

```
index.html            Trang tiếng Anh  → https://lyraeverlyn.github.io/
vi/index.html         Trang tiếng Việt → https://lyraeverlyn.github.io/vi/
assets/css/style.css  Giao diện dùng chung
assets/js/main.js     Sao, chế độ tối, nhớ ngôn ngữ
assets/js/protect.js  Bảo vệ ảnh: giải mã + vẽ canvas, chặn chuột phải/kéo/giữ lâu, làm mờ khi mất focus
assets/img/           Ảnh công khai (khung avatar, huy chương, huy hiệu, favicon)
assets/img/protected/ Ảnh của Lyra đã mã hóa (avatar, ảnh bìa)
profile.json          Hồ sơ dạng dữ liệu cho máy/AI đọc
llms.txt              Tóm tắt cho AI
og.jpg                Ảnh xem trước khi chia sẻ link (không chứa ảnh nhân vật)
tools/encrypt_image.py  Mã hóa ảnh bảo vệ mới
```

## Khi sửa nội dung

Sửa ở cả `index.html` và `vi/index.html`. Nếu là thông tin chính (dự án, thành tích, link), cập nhật thêm `llms.txt`, `profile.json`, JSON-LD trong 2 trang, và `lastmod` trong `sitemap.xml`.

## Thay ảnh được bảo vệ

```
pip install pillow cryptography
python3 tools/encrypt_image.py anh-goc.png assets/img/protected/avatar.bin --max-width 240
python3 tools/encrypt_image.py anh-bia.png assets/img/protected/hero.bin --max-width 1100
```

Không commit ảnh gốc vào repo.

## Bản quyền

Code (CSS, JS, tools) theo MIT. Toàn bộ nội dung và hình ảnh © Lyra Everlyn, bảo lưu mọi quyền. Xem `LICENSE`.
