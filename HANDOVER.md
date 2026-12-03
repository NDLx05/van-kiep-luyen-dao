# HANDOVER.md — Vạn Kiếp Luyện Đạo (Pixel-Art Tu Tiên ARPG)

> Cập nhật ngày **03/12/2026**: GitHub là kho mã chính thức. Đọc mục **6–9** và `AGENTS.md` để biết trạng thái mới nhất, hệ thống chọn Skill, kết quả kiểm thử và quy trình commit/push. Các mục 1–5 ghi lại bàn giao Antigravity trước đó.

## 1. Tổng Quan Dự Án
- **Tên dự án:** Vạn Kiếp Luyện Đạo (`van_kiep_luyen_dao_8bit_v4_animated`)
- **Nền tảng:** HTML5 Canvas + Vanilla JavaScript + WebAudio 8-Bit (100% chạy trực tiếp trên trình duyệt, không phụ thuộc bundler hay thư viện ngoài).
- **Nguồn thiết kế (GDD):**
  - `docs/01-HANG-MUC-1-NHAN-VAT-VA-VU-KHI.md` — Nhân vật Tán Tu, 3 Độ Tuổi, 3 Thế Đánh & Bản Mệnh Pháp Bảo 3 Ô.
  - `docs/02-HANG-MUC-2-CANH-QUAN-SINH-THAI-DI-TICH.md` — 4 Vùng Địa Thế, Sinh thái săn bắt 2 bước, Đột biến & Cổ Mộ Tiền Kiếp.
  - `docs/03-HANG-MUC-3-TRAN-PHAP-VA-LUYEN-KHI.md` — Trận Pháp Tự Vẽ 2D & Thủ Lò Luyện Khí Dã Ngoại.
  - `docs/04-HANG-MUC-4-DOT-PHA-TAM-MA-CHUYEN-THE.md` — Đả Thông Kinh Mạch, 4 Đan Dược, Chém Tâm Ma & Chuyển Thế Luân Hồi.
  - `ASSET_LIST.md` — Danh mục 68 tài sản pixel-art PNG trong `assets/` + các tài sản pixel-art procedural tự tổng hợp trong `src/assets.js`.

---

## 2. Lịch Sử Tiến Độ Trước Đó (Đã Hoàn Thành & Giữ Nguyên 100%)
1. **Giai đoạn 1–5 — Core Gameplay 4 Hạng Mục GDD, Âm Thanh Ngũ Cung, Multi-Touch & Nhân Vật `96×96`:** Chiến đấu 4 pha, Lướt Phản Kích, 3 Độ Tuổi, săn bắt khắc chế 2 bước, Trận Pháp 2D, Thủ Lò Đồng, 6 Hợp Bích, Kiếm Linh Ô 3, `[V]` Vạn Kiếm Quy Tông, Kinh Mạch 5 Huyệt, Độ Kiếp Tâm Ma 2 Pha, Cổ Mộ, 3 Khe Lưu, WebAudio 8-Bit, điều khiển cảm ứng đa điểm và `CharVisuals` `96×96` 8 frame × 32 hành động.
2. **Giai đoạn 6–7 — Tứ Đường 4 NPC, Bảo Giáp 6 Ô, 5 Bộ Chủ Đề, Rương Linh Khố 40 Ô & Phòng Thử Nghiệm `[F2]`:** Nghị Sự Đình, Dược Đường, Luyện Khí Đường, Tàng Kinh Các; `EquipmentSystem` & `GearHubUI` 4 Tab (`[C]`/`[I]`), cường hóa `+1→+10`, Rương Linh Khố 40 Ô lưu xuyên kiếp và bản đồ `sandbox` có `SaveSystem.setSandboxLock(true)`.

---

## 3. Các Hạng Mục Nâng Cấp & Khắc Phục Chiều Sâu Đợt Này (Phase 2 — `F1 → F30`)
1. **Nền Tảng Cốt Lõi & Bảo Toàn Dữ Liệu Tuyệt Đối (`F1–F7`):**
   - **Luân Hồi Nguyên Tử (`F1`):** Ghi tức thì toàn bộ trạng thái Kiếp Mới (`save_v2`, `meta_v2`, `tombs_v2`, `chest_v2`) ngay khi `triggerReincarnation` kích hoạt — tải lại trang (`F5`) giữa màn hình Luân Hồi không thể nhân bản trang bị, Cổ Mộ hay Tinh Thiết.
   - **Kế Thừa Cổ Mộ Tự Chọn & Cứu Hộ Di Vật (`F2`):** Bảo toàn đủ `1–3` Ô Kiếm và `extremeForgeStacks` trong Cổ Mộ; khi cả 3 mộ đều chưa mở và mộ cổ nhất bị đẩy ra, tự cứu hộ Bảo Giáp trong mộ về Rương/Tinh Thiết; khi mở Cổ Mộ mà người chơi đang cầm kiếm khác, hiển thị `#tomb-choice-modal` cho chọn **Kế Thừa Kiếm Mộ** hoặc **Giữ Kiếm Hiện Tại**; rớt `GroundDrop` xuống đất nếu đầy cả Túi lẫn Rương.
   - **Hệ Số Sát Thương Ngộ Đạo Công Bằng (`F3`), Cộng Hưởng Chuẩn Ô `1 + 2` & Đảo Ô Tự Do (`F4`), Lưu `luuBuffTimer` & Gộp Cộng Dồn Save Cũ (`F5, F6`), Khóa Phím Khi Gõ Ô Nhập Liệu & Tiết Lưu Render `GearHubUI` 10fps (`F7`).**

