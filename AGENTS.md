# Quy trình làm việc — Vạn Kiếp Luyện Đạo

## Nguồn mã chính thức

- Repository chính thức: https://github.com/NDLx05/van-kiep-luyen-dao
- GitHub là nguồn mã chính thức. Bản sao Google Drive/Antigravity là đầu vào khôi phục, không tự động thay thế phiên bản trên GitHub.
- Trước mỗi nhiệm vụ, kiểm tra nhánh, thay đổi cục bộ và lấy phiên bản mới nhất từ GitHub (`git fetch origin`). Đối chiếu với `origin/main`; không ghi đè thay đổi chưa commit.
- Đọc toàn bộ `HANDOVER.md` trước khi triển khai, cùng tài liệu và source liên quan. Tiếp tục chức năng đang dang dở theo bàn giao.

## Phạm vi và bảo toàn

- Không làm lại project từ đầu. Giữ kiến trúc HTML5 Canvas/JavaScript hiện có trừ khi người dùng yêu cầu khác.
- Không xóa hoặc thay thế tài sản đồ họa hiện có nếu chưa được yêu cầu.
- Bảo toàn save thật, tương thích dữ liệu cũ và cách ly dữ liệu sandbox.
- Làm việc trên nhánh riêng; không triển khai trực tiếp trên `main`.

## Kiểm thử và bàn giao

1. Kiểm thử phù hợp sau mỗi lần chỉnh sửa; sửa lỗi và chạy lại các kiểm thử liên quan.
2. Trước khi cập nhật GitHub, kiểm tra cú pháp/toàn vẹn asset, kiểm thử hồi quy và chạy game trên trình duyệt. Kiểm tra desktop và mobile khi thay đổi ảnh hưởng UI/điều khiển.
3. Cập nhật `HANDOVER.md` sau mỗi nhiệm vụ: phần đã làm, kết quả thực tế, giới hạn/lỗi còn lại và việc tiếp theo. Không ghi kết quả chưa chạy.
4. Kiểm tra thông tin bí mật trước khi commit, gồm file mới, diff đã stage và archive. Không commit token, mật khẩu, private key, `.env`, thông tin xác thực hay dữ liệu người chơi.
5. Chỉ stage các file thuộc nhiệm vụ đã kiểm tra. Không thêm `node_modules`, kết quả kiểm thử hoặc ZIP sao lưu vào commit.
6. Tạo Git commit sau khi nhiệm vụ hoàn tất và kiểm thử đạt. Báo commit cùng kết quả kiểm thử cho người dùng.
7. Chỉ push lên nhánh làm việc sau khi người dùng xác nhận. Không coi yêu cầu phát triển hoặc tạo commit là đồng ý push.
8. Không force push. Không tự động merge vào `main`; luôn chờ xác nhận riêng của người dùng.

## Lệnh kiểm tra

- `npm ci` — cài công cụ kiểm thử phát triển theo lockfile; game không cần npm để chạy.
- `npm run check` — cú pháp và toàn vẹn các tham chiếu file/asset.
- `npm test` — kiểm thử hồi quy logic/save.
- `npm run test:browser` — kiểm thử game bằng Chrome desktop/mobile; có thể chọn Edge với `PLAYWRIGHT_CHANNEL=msedge` hoặc cài Chromium và chọn `chromium`.
- Đọc hướng dẫn kiểm thử và báo cáo tiếp nhận trong `docs/` để biết phạm vi kiểm chứng.
