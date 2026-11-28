window.Assets = {
  images: {},
  failed: [],
  loadAll(onProgress, onComplete) {
    const entries = Object.entries(window.GAME_CONFIG.sprites || {});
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