2. **Nội Dung Endgame, Sinh Thái Yêu Thú & Thời Tiết Linh Giới (`F8–F15`):**
   - **Tâm Ma 2.0 (`F8, F11`):** Co giãn HP/Công theo căn bậc mềm của `daoPower`, sao chép trọn vẹn `getEffectiveAppearance()` (gồm cả trang phục & sắc phục Bộ 6 món của người chơi).
   - **🏯 Cửu Trọng Vấn Đạo Đài (`F9` — `maps.trial`):** Bí cảnh khiêu chiến 9 tầng liên hoàn tại quảng trường Làng (`800, 468`), mốc thưởng Tầng `3 / 5 / 7 / 9`, Boss Tầng 9 *Đạo Chủ Vấn Đạo* kèm hộ vệ tinh anh; thất bại chỉ rút về Làng hồi phục, không mất kiếp.
   - **🌟 Vòng Lặp Hóa Thần Viên Mãn (`F10` — `#hoa-than-modal`):** Cho phép tu sĩ Hóa Thần chuyển hóa mỗi `500 Tu Vi dư` thành `+1 ☯ Điểm Ngộ Đạo & +5 năm Thọ Nguyên`.
   - **⚡ Lôi Điện Báo (`F12`), Hỏa Hồ 3 Tia Rẻ Quạt (`F13`), Alpha 5 Từ Tố Dị Chủng (`F14` — *Cuồng Nhiệt, Hàn Khí, Lôi Giáp, Hấp Huyết, Tốc Ảnh*), 4 Thời Tiết Đặc Trưng, Tái Sinh Tài Nguyên `120s` & Kỳ Ngộ Linh Mạch (`F15`).**

3. **Chiến Đấu 2.0, Trận Pháp, Thủ Lò & Xưởng Rèn Chuyên Sâu (`F16–F21`):**
   - **Combat Juice 2.0 & Thu Liễm Kiếm Ý (`F16`):** Đâm `[K]` định hướng con trỏ, Lướt Phản Kích tích trữ Bạo Kích cho đòn kế, **Tam Tài Kiếm Quyết** (`Cắt → Đâm → Đập`), **`[U]` Thu Liễm Kiếm Ý** kìm đòn giữ `1 HP` cho quái chưa mở thế săn Bước 1, số sát thương nảy vòng cung viền mực đen.
   - **Thủ Lò `[T]` Chọn Ô / `[Backspace]` Thu Lò Khẩn Cấp (`F17`)** & **Trận Pháp Xem Trước Đường Nối + Buff `☯ Nhân Trận Hợp Nhất` (`F18`).**
   - **Xưởng Luyện Khí Hợp Nhất (`F19`):** Tinh luyện Quặng → `⚙ Tinh Thiết`, Đúc Bảo Giáp **`x1 / x5`**, duyệt trực tiếp mọi món Mặc/Túi/Rương để Cường Hóa `+1→+10`, Giải Ấn, **🔮 Tẩy Luyện Dòng Phụ** (khóa dòng giữ nguyên) và **🌟 Thăng Bậc Cảnh Giới**.
   - **Hành Trang Thông Minh (`F20`):** Tách riêng **`🔒 Khóa Rác`** (vô hạn) với **`☯ Bảo Hộ Luân Hồi`** (tối đa `2` món), chế độ **`⚙ Tự Tách Phàm/Linh`** khi nhặt, lọc Rương & tách nhanh từ Rương.
   - **Đồ Giám Bảo Giáp 5 Bộ (`5×6`), Luyện Đan `x1/x5` & Bình `🧪 Tụ Khí Linh Lộ` Bỏ Túi (`F21`).**

