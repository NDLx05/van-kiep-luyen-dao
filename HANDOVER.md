# HANDOVER.md — Vạn Kiếp Luyện Đạo (Pixel-Art Tu Tiên ARPG)

> Cập nhật ngày **02/12/2026**: GitHub là kho mã chính thức. Đọc mục **6–7** và `AGENTS.md` để biết trạng thái mới nhất, hệ thống chọn Skill, kết quả kiểm thử và quy trình commit/push. Các mục 1–5 ghi lại bàn giao Antigravity trước đó.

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

## 8. Khôi Phục Hiển Thị Nhân Vật Bằng Bộ Sprite PNG Gốc — 05/12/2026

### Đã hoàn thành
- Nhánh làm việc: `use-original-character-assets` (tách từ `main` `418a2c2`). Không có thư viện Skill cài cục bộ trên VM (`tools/skill-router.cjs` báo thiếu `game-implement`, `rpg`, `game-ai`, `create-game-assets`), nên triển khai trực tiếp theo kiến trúc HTML5 Canvas/Vanilla JS hiện có.
- `src/player.js`: thêm `resolveOriginalSprite()` và cập nhật `Player.draw()` để vẽ nhân vật chính cùng tàn ảnh Lướt Né bằng bộ sprite PNG gốc `96×96` trong `assets/anim/` (`player_walk_*`, `player_run_side`, `player_slash_*`, `player_thrust_side`, `player_slam_side`, `player_dash_side`, `player_meditate`, `player_hurt_reincarnate`, `stage_middle_anim`, `stage_elder_anim`, fallback `chibi_*`), giữ nguyên toàn bộ hào quang 5 cảnh giới/bộ 6 món, Phi Kiếm Hộ Thể, Kiếm Linh, Thu Liễm và combat VFX.
- `src/enemy.js`: Boss Tâm Ma vẽ bằng `assets/anim/boss_tamma_anim.png` (fallback `chibi_tamma_front.png`), giữ nguyên hào quang đỏ, Kiếm Linh Pha 2 và vệt chém.
- `src/meridian.js`: màn Đả Thông Kinh Mạch vẽ trực tiếp bằng `assets/anim/player_meditate.png`.
- `src/equipment.js`: `drawPaperDollCanvas` trong Tab Đạo Thể & Tab Diện Mạo (`#paperDollCanvas`, `#wardrobeDollCanvas`) hiển thị nhân vật PNG gốc theo 4 hướng và 2 thế đứng/xuất kiếm, giữ nguyên hào quang và phi kiếm.
- `src/game.js`: thêm `drawOriginalPortrait()` và dùng `assets/portraits/expressions_8bit.png` (Thanh Niên theo 6 biểu cảm) + `assets/portraits/stages_8bit.png` (Trung Niên / Lão Niên) cho chân dung HUD, bảng Trạng Thái và màn khởi tạo/Luân Hồi. 4 NPC Tứ Đường vẫn giữ nguyên hiển thị qua `CharVisuals`.
- `tests/gameplay.test.cjs`: thêm ca hồi quy kiểm tra `Player.resolveOriginalSprite()` cho đủ trạng thái và 3 độ tuổi.

### Kiểm chứng thực tế
- `npm run check`: **PASS** (`17/17` module JS, `68/68` PNG tham chiếu, `7` bản đồ).
- `npm test`: **25/25 PASS** (gồm 24 ca cũ + 1 ca mới kiểm tra ánh xạ sprite PNG gốc).
- `npm run test:browser`: **16/16 PASS** trên Chrome desktop (`1280×720`) và mobile giả lập (`844×390`). Đã xem trực tiếp ảnh chụp `desktop-village.png`, `mobile-village.png` và `desktop-wardrobe.png` xác nhận nhân vật và chân dung PNG gốc hiển thị sắc nét, không lỗi console/pageerror.

### Giới hạn & việc tiếp theo
- Do bộ PNG gốc chỉ có 1 tạo hình Tán Tu nam (3 độ tuổi + Tâm Ma), các nút chọn mặt/tóc/phụ kiện ở Tab Diện Mạo vẫn hoạt động và lưu dữ liệu bình thường để giữ tương thích save, nhưng ngoại hình hiển thị trên Canvas dùng cố định bộ sprite PNG gốc.
- Lưu ý GitHub Pages hiện trỏ tới nhánh `update-from-antigravity`; sau khi chủ dự án duyệt và xác nhận push/merge, cần đồng bộ nhánh deploy để bản web/điện thoại cập nhật.

