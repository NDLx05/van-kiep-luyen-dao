# Vạn Kiếp Luyện Đạo — Pixel-Art Tu Tiên ARPG (Bản Hoàn Chỉnh Phase 2: 7 Bản Đồ, Cửu Trọng Vấn Đạo Đài, Xưởng Rèn Sâu, Hoạ Đồ Linh Giới & Phòng Thử Nghiệm)

## Cách chơi ngay lập tức
1. Mở trực tiếp file **`index.html`** bằng Chrome, Edge hoặc Firefox (tương thích 100% offline, không cần cài server hay file âm thanh ngoài; toàn bộ sprite & âm thanh Ngũ Cung 32 nhịp tự tổng hợp ngay trong trình duyệt).
2. Tại **Màn Hình Mở Đầu (Giấy Dó 8-Bit)**, chọn **1 trong 3 Khe Lưu Độc Lập** (hỗ trợ **📤 Xuất / 📥 Nhập Mã Khe Lưu Base64**), chọn **`♂ Nam Tu` / `♀ Nữ Tu`**, **Khuôn mặt chính thức** (*2 mẫu Nam Tu / 2 mẫu Nữ Tu*) và **Kiểu tóc khởi đầu**, rồi bấm **✦ Khởi Đầu Hành Trình**, **▶ Tiếp Tục**, hoặc bấm **🧪 Phòng Thử Nghiệm (`F2`)** để test ngay mọi cơ chế, vật thể, yêu thú và đo **DPS thời gian thực** mà không ảnh hưởng tới khe lưu thật.

## Các Hạng Mục Nổi Bật
1. **Túi Càn Khôn & Đạo Thể 4 Tab (`[C]` / `[I]`) • Bảo Giáp 6 Ô • 5 Bộ Chủ Đề • Rương Linh Khố Truyền Gia (`src/equipment.js`):**
   - **Thông Tin Nhân Vật Mở Rộng & Đạo Hiệu:** Đặt/đổi **Đạo Hiệu** lưu truyền vạn kiếp, nhận **Danh Hiệu** từ **Bia Thành Tựu Vạn Kiếp**, theo dõi **Điểm Đạo Hạnh** cùng bảng bóc tách **3 Nhóm Chỉ Số (`Gốc + Cộng Thêm`)**.
   - **6 Ô Trang Bị Đạo Thể & Đồng Bộ Sắc Phục Theo Bộ:** Khung nhân vật động `96×96` ở trung tâm xoay được 4 hướng và xem thử động tác chiến đấu; bật **`👁 Theo Trang Bị`** tự động nhuộm Pháp Bào theo chủ đề khi mặc `>=4` món cùng Bộ và tỏa hào quang Kim Đạo khi đủ **6 Món**.
   - **4 Phẩm Chất, 5 Bộ Trang Bị (2/4/6 Món), Cường Hóa `+1 → +10`, Tẩy Luyện & Thăng Bậc:** Từ *Phàm → Linh → Địa → Thiên Phẩm* (có Nội tại Tiên Thiên riêng), thuộc **5 Bộ Chủ Đề** (*☯ Tiêu Dao, 🌲 Thanh Mộc, ❄ Hàn Tinh, 🔥 Xích Viêm, ⚡ Tử Tiêu*), đối chiếu chỉ số trực tiếp **`▲ / ▼`**.
   - **Hành Trang Thông Minh (`24 Ô`) & Rương Linh Khố (`40 Ô` — Phím `[G]`):** Tách bạch **`🔒 Khóa Rác`** (vô hạn, chống bán/phân giải nhầm) và **`☯ Ấn Bảo Hộ Luân Hồi`** (tối đa `2` món tự bay vào Rương khi Tọa Hóa), kèm chế độ **`⚙ Tự Tách Phàm/Linh`** ngay khi nhặt, bộ lọc Rương theo Bộ/Ô và tách hàng loạt từ Rương.

2. **Tứ Đường Làng Tán Tu & Xưởng Luyện Khí Chuyên Sâu (`src/village.js` — Phím `[G]`):**
   - **📜 Nghị Sự Đình (*Huyền Mặc Trưởng Lão*):** Bảng Cáo Thị Ủy Thác 3 nhiệm vụ/đợt + Thưởng Đợt `+1 ☯ Ngộ Đạo & +3 năm Thọ`.
   - **⚗ Dược Đường (*Thanh Y Dược Cô*):** Tái chế `[✖ Hỏng]`, Tục Mệnh Linh Dịch, đóng bình **🧪 Tụ Khí Linh Lộ bỏ túi** và Luyện Đan theo lô **`x1 / x5`**.
   - **⚒ Luyện Khí Đường (*Thiết Chưởng Đại Sư*):** Tôi Kiếm `+1→+5`, tinh luyện Khoáng Thạch thành `⚙ Tinh Thiết`, Đúc Bảo Giáp **`x1 / x5`**, và **Xưởng Chế Tác Bảo Giáp Hợp Nhất** duyệt trực tiếp mọi món đang mặc / trong Túi / trong Rương để **Cường Hóa `+1→+10`**, **Giải Ấn**, **🔮 Tẩy Luyện Dòng Phụ** (cho khóa giữ dòng ưng ý) và **🌟 Thăng Bậc Cảnh Giới** cho thần binh kỷ niệm.
   - **📖 Tàng Kinh Các (*Thủ Các Lão Đạo*):** Tam Đại Chân Kinh 3 Bậc, Đồ Giám Yêu Thú 6 loài, Đồ Giám Hợp Bích và **Đồ Giám Bảo Giáp 5 Bộ (`5×6`)** nhận thưởng `☯ Ngộ Đạo` & `⚙ Tinh Thiết`.