4. **HUD PC/Mobile, Kinh Mạch, Hoạ Đồ, Âm Nhạc 32 Nhịp, DPS Meter & Thành Tựu (`F22–F29`):**
   - **Thanh Kỹ Năng Đáy PC (`#hud-bottom`) & Túi Đeo Lưng `[X]` (`F22`), Mobile `844×390` ẩn sạch nút cảm ứng sau mọi Modal + hộp thoại xác nhận `☠` (`F23`).**
   - **Kinh Mạch Phím Tắt `1–4` & Hoàng Kim Chu Thiên (`>=3/5` Tâm Vàng, `F24`), Hoạ Đồ Ngũ Phương Linh Giới `[Tab]` (`F25`).**
   - **Tủ Đồ Xoay 4 Hướng + Xem Thử Động Tác + Sắc Phục Bộ 4/6 Món + Đổi Mặt/Tóc Khi Luân Hồi (`F26`), Giai Điệu 32 Nhịp + Tách Riêng BGM/SFX (`F27`).**
   - **Phòng Thử Nghiệm `[F2]` Đo DPS Thời Gian Thực & Đủ 4 Thiên Phú Đạo Quả (`F28`), Xuất/Nhập Mã Khe Lưu Base64 (`VKLD1:...`) & Bia Thành Tựu Vạn Kiếp 12 Mốc (`F29`).**

---

## 4. Cấu Trúc Module Hiện Tại (17 File JS Trong `src/`)
- `index.html` / `style.css` — Giao diện Giấy Dó 8-Bit, `#hud-bottom`, `#status-modal` 4 Tab, `#village-npc-modal` Xưởng Rèn Hợp Nhất, `#worldmap-modal`, `#trial-modal`, `#hoa-than-modal`, `#tomb-choice-modal`, `#confirm-reincarnate-modal`, `#save-io-modal`, `#sandbox-panel` + `#sandbox-dps-meter` và Mobile Touch HUD.
- `src/config.js` — Thông số 7 bản đồ (`village, wood, ice, fire, thunder, trial, sandbox`), 5 cảnh giới, 6 yêu thú, 5 Từ Tố Alpha, 12 Thành Tựu Vạn Kiếp & công thức chế tác.
- `src/assets.js` / `src/char_visuals.js` / `src/audio.js` — Tài sản PNG + procedural pixel-art (`mon_thunder_leopard_anim`, `elixir_linh_lo`), nhân vật `96×96` đa lớp có nhuộm sắc phục theo Bộ 4/6 món, và WebAudio Ngũ Cung 32 nhịp tách riêng BGM/SFX.
- `src/save.js` — Lưu trữ 3 Khe Độc Lập (`save, meta, tombs, chest`), khóa cách ly `sandboxLock` và Xuất/Nhập gói Base64 `VKLD1:`.
- `src/equipment.js` / `src/village.js` / `src/sandbox.js` — Hệ thống Bảo Giáp 6 Ô (Tẩy Luyện, Thăng Bậc, Bảo Hộ vs Khóa, Tự Tách), 4 NPC Tứ Đường & Phòng Thử Nghiệm `[F2]`.
- `src/objects.js` / `src/world.js` / `src/arrays.js` / `src/forge.js` / `src/enemy.js` / `src/player.js` / `src/meridian.js` / `src/touch.js` / `src/game.js` — Toàn bộ sinh thái, thời tiết, Kỳ Ngộ, Vấn Đạo Đài, chiến đấu, Kinh Mạch, cảm ứng đa điểm và vòng lặp chính (`window.__VKLD_APP__`).

## 5. Kiểm Thử & Trạng Thái Bàn Giao
- Đã kiểm tra cú pháp toàn bộ **17/17 file JS** (`node --check` exit code `0`), vượt qua trọn vẹn **6/6 tầng kiểm thử tự động Playwright E2E** trên cả Desktop (`1280×720`) và Mobile Landscape (`844×390`) với **0 lỗi console / pageerror / HTTP**, đóng gói gọn nhẹ `van-kiep-luyen-dao-web.zip` (`~1.5MB`, loại trừ thư mục nguồn thô `assets/sheets_raw/`) và đồng bộ đầy đủ lên Google Drive.

## 6. Tiếp Nhận GitHub & Ổn Định Phase 2 — 01/12/2026

### Nguồn và quy trình chính thức

- Repository chính thức: https://github.com/NDLx05/van-kiep-luyen-dao
- Đã fetch/đối chiếu `origin/main`: `b2bb7869cf5ebeecfe306b28d5ee3ff42adc3b32` (29/11/2026). Nhánh làm việc: `update-from-antigravity`.
- Đã tạo `AGENTS.md` ghi quy trình được chủ dự án yêu cầu: đọc bàn giao, kiểm tra GitHub trước khi sửa, kiểm thử sau sửa, cập nhật bàn giao, rà bí mật, tạo commit cục bộ, **chờ xác nhận trước khi push**; **không force push / không tự merge main**.
- Bản Drive bổ sung 4 module chưa có trên `main`: `char_visuals.js`, `equipment.js`, `village.js`, `sandbox.js`; nâng từ 13 lên 17 file JS. Nội dung các thiết kế `docs/01`–`04` và `ASSET_LIST.md` tương đương `main` nếu bỏ khác biệt xuống dòng.
- Đủ 68 PNG được config tham chiếu; giữ nguyên toàn bộ 79 PNG Git đang quản lý, gồm 11 sheet thô. Không xóa hoặc vẽ lại đồ họa.

