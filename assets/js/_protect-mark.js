/**
 * <summary>
 * [ProtectMark] Đóng dấu lên ảnh bảo vệ đã vẽ trên canvas.
 * - Dấu nổi: "© Lyra Everlyn" ở góc và chéo giữa ảnh lớn.
 * - Dấu ẩn: mã lượt xem (do Worker cấp, có ghi log kèm IP và thời gian) giấu vào bit thấp nhất
 *   của kênh xanh dương. Mắt thường không thấy; đọc lại được từ ảnh lấy nguyên từ canvas (PNG).
 *   Khung lặp lại: 1 byte đồng bộ 0xA5 + 8 byte mã lượt xem = 72 bit.
 * Dùng bởi _protect.js qua window.LyraMark.
 * Giới hạn: dấu ẩn mất khi ảnh bị thu nhỏ, nén JPEG hoặc chụp màn hình có co giãn.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
  var TEXT = '© Lyra Everlyn';
  var SYNC = 0xA5;
  //#endregion

  //#region [Visible]
  /**
   * <summary>Vẽ watermark "© Lyra Everlyn" ở góc và chéo giữa ảnh lớn.</summary>
   * <param name="ctx">Context 2D của canvas.</param>
   * <param name="w">Chiều rộng canvas (px).</param>
   * <param name="h">Chiều cao canvas (px).</param>
   * <param name="scale">Tỉ lệ điểm ảnh của màn hình.</param>
   */
  function visible(ctx, w, h, scale){
    var fs = Math.max(9, Math.round(Math.min(w, h) / 14));
    ctx.save();
    ctx.font = '700 ' + fs + 'px "Lora", Georgia, serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3 * scale;
    ctx.fillStyle = 'rgba(255,255,255,.72)';
    ctx.fillText(TEXT, w - fs * .6, h - fs * .4);
    if (w > 400) { /* faint diagonal mark across larger images */
      ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 9);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (fs * 2.2) + 'px "Lora", Georgia, serif';
      ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillText(TEXT, 0, 0);
    }
    ctx.restore();
  }
  //#endregion

  //#region [Hidden]
  /**
   * <summary>Đổi mã lượt xem (16 ký tự hex) thành khung 72 bit: byte đồng bộ + 8 byte mã.</summary>
   * <param name="id">Mã lượt xem dạng hex.</param>
   * <returns>Mảng 72 phần tử 0/1, hoặc null nếu mã sai định dạng.</returns>
   */
  function frame(id){
    if (!/^[0-9a-f]{16}$/.test(id || '')) return null;
    var bytes = [SYNC], bits = [];
    for (var i = 0; i < 16; i += 2) bytes.push(parseInt(id.substr(i, 2), 16));
    bytes.forEach(function(b){ for (var k = 7; k >= 0; k--) bits.push((b >> k) & 1); });
    return bits;
  }
  /**
   * <summary>Giấu mã lượt xem vào bit thấp kênh xanh dương của các điểm ảnh đặc (alpha 255).</summary>
   * <param name="ctx">Context 2D của canvas đã vẽ xong.</param>
   * <param name="w">Chiều rộng canvas (px).</param>
   * <param name="h">Chiều cao canvas (px).</param>
   * <param name="id">Mã lượt xem dạng hex.</param>
   */
  function hidden(ctx, w, h, id){
    var bits = frame(id); if (!bits) return;
    var img = ctx.getImageData(0, 0, w, h), d = img.data, n = bits.length;
    for (var k = 0, p = 0; p < d.length; k++, p += 4) {
      if (d[p + 3] === 255) d[p + 2] = (d[p + 2] & 0xFE) | bits[k % n];
    }
    ctx.putImageData(img, 0, 0);
  }
  //#endregion

  window.LyraMark = Object.freeze({ visible: visible, hidden: hidden });
})();
