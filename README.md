# Vạn Kiếp Luyện Đạo — Chibi 8-Bit Tu Tiên ARPG (Bản 5 Bản Đồ Độc Lập & HUD Tối Giản)

## Cách chơi ngay lập tức
1. Mở trực tiếp file **`index.html`** bằng Chrome, Edge hoặc Firefox (tương thích 100% offline, không cần cài server hay file âm thanh ngoài).
2. Tại **Màn Hình Mở Đầu (Giấy Dó 8-Bit)**, chọn **1 trong 3 Khe Lưu Độc Lập (`Khe Lưu #1 / #2 / #3` — hiển thị rõ bản đồ hiện tại)**, sau đó bấm **✦ Khởi Đầu Hành Trình** hoặc **▶ Tiếp Tục**.

## Các Hạng Mục Nổi Bật
1. **Hệ Thống 5 Bản Đồ Độc Lập (`1600×1200` mỗi map) & Làng Tán Tu An Toàn:**
   - **Làng Tán Tu (`village`)** là trung tâm xuất phát & hồi sinh an toàn tuyệt đối (không yêu thú, không bẫy, tạm dừng hao Thọ Nguyên), có **Đài Hồi Nguyên** tự hồi 100% HP & Linh Lực, **Lò Đan Làng (`[G]`)** điều chế Đan Dược, và **4 Cổng Tứ Phương** dẫn tới 4 vùng tu luyện độc lập:
     - **▲ Bắc:** Rừng Cổ Thụ & Đầm Lầy Độc (`wood` ★)
     - **▶ Đông:** Hang Băng Âm Hàn (`ice` ★★)
     - **◀ Tây:** Khe Nứt Địa Hỏa (`fire` ★★★)
     - **▼ Nam:** Lôi Trì Đỉnh Núi (`thunder` ★★★★)
   - Hiệu ứng chuyển cảnh fade mượt `0.25s`, nhạc Ngũ Cung riêng từng bản đồ (bao gồm nhạc Làng thanh bình), khóa cổng khi đang Luyện Khí / đánh Boss Tâm Ma, tự thu hồi Trận Kỳ hoàn `50%` Linh Lực khi rời map. Mini-Map chỉ vẽ bản đồ hiện tại.
   - Khi ngã xuống hoặc Tọa Hóa/Chuyển Thế, **Cổ Mộ** lưu chính xác tọa độ `(x, y)` & `mapId` nơi ngã xuống, nhân vật hồi sinh về trung tâm Làng Tán Tu. Save v3 tự động di trú các file lưu bản đồ 2×2 cũ.
2. **Giao Diện HUD Thoáng Rộng & Bảng Trạng Thái Thời Gian Thực (`C`):**
   - Gỡ bỏ hoàn toàn thanh kỹ năng đáy màn hình (`#hud-bottom`) và hộp cố định giữa trên; chỉ giữ nhãn tên bản đồ gọn nhẹ (`#map-pill`) + nhịp Tam Thức khi giao chiến. Toàn bộ phím tắt PC vẫn hoạt động đầy đủ và được liệt kê trong Menu Tạm Dừng (`ESC`).
   - Bấm **`C`** (hoặc nút **`📜 Trạng Thái (C)`**) mở **Bảng Trạng Thái Giấy Dó 8-bit thời gian thực** (không dừng game): hiển thị chân dung, nội tại độ tuổi, cảnh giới, Thọ Nguyên, HP/Khí/Tu Vi, Sát Thương, Tốc Chạy, Bản Mệnh Pháp Bảo kèm **3 Ô Nguyên Tố click chọn Rèn Tẩy**, Hợp Bích, Tuyệt Kỹ, Nguyên Liệu & Tàn Quyển.
3. **Combat 4 Hướng, Tam Thức Liên Hoàn & 3 Độ Tuổi:**
   - Nối **nhịp thứ 3 liên tiếp** cường hóa đòn kết (`+35%` ST & `+22%` tầm quét). Lướt né (`SPACE`) đúng lúc quái vung đòn kích hoạt **Lướt Phản Kích (`+12` Linh Lực & đòn kế Tất Bạo)**.
   - Vẽ trực tiếp **Bản Mệnh Kiếm xoay theo 4 hướng** & **Phi Kiếm Hộ Thể**. Phân hóa lối đánh *Thanh Niên* (lướt 2 nhịp), *Trung Niên* (chấn khí gom quái), *Lão Niên* (Chí Mạng phóng Kiếm Khí tầm xa).
4. **Săn Bắt 2 Bước Bắt Buộc, Trận Pháp 2D & Thủ Lò Thực Chiến:**
   - Hoàn tất đủ **Bước 1 (Mở thế) → Bước 2 (Kết liễu)** để thu **★ Thượng Phẩm**; **Linh Sâm** bị trói bấm **`[G]` Nhổ Sống**; **Hàn Băng Xà** phóng hụt vào đá tự **Choáng `2s`**.
   - Trận Kỳ có `HP` riêng, bấm **`[Z]`** thu cờ hoàn `50%` Linh Lực, trộn 2 hệ phát **Dị Tượng Chiến Thuật mỗi `2.2s`**.
5. **Hợp Bích 2 Hệ, Kiếm Linh Tự Hành, Kinh Mạch 2D & Độ Kiếp Phi Thăng:**
   - Khảm 2 hệ biến đổi **`Chuột Phải`** thành 1 trong **6 Tuyệt Kỹ Hợp Bích**; đạt Nguyên Anh mở đại chiêu **`[V]` Vạn Kiếm Quy Tông** và thức tỉnh **Kiếm Linh Tự Hành** đủ 3 Ô.
   - Đồ hình **Nhâm - Đốc 5 Đại Huyệt** có **Tâm Vàng Hoàng Kim**; đỉnh Nguyên Anh bấm **`[B]`** vượt **Cửu Trùng Thiên Kiếp & Tâm Ma Bản Thể (2 Pha)** để **Đắc Đạo Phi Thăng (New Game+)**.
6. **Tối Ưu Điện Thoại & Cảm Ứng Đa Điểm (`src/touch.js`):**
   - Tự động nhận diện thiết bị cảm ứng (hoặc bật/tắt `📱 Phím Ảo` trong `ESC`), hỗ trợ **Multi-Touch thực thụ** với Virtual Joystick (`>78%` tự Chạy nhanh), cụm đòn đánh/lướt/kỹ năng và **Nút Ngữ Cảnh Thông Minh** (`[R] Dựng Lò` / `[F] Áp Hỏa` / `[G] Lò Đan Làng - Hái - Nhổ Sâm - Cổ Mộ`).