### Đã hoàn thành đợt này

1. **Bổ sung kiểm thử có thể chạy lại:** `package.json`, lockfile, kiểm tra cú pháp/tham chiếu asset, Node test và Playwright desktop/mobile. Công cụ phát triển không tạo phụ thuộc runtime cho game.
2. **Nhập save an toàn:** kiểm tra cấu trúc trước khi ghi; từ chối version ngoài 1–4; không sửa object đầu vào; lỗi gói nhập không được xóa save đích. Gói xuất có `save: null` vẫn khôi phục được khe trống có chủ ý.
3. **Journal lưu đồng bộ:** một bản journal đầy đủ cho `save/meta/tombs/chest` được ghi trước các khóa v2. Khi các khóa v2 ghi lỗi giữa chừng, các hàm đọc dùng journal và hoàn tất khôi phục ở lần tải sau. Nếu chính journal không ghi được, trả lỗi và giữ nguyên bản bền vững cũ.
4. **Luân hồi và kế thừa mộ:** trì hoãn ghi mộ/rương/meta trong luân hồi cho tới giao dịch lưu chung; giữ đủ 3 ô kiếm, Cực Hỏa, trang bị và Tinh Thiết qua F5 giữa màn hình luân hồi. Nếu bộ nhớ chặn toàn bộ giao dịch, giữ màn hình xác nhận để người chơi giải phóng bộ nhớ và thử lại. Luồng nhận di vật không còn ghi mộ đã mở trước khi lưu nhân vật.
5. **Save v1:** thêm dấu di trú một lần để save cũ không tự xuất hiện lại sau khi xóa save mới.
6. **Thu Liễm Kiếm Ý:** sửa đòn đánh tiếp tại 1 HP vẫn giết quái chưa hoàn tất bước 1; có ca kiểm thử mở thế bằng Đập rồi kết liễu bằng Đâm.
7. **Tài liệu/bảo mật:** sửa mô tả Alpha thành 5 từ tố và buff Nhân Trận theo mã thực tế; bỏ qua công cụ, báo cáo kiểm thử, ZIP cục bộ và file thông tin xác thực; thêm quét mẫu bí mật trước commit. ZIP sao lưu giữ nguyên trên ổ đĩa, không đưa vào commit và không còn đại diện cho source đã sửa.

### Kiểm chứng thực tế

- `npm run check`: **17/17** module hợp lệ, liên kết đủ trong HTML; **68/68** PNG tham chiếu có mặt và đúng kích thước frame tối thiểu; **7 bản đồ**.
- `npm test`: **16/16** ca đạt, gồm lỗi nhập/ghi save, di trú, sandbox, Cực Hỏa/ô kiếm, bảo hộ trang bị, hồi tài nguyên và thu lò.
- `npm run test:browser`: **16/16** ca đạt trên Chrome desktop **1280×720** và mobile giả lập **844×390**. Kiểm tra khởi động/di chuyển, 4 NPC/4 tab, 4 vùng, sandbox không đổi save, thua Vấn Đạo Đài, F5 luân hồi có lỗi bộ nhớ, thử lưu lại, phím tắt/ẩn touch khi nhập liệu và mở trực tiếp `file://index.html` kèm save/reload.
- Các ca trình duyệt không ghi nhận lỗi `pageerror`, console loại `error` hoặc HTTP ≥400. Đã xem ảnh làng desktop và modal mobile. Chưa kiểm chứng cảm giác âm thanh bằng tai hoặc thiết bị điện thoại thật.
- Rà mẫu bí mật ở working tree và nội dung stage trước commit; không phát hiện mẫu bí mật. Đây là kiểm tra mẫu thông dụng, không phải chứng nhận bảo mật tuyệt đối.
- Kết quả/ảnh/trace chỉ lưu cục bộ trong `.qa/` và `test-results/`; không commit. Không push và không merge trong nhiệm vụ này.
- **Kiểm tra trước commit (01/12/2026):** đủ 35 blob trong Git index khớp file làm việc; toàn bộ JS/JSON được stage đã qua parse, không có file bị xóa hoặc asset thay đổi; 79 PNG vẫn cùng hash với `origin/main`. Quét bí mật và `git diff --cached --check` đạt; kết quả kiểm thử gần nhất là 16/16 ca logic và 16/16 ca trình duyệt đều đạt.
- **Đã gỡ vướng danh tính Git (01/12/2026):** `user.name` và `user.email` đã được đọc từ `.git/config`; `GIT_AUTHOR_IDENT` và `GIT_COMMITTER_IDENT` đều hợp lệ. Đối chiếu hash xác nhận đủ 35 file vẫn khớp bản kiểm tra trước (kể cả ghi chú kiểm tra lại đã bổ sung trong lần bàn giao trước), source không đổi. Theo yêu cầu chủ dự án, không chạy lại toàn bộ kiểm thử; chỉ cập nhật bản ghi bàn giao và báo cáo tiếp nhận, kiểm tra diff/quét bí mật trước khi tạo commit cục bộ. Giữ nhánh `update-from-antigravity`; không push, force push hoặc merge vào `main`. Mã commit được báo sau khi Git xác nhận tạo thành công; tra cứu bằng `git log -1 --oneline`.