3. **Cửu Trọng Vấn Đạo Đài, Hóa Thần Viên Mãn & Hoạ Đồ Ngũ Phương Linh Giới (`[Tab]`):**
   - **🏯 Cửu Trọng Vấn Đạo Đài (`maps.trial`):** Bí cảnh khiêu chiến **9 tầng liên hoàn** ngay tại quảng trường Làng (`800, 468`) với tinh anh Alpha mang Từ Tố ngẫu nhiên, mốc thưởng Tầng `3 / 5 / 7 / 9` và đại chiến **Đạo Chủ Vấn Đạo** ở Tầng 9 (thất bại chỉ đưa về Làng hồi phục, **không gây Tọa Hóa mất kiếp**).
   - **🌟 Vòng Lặp Hóa Thần Viên Mãn:** Sau khi Độ Kiếp Phi Thăng, tu sĩ Hóa Thần tiếp tục tích lũy Tu Vi dư để **Ngưng Tụ Đạo Quả** (`500 Tu Vi → +1 ☯ Điểm Ngộ Đạo & +5 năm Thọ Nguyên`).
   - **🗺 Hoạ Đồ Ngũ Phương Linh Giới (`[Tab]` hoặc chạm Minimap):** Sơ đồ 6 cõi hiển thị thời tiết linh khí hiện tại, vị trí Cổ Mộ chưa mở, **Kỳ Ngộ Linh Mạch** đang giáng thế, tiến độ Đồ Giám từng vùng và truyền tống nhanh về Làng.

4. **Chiến Đấu 2.0, Săn Bắt 6 Yêu Thú, Thu Liễm Kiếm Ý & Lò Luyện Khí Dã Ngoại:**
   - **Chiến Đấu & Săn Bắt Sâu:** Đâm `[K]` định hướng theo con trỏ, Lướt Phản Kích giữ Bạo Kích cho đòn kế, **Tam Tài Kiếm Quyết** (`Cắt → Đâm → Đập` nổ kiếm quang hình quạt `x1.35` sát thương), chế độ **`[U]` Thu Liễm Kiếm Ý** kìm đòn giữ `1 HP` cho quái chưa mở thế săn Bước 1, **Lôi Điện Báo** phóng vồ Lôi Kích ở Đỉnh Lôi Trì, **Hỏa Hồ** phun 3 cầu lửa rẻ quạt, **Alpha 5 Từ Tố**, tài nguyên tự tái sinh sau `120s` và **Kỳ Ngộ Linh Mạch** ngẫu nhiên.
   - **Trận Pháp & Thủ Lò Linh Hoạt:** Xem trước đường nối Trận Pháp mờ khi cầm cờ, đứng trong trận nhận buff **☯ Nhân Trận Hợp Nhất (`+12% Tốc Đánh, +25% Hồi Khí & +12% Sát Thương Kiếm`)**, phím **`[T]`** chọn nhanh Ô Kiếm khảm mới, **`[Backspace]`** Thu Lò Khẩn Cấp và **Hoàng Kim Chu Thiên** (`>=3/5` Tâm Vàng khi Đột Phá Kinh Mạch).

5. **Thanh Kỹ Năng PC, Cảm Ứng Đa Điểm `844×390`, Âm Thanh 32 Nhịp & Phòng Thử Nghiệm `[F2]`:**
   - **HUD Đáy Màn Hình PC (`#hud-bottom`) & Túi Đeo Lưng `[X]`:** Hiển thị trực quan 3 thế đánh, Thu Liễm `[U]`, Tuyệt kỹ Chuột Phải, Trận Kỳ `[Q/E]`, bình hồi phục nhanh `[X]` và Hoạ Đồ `[Tab]`; trên Mobile `844×390` tự động ẩn sạch nút cảm ứng khi mở bất kỳ hộp thoại nào.
   - **Bia Thành Tựu Vạn Kiếp & Sao Lưu Khe Lưu:** 12 mốc thành tựu xuyên kiếp ban thưởng Danh Hiệu và `☯ Ngộ Đạo`, nút bật/tắt riêng **Nhạc Nền (BGM)** và **Hiệu Ứng (SFX)**, cùng **Đồng Hồ Đo DPS Thời Gian Thực** trong Phòng Thử Nghiệm `[F2]`.

## Phát triển và kiểm thử

- Mã nguồn chính thức: https://github.com/NDLx05/van-kiep-luyen-dao
- Đọc [HANDOVER.md](HANDOVER.md) và [AGENTS.md](AGENTS.md) trước khi sửa. Báo cáo đối chiếu bản Drive với GitHub và việc còn lại: [docs/05-TIEP-NHAN-2026-12-01.md](docs/05-TIEP-NHAN-2026-12-01.md).
- Game vẫn chạy trực tiếp từ `index.html`; Node/npm và Playwright chỉ dùng cho phát triển, không được tải trong bản game.
- Công cụ kiểm thử yêu cầu Node.js 20 trở lên và Chrome. Có thể dùng Edge qua biến môi trường `PLAYWRIGHT_CHANNEL=msedge`, hoặc chạy `npx playwright install chromium` và chọn `PLAYWRIGHT_CHANNEL=chromium`.

```sh
npm ci
npm run check
npm test
npm run test:browser
npm run scan:secrets
```

`npm start` phục vụ game tại `http://127.0.0.1:4173`; chỉ mở file game/asset, không phục vụ `.git`, `.env` hoặc tài liệu nội bộ. Kết quả kiểm thử ở `test-results/` và `.qa/`, không đưa vào Git. Bộ kiểm thử dùng profile trình duyệt riêng, không chạm vào save trong trình duyệt thường của người chơi.

Chỉ push nhánh làm việc sau khi chủ dự án xác nhận. Không force push hoặc tự động merge vào `main`.