### Bổ sung nâng cấp hoạt ảnh & bỏ kiếm bay sau lưng (05/12/2026)
- `src/player.js`: bỏ phần vẽ Phi Kiếm lơ lửng sau lưng trong `Player.draw()` (vẫn giữ kiếm khi ra đòn và Kiếm Linh Ô 3 Nguyên Anh); bổ sung `updateVisualMotion(dt)` nội suy mũ 60fps (`animScaleX`, `animScaleY`, `animTilt`, `animOffsetX`, `animOffsetY`, `animBobY`) cho nhịp thở đứng yên, nhún bước + nghiêng thân khi đi/chạy, co kéo đà đánh (`WINDUP → ACTIVE → RECOVERY`), lướt né (kèm tàn ảnh theo chu kỳ đều `32ms`), tọa thiền và giật lùi khi trúng đòn.
- `src/equipment.js`: bỏ kiếm bay sau lưng trong `drawPaperDollCanvas()` và áp dụng chuyển động thở/vung kiếm mượt liên tục cho khung xem trước.
- Kiểm chứng lại: `npm run check` (**PASS**), `npm test` (**25/25 PASS**), `npm run test:browser` (**16/16 PASS** desktop & mobile); đã kiểm tra ảnh chụp `mobile-village.png` và `desktop-wardrobe.png`.

### Nâng cấp di chuyển toàn diện (05/12/2026)
- **Vật lý & điều khiển (`src/player.js`, `src/world.js`, `src/touch.js`):** gia tốc/giảm tốc nhạy kiểu ARPG (~`0.08s`/`0.10s`), phanh gắt 180° kèm khói phanh, trượt góc vật cản (`World.pushOutRect`) và điều tốc tuyến tính theo độ kéo analog (`mag`) trên joystick điện thoại.
- **Thị giác & Thân pháp 5 Cảnh Giới (`src/player.js`, `src/game.js`):** dấu chân/bụi theo 5 vùng địa hình (Làng, Mộc, Băng, Hỏa, Lôi), vệt gió khi chạy, bóng chân động co giãn theo độ cao bước/lơ lửng; tiến hóa thân pháp 5 cảnh giới (Luyện Khí → Trúc Cơ vệt gió → Kim Đan kim quang & tàn ảnh ngoặt → Nguyên Anh Ngự Phong lướt nhẹ + sóng khí → Hóa Thần tiên quang & tàn ảnh mịn).
- **Camera & âm thanh (`src/game.js`, `src/audio.js`):** camera look-ahead mượt (~`36px` PC / ~`22px` mobile) và tiếng bước chân / gió Ngự Phong 8-bit (`Audio8Bit.playFootstep`) theo 5 vùng địa hình.
- **Kiểm chứng:** `npm run check` (**PASS**), `npm test` (**26/26 PASS**, thêm ca kiểm thử gia tốc/phanh 180°/Ngự Phong), `npm run test:browser` (**16/16 PASS** desktop & mobile).

### Làm lại Model CharVisuals 3 độ tuổi Trẻ → Già & đồng bộ toàn game (05/12/2026)
- `src/char_visuals.js`: nâng cấp model Bán-Chibi 16-bit (`96×96`, 8 frame × 32 động tác) với đổ bóng 3 tầng (`clothDeep`/`clothSh`/`clothHi`), phân tách rõ 3 độ tuổi: **Thanh Niên** (gọn nhẹ mắt sáng) → **Trung Niên** (vai rộng/chững chạc hơn, khăn choàng cổ, tóc mai pha sương, bộ râu quai nón/râu cằm sắc nét ở Nam) → **Lão Niên** (dáng hơi khom đạo cốt lúc đứng/đi bộ và thẳng khi xuất kiếm/ngự phong, khăn đạo bào dài, tóc bạc dài xõa, lông mày bạc, râu tiên 3 tầng bóng bay theo gió và ánh mắt phát linh quang xanh ngọc).
- `src/player.js`, `src/enemy.js`, `src/meridian.js`, `src/game.js`: đồng bộ dùng Model `CharVisuals` mới cho nhân vật chính (giữ nguyên hệ thống di chuyển ARPG mới & bỏ kiếm bay sau lưng), Boss Tâm Ma 2.0 (bản sao hắc ám), màn Kinh Mạch và toàn bộ chân dung HUD/Trạng Thái/Khởi tạo/Luân Hồi.
- `src/equipment.js`, `index.html`: cập nhật Gương Linh Chiếu Ảnh (`drawPaperDollCanvas`) dùng Model mới (bỏ kiếm bay sau lưng) và thêm nút `#btn-wardrobe-age` (`⏱ Tuổi: Thật / Thanh Niên / Trung Niên / Lão Niên`) để xem thử nhanh 3 độ tuổi không đổi Thọ Nguyên thật.
- **Kiểm chứng:** `npm run check` (**PASS**), `npm test` (**26/26 PASS**), `npm run test:browser` (**16/16 PASS** desktop & mobile); đã kiểm tra ảnh chụp `desktop-wardrobe.png` và `mobile-village.png`.