### Việc tiếp theo

1. Kiểm chứng và hoàn thiện **checkpoint Vấn Đạo Đài khi F5**: hiện chỉ lưu meta trong trial; `applyLoadedData` còn ưu tiên một số giá trị nhân vật/túi từ checkpoint trước khi vào trial. Cần đặc tả phần thưởng nào giữ lại rồi thêm kiểm thử hồi quy.
2. Hoàn thiện **lưu vật phẩm rơi do đầy Túi + Rương khi mở mộ**: `GroundDrop` hiện thuộc bộ nhớ phiên, chưa được serialize; tải lại/đổi bản đồ trước khi nhặt có thể mất phần rơi tràn.
3. Bổ sung ca endgame 9 tầng, hai pha boss, mọi công thức xưởng rèn/đan dược và multi-touch đồng thời; kiểm tra Firefox/WebKit/điện thoại thật, nghe âm thanh và đánh giá cân bằng dài hạn.
4. Bàn giao gốc đặt tiêu đề F1–F30 nhưng chỉ mô tả đến F29. Không tự suy diễn một tính năng F30 mới; dùng báo cáo tiếp nhận làm backlog xác minh tiếp theo.

Chi tiết đối chiếu và cách tái lập: `docs/05-TIEP-NHAN-2026-12-01.md`.

## 7. Thiết Lập Tự Động Chọn Agent Skill — 02/12/2026

### Phạm vi đã kiểm tra

- Đã fetch `origin` và đối chiếu: nhánh làm việc `update-from-antigravity` tại `a44a229`; `origin/main` tại `b2bb7869cf5ebeecfe306b28d5ee3ff42adc3b32`. Working tree ban đầu có `.agents/` và `skills-lock.json` chưa được Git theo dõi; giữ nguyên, không stage.
- Kiểm kê **134 `SKILL.md`** trong `.agents/skills/` của project, **1** trong `~/.agents/skills/` và **6** trong `~/.codex/skills/` (tổng **141**). `node tools/skill-router.cjs --check`: **141 metadata hợp lệ**, không lỗi đọc, không trùng tên và không Skill nào chưa phân loại. Đã xét thêm các thư mục Skill chuẩn của Codex/Claude/Gemini/Antigravity; không quét repo khác hoặc cache trên mọi ổ đĩa. Danh sách đầy đủ, vị trí và giới hạn trong `docs/06-AGENT-SKILLS.md`.
- `skills-lock.json` khai báo 134 Skill. Chưa xác minh thuật toán `computedHash`: so SHA-256 riêng `SKILL.md` cả bytes gốc lẫn LF không khớp, nhưng chưa đủ cơ sở kết luận nội dung bị thay đổi. `--list` xuất SHA-256 quan sát từng file để đối chiếu cục bộ; không xác thực nguồn hoặc helper. Giữ nguyên thư viện và manifest sẵn có, không stage chúng.
- Có helper/script trong các thư mục Skill; không chạy script bên thứ ba nào trong nhiệm vụ này. Chỉ dẫn mới yêu cầu đọc và đánh giá mã script/phụ thuộc/tác động trước khi quyết định chạy.

### Đã hoàn thành

- Cập nhật `AGENTS.md` với quy trình chọn Skill trước nhiệm vụ, bảng route theo 12 nhóm: Game Design, Gameplay, Game Architecture, Pixel Art, Animation, UI/UX, Level Design, Audio, Performance, Testing, Debugging và GitHub.
- Thêm `tools/skill-router.cjs` và `tools/skill-routing.json`: tự tìm Skill, đề xuất theo nhiệm vụ Việt/Anh và file, ghép nhiều chuyên môn, ưu tiên bản project, loại Skill engine/nền tảng khác, báo Skill thiếu/lỗi/chưa phân loại. `--read` xuất đầy đủ nội dung Skill được chọn; không import hay chạy helper. Agent phải xét ý định/phủ định và đọc thêm Skill khi gợi ý từ khóa chưa đủ; đây là công cụ agent gọi theo `AGENTS.md`, không phải hook/daemon hoặc thành phần runtime game.
- Phân loại toàn bộ 141 Skill: **53** dùng khi đúng chuyên môn, **26** có điều kiện theo yêu cầu, **56** thuộc engine/nền tảng khác, **6** hỗ trợ công cụ/Skill. Không có Skill GitHub chuyên biệt; thao tác Git vẫn theo `AGENTS.md`, CI/release mới xét Skill tương ứng.
- Ghi rõ cách đọc toàn bộ Skill đã chọn, cách kết hợp nhiều Skill, ưu tiên project Skill khi trùng tên, giới hạn engine về HTML/Vanilla JavaScript/Canvas 2D/WebAudio, và quy tắc không thực thi script bên thứ ba chưa kiểm tra.
- Không thay đổi source, asset hoặc dữ liệu save của game. Không cài Skill, không chạy script từ Skill, không push hay merge.

