# lyraeverlyn.github.io

Trang giới thiệu Lyra Everlyn. HTML/CSS/JS tĩnh, không có bước build (`.nojekyll`).

```
index.html            Trang tiếng Anh  → https://lyraeverlyn.github.io/
vi/index.html         Trang tiếng Việt → https://lyraeverlyn.github.io/vi/
assets/css/index.css  Giao diện dùng chung
assets/js/index.js     Sao, chế độ tối, nhớ ngôn ngữ
assets/js/_protect.js  Bảo vệ ảnh: giải mã + vẽ canvas, chặn chuột phải/kéo/giữ lâu, làm mờ khi mất focus
assets/img/           Ảnh công khai (khung avatar, huy chương, huy hiệu, favicon)
assets/img/protected/ Ảnh của Lyra đã mã hóa (avatar, ảnh bìa)
profile.json          Hồ sơ dạng dữ liệu cho máy/AI đọc
llms.txt              Tóm tắt cho AI
og.jpg                Ảnh xem trước khi chia sẻ link (không chứa ảnh nhân vật)
```

## Cấu trúc CSS

```
assets/css/
  themes/lyra-night.css          Theme gốc: định nghĩa mọi biến màu (sáng + tối)
  components/_*.css              Thành phần dùng chung (nút, thẻ, nav, footer, bảo vệ ảnh...)
  module-components/index/_*.css Thành phần riêng của index.html (hero, thành tích...)
  index.css                      Bố cục trang index.html (lưới, responsive)
```

Thứ tự nạp trong HTML: theme → components → module-components → bố cục trang. Chỉ file trong `themes/` được chứa mã màu. Muốn thêm theme mới: tạo `themes/<ten-theme>.css`, nạp sau theme gốc và chỉ ghi đè các biến màu.

## Quy ước đặt tên

File CSS/JS cùng tên với file HTML mà nó thuộc về (`index.html` → `index.css`, `index.js`). File con hoặc thành phần dùng kèm có dấu `_` ở đầu (`_protect.js`). Repo có `.nojekyll` nên GitHub Pages vẫn phục vụ các file bắt đầu bằng `_`.

## Quy ước comment

Đầu mỗi file có khối `<summary>`. Hàm có `/** <summary>...</summary> */`. Chia khối bằng region có nhãn `[Module]`:

- JS: `//#region [Protect]` … `//#endregion`
- CSS: `/* #region [Hero] */` … `/* #endregion */`
- HTML: `<!-- #region [Hero] -->` … `<!-- #endregion -->`

## Khi sửa nội dung

Sửa ở cả `index.html` và `vi/index.html`. Nếu là thông tin chính (dự án, thành tích, link), cập nhật thêm `llms.txt`, `profile.json`, JSON-LD trong 2 trang, và `lastmod` trong `sitemap.xml`.

## Bản quyền

Code (CSS, JS) theo MIT. Toàn bộ nội dung và hình ảnh © Lyra Everlyn, bảo lưu mọi quyền. Xem `LICENSE`.
