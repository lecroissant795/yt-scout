# Hướng dẫn sử dụng YT Scout 📡

YT Scout là công cụ giúp bạn tìm kiếm những video bộ lọc chất lượng nhất trên YouTube trong bất kỳ lĩnh vực nào bằng cách phân tích tỷ lệ tương tác (like/view và comment/view).

## 1. Chuẩn bị: Lấy YouTube API Key
Để ứng dụng hoạt động, bạn cần một API Key của Google:
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Tạo một dự án mới (Project).
3. Tìm và kích hoạt thư viện **"YouTube Data API v3"**.
4. Vào mục **Credentials** (Thông tin xác thực), chọn **Create Credentials** -> **API Key**.
5. Sao chép đoạn mã đó (thường bắt đầu bằng `AIza...`).

## 2. Thiết lập ứng dụng
1. Mở ứng dụng trong trình duyệt.
2. Một bảng thông báo sẽ hiện lên yêu cầu nhập API Key.
3. Dán đoạn mã đã sao chép ở bước trên và nhấn **"Lưu & Bắt đầu"**.
   - *Lưu ý: Khóa này chỉ được lưu cục bộ trên trình duyệt của bạn (LocalStorage).*

## 3. Cách tìm kiếm video hiệu quả
1. **Nhập từ khóa:** Nhập lĩnh vực bạn muốn nghiên cứu (VD: "kiếm tiền online", "review phim").
2. **Chọn khu vực & thời gian:** 
   - Mặc định là Việt Nam và 7 ngày qua.
   - Bạn có thể mở rộng lên 30 ngày nếu ngách của bạn ít video mới.
3. **Nhấn "Tìm kiếm YouTube"**: Đợi ứng dụng quét và tính toán số liệu.

## 4. Sử dụng bộ lọc (Filters)
Sau khi kết quả hiện ra, hãy dùng thanh trượt để lọc ra những video thực sự "viral":
- **Lượt xem tối thiểu:** Loại bỏ các video quá ít view.
- **Tỷ lệ thích (Like Ratio):** Nên để trên 5% để tìm video được khán giả yêu thích.
- **Tỷ lệ bình luận:** Tìm những video có độ thảo luận cao.
- **Gợi ý liên quan:** Nhấn vào các "Chip" gợi ý bên dưới bộ lọc để mở rộng chủ đề nghiên cứu.

## 5. Xuất dữ liệu
- Nhấn nút **"Xuất CSV"** để tải về bảng danh sách video cùng các chỉ số đã tính toán để lưu trữ hoặc phân tích thêm (mở được bằng Excel/Google Sheets).

## 6. Triển khai lên Vercel
Nếu bạn muốn chạy ứng dụng này online:
1. Cài đặt Vercel CLI: `npm install -g vercel`
2. Chạy lệnh: `vercel`
3. Hoặc kết nối kho lưu trữ GitHub của bạn với Vercel, ứng dụng sẽ tự động được build và chạy.

---
**Chúc bạn tìm được những ý tưởng nội dung triệu view!**