### Kiểm chứng và giới hạn

- Đã đọc đầy đủ `HANDOVER.md`, `AGENTS.md` hiện tại và `skill-creator/SKILL.md`; đã kiểm kê tên/mô tả toàn bộ Skill tại các root nêu trên và đọc Skill liên quan để xây dựng route. Không khẳng định đã rà an toàn mọi helper hay đọc toàn bộ 141 phần hướng dẫn; mỗi nhiệm vụ chỉ cần đọc đầy đủ các Skill áp dụng.
- `npm run check`: **PASS**, 17 module JavaScript hợp lệ, 17 module được nạp, 68 PNG tham chiếu tồn tại trong 79 PNG, 7 bản đồ.
- `npm test`: **24/24 PASS**, gồm 16 ca game/save cũ và 8 ca định tuyến mới: task Việt có/không dấu, kết hợp chuyên môn, file context, đo hiệu năng, quyền GitHub, Skill thiếu, metadata YAML và ưu tiên project/không chạy helper.
- `npm.cmd run test:browser`: **16/16 PASS** trên Chrome desktop **1280×720** và mobile giả lập **844×390**, gồm sandbox/save/reload, modal/điều khiển và mở `file://`. Không phát hiện lỗi bị chặn bởi các ca kiểm thử; không có thay đổi source/asset game.
- Quét secret working tree (gồm file mới và thư viện chưa theo dõi): **545 file văn bản, PASS**. Không tạo archive mới hoặc stage archive. Trước commit, dùng `git diff --cached --check` và `node tools/scan-secrets.cjs --staged` để kiểm tra riêng sáu file của nhiệm vụ; chỉ commit nếu đạt.
- Đã kiểm tra CLI `--read` trả nội dung nguyên vẹn cho ba Skill của lỗi save/reload và danh mục liệt kê đủ 141 đường dẫn Skill trong 12 nhóm, UTF-8 đúng.
- Tiếp theo khi thay thư viện: cập nhật danh mục/rule và kiểm tra `--check`; xác minh thuật toán hash nếu cần dùng lock làm cổng tin cậy. Các backlog gameplay trong mục 6 giữ nguyên.
- Theo quy trình hiện hành, có thể tạo commit cục bộ sau khi kiểm tra đạt; chỉ push nhánh làm việc sau khi chủ dự án xác nhận riêng. Không force push hoặc tự merge `main`.

## 8. Hoàn Thiện Điều Phối Chín Nhóm Skill — 03/12/2026

### Phạm vi và kết quả

- Đã đọc toàn bộ bàn giao, fetch `origin`, đối chiếu `origin/main` tại `418a2c27ea393e1bbe9cf8c29853f24b636cfe67` và tạo nhánh riêng `chore/skill-dispatch-20261203` từ đó. Nhánh cũ chỉ thiếu merge commit, không có khác biệt tree; không ghi đè thay đổi cục bộ. `.agents/` và `skills-lock.json` có sẵn, vẫn chưa được theo dõi và không thuộc commit này.
- Đọc metadata của toàn bộ **134 Skill project** cùng **7 Skill cấp người dùng**. Danh mục `docs/06-AGENT-SKILLS.md` nay có mô tả chức năng nguyên văn từ metadata, vị trí và phân loại cho đủ **141 tên Skill**. Phân loại vẫn là **53** dùng khi phù hợp, **26** có điều kiện, **56** engine/nền tảng khác không tự chọn, **6** hỗ trợ; không lỗi metadata, không tên trùng bị che, không Skill chưa phân loại.
- Mở rộng bộ điều phối sẵn có, không tạo lại project: `taskGroups` trong `tools/skill-routing.json` định nghĩa đúng chín nhóm yêu cầu: gameplay/chiến đấu; tu luyện/đột phá; pixel art/đồ họa 2D; animation/hiệu ứng kỹ năng; bản đồ/quái vật; trang bị/cân bằng chỉ số; UI/UX/mobile; FPS/hiệu năng; kiểm thử/sửa lỗi. Các route lưu dữ liệu, WebAudio, procedural, BT/utility, kiến trúc và CI vẫn ghép thêm khi liên quan.
- `tools/skill-router.cjs` có `--matrix`, báo nhóm khớp và vai trò `primary`/`support`, hỗ trợ đường dẫn Windows, gộp cảnh báo Skill thiếu, phân biệt “skill effects” của game với “Agent Skills”. Tu luyện ghép RPG và tiến trình dài hạn; offline mới thêm mô phỏng. Không ép ghép thiết kế bản đồ vào nhiệm vụ chỉ sửa hành vi quái hoặc ngược lại.
- `AGENTS.md` yêu cầu phiên sau tự route trước mỗi nhiệm vụ mới, kiểm tra gợi ý theo ý định, đọc đầy đủ Skill đã chọn và route lại khi đổi chuyên môn. Tự động hóa này dựa vào quy trình agent, không phải hook/daemon. Bảo toàn HTML5/Vanilla JavaScript/Canvas 2D/WebAudio; không sửa source, asset, giao diện runtime hoặc save của game.
- Ranh giới chỉ đọc được ghi trong kết quả `executionPolicy` và quy trình: đọc trọn nội dung Skill, mã helper, chuỗi script/phụ thuộc, tác động file/network và quyền được giao trước khi thực thi. Không đọc được hoặc chưa rõ tác động thì không chạy helper đó. Không chạy helper/initializer/validator bên thứ ba trong đợt này, không tự cài Skill. Metadata/hash không chứng nhận nguồn hay an toàn toàn thư viện.

