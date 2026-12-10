/**
 * <summary>
 * [ProtectVault] Lấy ảnh bảo vệ từ Cloudflare Worker. Trình duyệt KHÔNG BAO GIỜ nhận khóa ảnh gốc.
 * - Bước 1: POST /token {p} → {t}: token ký HMAC, sống 60 giây, chỉ dùng 1 lần.
 * - Bước 2: POST /img {t, p, i} → gói nhị phân riêng cho lượt xem này:
 *   [32 byte khóa lượt xem][12 byte IV][bản mã AES-GCM]. Khóa này chỉ mở được gói này,
 *   không mở được file .bin trên GitHub.
 * - Bên trong gói: [u32 độ dài header][header JSON][các mảnh WebP đã xáo trộn].
 *   Header: { v: mã lượt xem, i: [{ n, w, h, c, r, o: [vị trí gốc], l: [độ dài] }] }.
 * Dùng bởi _protect.js qua window.LyraVault.load().
 * Giới hạn: người dùng công cụ bắt gói tin (HTTP debugger) và đọc kỹ mã nguồn vẫn ghép lại được
 * ảnh cỡ hiển thị; họ không lấy được khóa gốc hay ảnh độ phân giải cao.
 * © Lyra Everlyn. Code theo giấy phép MIT.
 * </summary>
 */
(function(){
  'use strict';
  //#region [Config]
  /** <summary>Cloudflare Worker cấp token và gói ảnh.</summary> */
  var API = 'https://image.lyraeverlyn.workers.dev';
  //#endregion

  //#region [Request]
  /**
   * <summary>Gửi JSON tới Worker. Content-Type text/plain để là "simple request" (không có OPTIONS);
   * không cookie, không cache.</summary>
   * <param name="path">/token hoặc /img.</param>
   * <param name="body">Dữ liệu gửi đi.</param>
   * <param name="signal">AbortSignal để hủy khi tự hủy.</param>
   * <param name="binary">true: trả ArrayBuffer; false: trả JSON.</param>
   */
  function post(path, body, signal, binary){
    return fetch(API + path, {
      method: 'POST', cache: 'no-store', credentials: 'omit', referrerPolicy: 'strict-origin',
      headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: signal
    }).then(function(r){
      if (!r.ok) throw new Error(r.status);
      return binary ? r.arrayBuffer() : r.json();
    });
  }
  //#endregion

  //#region [Unpack]
  /**
   * <summary>Giải mã gói lượt xem bằng khóa đi kèm, rồi xóa khóa và dữ liệu thô khỏi bộ nhớ.</summary>
   * <param name="buf">ArrayBuffer trả về từ /img.</param>
   * <returns>Promise Uint8Array nội dung đã giải mã.</returns>
   */
  function open(buf){
    var all = new Uint8Array(buf);
    if (all.length < 32 + 12 + 16) return Promise.reject(new Error('short'));
    var raw = all.slice(0, 32), iv = all.slice(32, 44), ct = all.slice(44);
    all.fill(0);
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
      .then(function(key){ raw.fill(0); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct); })
      .then(function(plain){ ct.fill(0); return new Uint8Array(plain); });
  }
  /**
   * <summary>Tách header và các mảnh; mỗi mảnh thành Blob WebP. Xong thì xóa trắng bộ đệm.</summary>
   * <param name="p">Nội dung đã giải mã.</param>
   * <returns>{ view, images: { tên: { w, h, c, r, tiles: [{ at: vị trí gốc, blob }] } } }</returns>
   */
  function parse(p){
    var dv = new DataView(p.buffer, p.byteOffset, p.byteLength);
    var hl = dv.getUint32(0, true);
    var head = JSON.parse(new TextDecoder().decode(p.subarray(4, 4 + hl)));
    var off = 4 + hl, images = {};
    head.i.forEach(function(im){
      var tiles = [];
      for (var j = 0; j < im.o.length; j++) {
        tiles.push({ at: im.o[j], blob: new Blob([p.subarray(off, off + im.l[j])], { type: 'image/webp' }) });
        off += im.l[j];
      }
      images[im.n] = { w: im.w, h: im.h, c: im.c, r: im.r, tiles: tiles };
    });
    p.fill(0);
    return { view: head.v, images: images };
  }
  //#endregion

  //#region [Api]
  /**
   * <summary>Xin token rồi lấy gói ảnh cho trang này (mỗi lần tải trang 1 token, 1 gói).</summary>
   * <param name="page">"/" hoặc "/vi/".</param>
   * <param name="names">Tên ảnh, ví dụ ["avatar", "thumb"].</param>
   * <param name="signal">AbortSignal để hủy giữa chừng.</param>
   * <returns>Promise kết quả của parse().</returns>
   */
  function load(page, names, signal){
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('WebCrypto unavailable'));
    return post('/token', { p: page }, signal)
      .then(function(j){ return post('/img', { t: j.t, p: page, i: names }, signal, true); })
      .then(open)
      .then(parse);
  }
  window.LyraVault = Object.freeze({ load: load });
  //#endregion
})();
