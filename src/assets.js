window.Assets = {
  images: {},
  failed: [],

  bakeProceduralAssets() {
    // 1. Lôi Điện Báo (mon_thunder_leopard_anim: 384×96 gồm 4 frame 96×96 pixel-art sắc nét)
    const sheet = document.createElement("canvas");
    sheet.width = 96 * 4;
    sheet.height = 96;
    const c = sheet.getContext("2d");
    c.imageSmoothingEnabled = false;

    const px = (fx, x, y, w, h, col) => {
      c.fillStyle = col;
      c.fillRect(fx * 96 + Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    for (let f = 0; f < 4; f++) {
      // f=0: Rình mồi | f=1: Phi nước đại | f=2: Tụ điện phục kích (Windup) | f=3: Phóng vồ Lôi Kích (Strike)
      const crouchY = f === 2 ? 6 : (f === 3 ? -8 : (f === 1 ? -2 : 0));
      const stretchX = f === 3 ? 6 : (f === 1 ? 3 : 0);
      const bx = 44;
      const by = 56 + crouchY;

      // Vầng hồ quang khi Tụ Điện (f=2) hoặc Vồ (f=3)
      if (f >= 2) {
        px(f, bx - 28, by - 22, 60, 32, f === 2 ? "rgba(194,107,255,0.22)" : "rgba(255,214,71,0.26)");
      }

      // Đuôi song lôi dài phía sau (uốn chữ Z như tia chớp)
      const tailLift = f === 2 ? -6 : (f === 3 ? 4 : (f === 1 ? -3 : 0));
      px(f, bx - 34, by - 14 + tailLift, 14, 5, "#1a0c2e");
      px(f, bx - 33, by - 13 + tailLift, 12, 3, "#5b2ca8");
      px(f, bx - 40, by - 22 + tailLift, 10, 5, "#ffd647");
      px(f, bx - 44, by - 27 + tailLift, 7, 4, "#7df9ff");

      // Hai chân sau + hai chân trước cơ bắp
      const legBackX = f === 1 ? -22 : (f === 3 ? -26 : -18);
      const legFrontX = f === 1 ? 18 : (f === 3 ? 24 : 13);
      const legY = f === 3 ? by + 8 : 68;
      // Chân sau khuất & chân trước khuất
      px(f, bx + legBackX + 5, by + 6, 7, Math.max(8, 84 - (by + 6) + (f === 3 ? -8 : 0)), "#1f1038");
      px(f, bx + legFrontX - 4, by + 6, 7, Math.max(8, 84 - (by + 6) + (f === 3 ? -10 : 0)), "#1f1038");

      // Thân báo thon dài viền mực đậm + cơ bắp tím sẫm + vằn kim lôi
      px(f, bx - 22 - stretchX * 0.3, by - 12, 42 + stretchX, 20, "#140924");
      px(f, bx - 20 - stretchX * 0.3, by - 10, 38 + stretchX, 16, "#3d1e73");
      px(f, bx - 18, by - 9, 32 + stretchX * 0.6, 7, "#5e32a8");
      px(f, bx - 14, by + 2, 26, 4, "#9c7be0"); // bụng sáng
      // Vằn tia sét vàng rực dọc lưng & sườn
      px(f, bx - 14, by - 8, 5, 3, "#ffd647");
      px(f, bx - 11, by - 5, 4, 4, "#ffd647");
      px(f, bx - 2, by - 8, 6, 3, "#ffd647");
      px(f, bx + 1, by - 5, 4, 5, "#ffe985");
      px(f, bx + 9, by - 7, 5, 4, "#ffd647");

      // Gai bờm Lôi Tinh dựng trên vai
      px(f, bx + 6, by - 16, 12, 6, "#140924");
      px(f, bx + 8, by - 15, 9, 4, "#c26bff");
      px(f, bx + 12, by - 19, 6, 4, "#ffd647");
      px(f, bx + 2, by - 15, 6, 4, "#7df9ff");

      // Chân sau chính diện + vuốt vàng
      const hLegH = f === 3 ? 14 : (86 - (by + 4));
      px(f, bx + legBackX, by + 3, 9, Math.max(10, hLegH), "#140924");
      px(f, bx + legBackX + 1, by + 4, 7, Math.max(8, hLegH - 2), "#472482");
      px(f, bx + legBackX + 2, by + Math.max(8, hLegH - 1), 8, 4, "#ffd647");

      // Chân trước phóng vồ + móng vuốt lôi quang
      const fLegH = f === 3 ? 13 : (86 - (by + 4));
      const fLegY = f === 3 ? by - 2 : by + 3;
      px(f, bx + legFrontX, fLegY, 9, Math.max(10, fLegH), "#140924");
      px(f, bx + legFrontX + 1, fLegY + 1, 7, Math.max(8, fLegH - 2), "#532b96");
      px(f, bx + legFrontX + 3, fLegY + Math.max(8, fLegH - 2), 9, 4, "#ffd647");
      if (f === 3) {
        // Vệt móng vuốt sét xé gió phía trước
        px(f, bx + 36, by - 6, 12, 3, "#7df9ff");
        px(f, bx + 38, by, 13, 3, "#ffd647");
        px(f, bx + 35, by + 6, 11, 3, "#c26bff");
      }

      // Đầu báo hung hãn + tai nhọn + nanh trắng + mắt Lôi Tinh sáng rực
      const hx = bx + 16 + stretchX * 0.6;
      const hy = by - 16 + (f === 2 ? 3 : 0);
      // Tai nhọn
      px(f, hx + 1, hy - 6, 6, 6, "#140924");
      px(f, hx + 2, hy - 5, 4, 4, "#ffd647");
      px(f, hx + 8, hy - 5, 5, 5, "#140924");
      // Sọ & mõm
      px(f, hx, hy, 18, 14, "#140924");
      px(f, hx + 1, hy + 1, 15, 11, "#472482");
      px(f, hx + 4, hy + 2, 11, 5, "#6b3cc2");
      // Mắt phát quang xanh băng / vàng kim
      px(f, hx + 9, hy + 4, 5, 3, f >= 2 ? "#ffd647" : "#7df9ff");
      px(f, hx + 11, hy + 4, 2, 2, "#ffffff");
      // Hàm nanh mở rộng khi gầm / vồ
      if (f >= 2) {
        px(f, hx + 8, hy + 11, 10, 5, "#140924");
        px(f, hx + 10, hy + 11, 2, 3, "#ffffff");
        px(f, hx + 15, hy + 11, 2, 4, "#ffffff");
      } else {
        px(f, hx + 13, hy + 10, 3, 3, "#ffffff");
      }

      // Tia hồ quang nhảy quanh thân
      if (f === 0 || f === 2) {
        px(f, bx - 8, by - 20, 4, 2, "#7df9ff");
        px(f, bx + 22, by - 24, 5, 2, "#ffd647");
      } else {
        px(f, bx - 26, by - 6, 6, 2, "#ffd647");
        px(f, bx + 4, by - 22, 5, 2, "#7df9ff");
      }
    }

    const single = document.createElement("canvas");
    single.width = 96;
    single.height = 96;
    const sc = single.getContext("2d");
    sc.imageSmoothingEnabled = false;
    sc.drawImage(sheet, 0, 0, 96, 96, 0, 0, 96, 96);

    try { single.dataURL = single.toDataURL(); } catch {}
    this.images.mon_thunder_leopard_anim = sheet;
    this.images.mon_thunder_leopard = single;
    if (window.GAME_CONFIG?.sprites?.mon_thunder_leopard && single.dataURL) {
      window.GAME_CONFIG.sprites.mon_thunder_leopard.src = single.dataURL;
    }

    // 2. Bình Tụ Khí Linh Lộ bỏ túi (elixir_linh_lo: 48×48)
    const bottle = document.createElement("canvas");
    bottle.width = 48;
    bottle.height = 48;
    const bc = bottle.getContext("2d");
    bc.imageSmoothingEnabled = false;
    const bpx = (x, y, w, h, col) => { bc.fillStyle = col; bc.fillRect(x, y, w, h); };
    bpx(19, 6, 10, 5, "#8c5218");   // nút bần vàng nâu
    bpx(17, 10, 14, 4, "#ffd647");  // cổ bình kim quang
    bpx(12, 14, 24, 26, "#14100d"); // viền thân ngọc bình
    bpx(14, 16, 20, 22, "#199c92"); // ngọc bích đậm
    bpx(16, 18, 16, 18, "#45f0df"); // linh lộ phát sáng
    bpx(18, 19, 5, 8, "#ffffff");   // vệt phản quang
    bpx(21, 25, 6, 6, "#c4fff9");   // giọt linh sương tâm bình
    try { bottle.dataURL = bottle.toDataURL(); } catch {}
    this.images.elixir_linh_lo = bottle;
    if (window.GAME_CONFIG?.sprites?.elixir_linh_lo && bottle.dataURL) {
      window.GAME_CONFIG.sprites.elixir_linh_lo.src = bottle.dataURL;
    }
  },

  loadAll(onProgress, onComplete) {
    this.bakeProceduralAssets();
    const allEntries = Object.entries(window.GAME_CONFIG.sprites || {});
    const entries = allEntries.filter(([, info]) => !info.procedural);
    if (entries.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    let loaded = 0;
    const total = entries.length;
    entries.forEach(([key, info]) => {
      const img = new Image();
      img.onload = () => {
        this.images[key] = img;
        loaded++;
        if (onProgress) onProgress(loaded, total);
        if (loaded === total && onComplete) onComplete();
      };
      img.onerror = () => {
        console.warn("Missing asset:", info.src);
        this.failed.push(info.src);
        loaded++;
        if (onProgress) onProgress(loaded, total);
        if (loaded === total && onComplete) onComplete();
      };
      img.src = info.src;
    });
  },
  get(key) {
    return this.images[key] || null;
  }
};

// Bộ đệm vẽ chớp trắng (Hit Flash) & chớp viền đỏ (Telegraph) sắc nét chuẩn NEAREST không cấp phát bộ nhớ mỗi frame
window.SpriteFX = (() => {
  const buf = document.createElement("canvas");
  buf.width = 96;
  buf.height = 96;
  const bctx = buf.getContext("2d");
  bctx.imageSmoothingEnabled = false;

  function drawTinted(ctx, img, sx, sy, sw, sh, dx, dy, dw, dh, color, alpha = 0.75) {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    if (alpha <= 0.01) return;
    if (buf.width < sw || buf.height < sh) {
      buf.width = Math.max(buf.width, sw);
      buf.height = Math.max(buf.height, sh);
      bctx.imageSmoothingEnabled = false;
    }
    bctx.globalCompositeOperation = "source-over";
    bctx.clearRect(0, 0, sw, sh);
    bctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    bctx.globalCompositeOperation = "source-atop";
    bctx.fillStyle = color;
    bctx.fillRect(0, 0, sw, sh);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= alpha;
    ctx.drawImage(buf, 0, 0, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }

  return { drawTinted };
})();