### Kiểm chứng thực tế

- `node tools/skill-router.cjs --check`: **141**, không lỗi/chưa phân loại/trùng tên bị che. CLI `--list` và `--matrix` được parse/đối chiếu đủ metadata, chín nhóm và các Skill đích đều có cài đặt.
- `--read` của lỗi save/reload được đối chiếu nội dung trả về với bytes UTF-8 đọc từ ba file Skill; cả `game-debug`, `save-systems`, `game-test` đều nguyên vẹn. Kiểm tra danh mục có đủ **141 tên kèm mô tả**, không ký tự thay thế UTF-8.
- `npm.cmd run check`: **PASS**, 17 module liên kết hợp lệ, đủ 68 PNG tham chiếu trong tổng 79 PNG, 7 bản đồ.
- `npm.cmd test`: **39/39 PASS**, gồm 16 ca game/save và 23 ca router. Router có ca cho cả chín nhóm, tổ hợp chuyên môn, Việt có/không dấu, file context/Windows, Skill thiếu, workflow và ranh giới không chạy helper.
- `npm.cmd run test:browser`: **16/16 PASS**, Chrome desktop **1280×720** và mobile giả lập **844×390**; không thay thế kiểm tra điện thoại thật. Báo cáo chỉ ở thư mục QA bị bỏ qua bởi Git.
- `git diff origin/main --exit-code -- src assets index.html style.css`: **PASS**, source và asset game không thay đổi. `git diff --check`: **PASS**. Quét secrets working tree: **545 file văn bản, không phát hiện mẫu bí mật**; không tạo archive mới. Chỉ sáu file tooling/tài liệu/kiểm thử thuộc nhiệm vụ được phép stage, kiểm tra index và quét secrets trước commit cục bộ.

### Giới hạn và việc tiếp theo

- Chọn theo từ khóa/file không thay thế xét ý định của agent, nhất là câu phủ định hoặc mô tả gồm nhiều việc bị loại trừ. Máy khác cần có thư viện Skill tương ứng; Skill thiếu sẽ được báo, không tự tải/cài hay thay engine.
- Khi thêm/cập nhật Skill: chạy `--check`/`--list`, đọc metadata và Skill liên quan, cập nhật phân loại/route và danh mục. Chưa xác minh thuật toán `computedHash` trong lockfile; không dùng nó làm cổng tin cậy.
- Các backlog gameplay mục 6 giữ nguyên; không triển khai trong giai đoạn thiết lập Skill. Commit cục bộ tra bằng `git log -1 --oneline`; chỉ push nhánh sau xác nhận riêng, không force push hoặc tự merge `main`.

## 9. Tích Hợp Skill Vào Nhánh Phát Triển — 03/12/2026

### Git và bảo toàn tiến độ

