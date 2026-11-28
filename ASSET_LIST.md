# DANH SÁCH TÀI SẢN 8-BIT — VẠN KIẾP LUYỆN ĐẠO

Toàn bộ tài sản đã được bóc tách nền trong suốt (RGBA PNG), giữ nguyên cạnh pixel sắc nét (`NEAREST`) và căn chuẩn tâm chân (`Anchor Bottom-Center`).

## 1. Nhân Vật Chính & Tư Thế Chiến Đấu (`assets/sprites/`)
| File | Mô tả | Loại |
| :--- | :--- | :--- |
| `chibi_4dir.png` | Tán Tu Thanh Niên 4 hướng (Trước, 3/4, Ngang, Sau) | Strip 4 frame (48x48) |
| `chibi_4dir_middle.png` | Tán Tu Trung Niên 4 hướng | Strip 4 frame (48x48) |
| `chibi_4dir_elder.png` | Tán Tu Lão Niên 4 hướng | Strip 4 frame (48x48) |
| `chibi_slash.png` | Tư thế **Thế Cắt** (Quét kiếm ngang) | 96x96 |
| `chibi_thrust.png` | Tư thế **Thế Đâm** (Đâm kiếm khí xanh) | 96x96 |
| `chibi_slam.png` | Tư thế **Thế Đập** (Bổ dọc phá giáp) | 96x96 |
| `chibi_dash.png` | Tư thế **Lướt Né** (Dash) | 96x96 |
| `chibi_meditate.png` | Tư thế **Tọa Thiền / Tụ Khí** | 96x96 |
| `chibi_middle_front.png` | Tán Tu Trung Niên chính diện chi tiết | 96x96 |
| `chibi_elder_front.png` | Tán Tu Lão Niên chính diện chi tiết | 96x96 |
| `chibi_tamma_front.png` | **Boss Tâm Ma** (Bản sao hắc ám cầm kiếm đỏ) | 96x96 |

## 2. Chân Dung Động HUD (`assets/portraits/`)
| File | Mô tả | Loại |
| :--- | :--- | :--- |
| `expressions_8bit.png` | 6 biểu cảm động (Bình tĩnh, Giận, Tự tin, Đau, Sốc, Tụ khí) | Strip 6 frame (48x48) |
| `stages_8bit.png` | 3 chân dung lão hóa (Thanh Niên, Trung Niên, Lão Niên) | Strip 3 frame (48x48) |

## 3. 5 Loài Yêu Thú 8-Bit (`assets/sprites/`)
| File | Tên Yêu Thú | Thế Đánh Khắc Chế |
| :--- | :--- | :--- |
| `mon_spirit_ginseng.png` | Linh Sâm Chạy Trốn | Đâm (`thrust`) / Trói |
| `mon_stone_beetle.png` | Bọ Đá Tuần Tra | Đập (`slam`) phá giáp |
| `mon_venom_centipede.png` | Độc Ngô Công | Cắt (`slash`) |
| `mon_frost_serpent.png` | Hàn Băng Xà | Đâm (`thrust`) |
| `mon_fire_fox.png` | Tam Vĩ Hỏa Hồ (Tinh Anh) | Đâm (`thrust`) |

## 4. Vật Thể Môi Trường 2D Đã Bóc Tách (`assets/env/`)
| File | Tên Vật Thể | Thuộc Tính Trong Game |
| :--- | :--- | :--- |
| `obj_tree.png` | Cây Cổ Thụ | Vật cản cứng (Solid), đung đưa theo gió |
| `obj_rock.png` | Đá Rêu | Vật cản cứng, **Phá hủy được** (yếu với Thế Đập) |
| `obj_ice_crystal.png` | Tinh Thể Băng | Vật cản cứng, phát sáng xanh, **Phá hủy được** |
| `obj_magma_pillar.png` | Trụ Nham Thạch | Vật cản cứng, phát sáng dung nham cam |
| `obj_thunder_obelisk.png` | Cột Thiên Lôi | Vật cản cứng, phát sáng sét tím |
| `obj_herb.png` | Bụi Linh Thảo | **Tương tác `[G]` Hái** hồi HP & Linh Lực |
| `obj_ore.png` | Mỏ Quặng Linh Thạch | Vật cản cứng, **Phá hủy được** rơi Quặng Thiên Tinh |
| `obj_crate.png` | Rương Gỗ & Hũ Đan | Vật cản cứng, **Phá hủy được** rơi Bình Đan Dược |

## 5. Trận Pháp, Lò Rèn, Cổ Mộ & Pháp Bảo (`assets/props/`)
| File | Mô tả |
| :--- | :--- |
| `flag_wood.png`, `flag_ice.png`, `flag_fire.png`, `flag_thunder.png` | 4 loại Trận Kỳ tự vẽ 2D |
| `furnace_start.png`, `furnace_gold.png`, `furnace_overheat.png`, `furnace_done.png` | 4 trạng thái Lò Đồng Luyện Khí |
| `tomb_sealed.png`, `tomb_open.png` | Cổ Mộ Di Tích Kiếp Trước (Phong ấn / Đã mở) |
| `sword_wood.png`, `sword_ice.png`, `sword_fire.png`, `sword_thunder.png` | 4 nhánh tiến hóa Bản Mệnh Pháp Bảo |
| `elixir_han.png`, `elixir_luu.png`, `elixir_pha.png`, `elixir_tho.png` | 4 Đan Dược hỗ trợ Đả Thông Kinh Mạch |