- Đã kiểm tra commit nguồn đầy đủ `45599d6552685c31b05e367741a1549514b5ffda`, nhánh `chore/skill-dispatch-20261203`, trạng thái working tree/index và toàn bộ diff với `update-from-antigravity`. Trước tích hợp chỉ có `.agents/` và `skills-lock.json` chưa theo dõi, không có thay đổi tracked của người dùng.
- Đã fetch và xác minh trực tiếp GitHub: `origin/update-from-antigravity` tại `13e8afb13bba2eda1eb409a1859742e18b143c3f`, `origin/main` tại `418a2c27ea393e1bbe9cf8c29853f24b636cfe67`, không có cập nhật mới so với lần đối chiếu trước. Nhánh đích là tổ tiên của nguồn, diff chỉ gồm sáu file tooling/tài liệu/kiểm thử; không khác source, asset hay dependency game.
- Đã fast-forward `update-from-antigravity` từ `13e8afb` tới `45599d6`, giữ nguyên commit nguồn và lịch sử tiến độ; không xung đột nội dung, không tạo merge mới vào `main`. `AGENTS.md` nay ghi rõ nhánh phát triển mặc định và các bước kiểm tra trước/sau tích hợp tooling.
- Khi chuyển nhánh, host báo `unable to unlink old ...: Invalid argument` ở ba file router/policy/test và để lại đúng nội dung từ nhánh nguồn. Đã dừng, đọc trạng thái và đối chiếu cả ba với `45599d6`, xác nhận khớp rồi stage đúng các file này để fast-forward không cần ghi lại chúng. Sau đó index sạch; không reset, clean, stash, xóa file hoặc ghi đè source game.

### Rà soát Skill và helper

- Đã đọc lại Skill áp dụng `skill-creator`, kiểm tra mã của router, policy, kiểm thử và script quét secrets. Router chỉ dùng thư viện chuẩn Node và JSON first-party để đọc nội dung; không import/eval/khởi chạy helper, không thêm dependency hoặc lifecycle hook.
- Kiểm kê/rà tĩnh theo mẫu **26 helper Python/JavaScript** trong thư viện cài đặt (**15** của project, **11** cấp người dùng); có script tạo/ghi file, gọi tiến trình hoặc tham chiếu mạng nên không coi chúng là lệnh được phép tự chạy. Các nhãn mẫu chỉ dùng phân loại để xem xét, không phải kết luận có mã độc hoặc chứng nhận an toàn.
- Đã đọc mã ba helper của `skill-creator`: initializer tạo thư mục/Skill rồi gọi generator ghi `agents/openai.yaml`; validator đọc Skill và dùng PyYAML. Không helper nào cần thiết cho lần tích hợp này nên không thực thi hoặc cài phụ thuộc của chúng. Không đưa `.agents/`, lockfile cục bộ hay helper bên thứ ba vào commit.
- Đã ghi SHA-256 trước tích hợp và đối chiếu sau kiểm thử: **553/553 file thư viện Skill giữ nguyên**. Không khẳng định đã rà đầy đủ mọi helper/dependency; vẫn áp dụng cổng đọc mã, phạm vi và quyền trước bất kỳ lần thực thi sau này. Bằng chứng kiểm kê/hash lưu cục bộ trong `.qa/skill-integration-20261203/`, không commit.

### Kiểm chứng sau tích hợp

- `npm.cmd run check`: **PASS**; 17 module, đủ 68 PNG tham chiếu trong 79 PNG, 7 bản đồ.
- `npm.cmd test`: **39/39 PASS**, gồm **23** ca Skill Router và **16** ca game/save. Bao phủ cả chín nhóm, kết hợp chuyên môn, đường dẫn Windows, Skill thiếu, ưu tiên bản project và không chạy helper.
- `node tools/skill-router.cjs --check`: **141 Skill**, không lỗi metadata, không Skill chưa phân loại hoặc trùng tên bị che. Đã kiểm tra CLI `--list`/`--matrix` đủ chín nhóm và các Skill đích tồn tại; `--read` của lỗi save/reload trả nguyên vẹn ba Skill.
- `npm.cmd run test:browser`: **16/16 PASS**, Chrome desktop **1280×720** và mobile giả lập **844×390**. Đây là kiểm thử trình duyệt, chưa kiểm chứng điện thoại thật.
- Đối chiếu với HEAD nhánh phát triển trước tích hợp: source/asset, `index.html`, `style.css`, `package.json` và lockfile dependency giữ nguyên. Ref `main` cục bộ và `origin/main` không đổi. `git diff --check`: **PASS**; quét secrets working tree **545 file văn bản, PASS**. Trước commit bổ sung chỉ stage `AGENTS.md`/`HANDOVER.md`, kiểm tra diff index và quét secrets lại.

### Bàn giao và quyền push

- Người dùng đã yêu cầu rõ push **lần tích hợp này** lên `update-from-antigravity` sau khi kiểm thử thành công. Chỉ push nhánh này theo kiểu thông thường; kiểm tra remote lại trước khi push và xác minh commit remote sau push. Không force push, không push hoặc merge vào `main`.
- Commit nguồn giữ nguyên `45599d6`; commit bổ sung bàn giao tra bằng `git log -1 --oneline` trên `update-from-antigravity`. Các backlog gameplay mục 6 tiếp tục giữ nguyên, chưa triển khai trong nhiệm vụ tích hợp này.
