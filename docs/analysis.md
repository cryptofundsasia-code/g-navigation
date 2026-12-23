# Phân rã theo chức năng

Phân tích tĩnh hai tệp được cung cấp. Chỉ xem cấu trúc gói, metadata, tên thành phần, danh mục thao tác và luồng thông điệp trong JavaScript. Không chạy APK hay đưa các gói, ảnh, bản đồ, mã JavaScript thu gọn hoặc bytecode gốc vào kho.

| Thành phần quan sát được | Vai trò suy ra | Cách xử lý trong bản viết mới |
|---|---|---|
| G Navigation 3.0, mã 2173, com.gnavigation.mobile, SDK tối thiểu 32, đích 36 | APK chính và các split ARMv7, tiếng Pháp, mdpi. Bốn tệp DEX, có MainActivity, NavigationNotificationListenerService và GNavWatchNavigationService | Ứng dụng chủ đưa dữ liệu vào Trip. Chưa triển khai đọc thông báo Android |
| Danh mục maneuver, dữ liệu vùng offline, ảnh POI | Phân loại hướng rẽ và hiển thị bản đồ | Chuẩn hóa 9 loại thao tác. Chưa có kết xuất bản đồ |
| app-side.zip, app-side.js, setting.js | Cầu nối điện thoại và đồng hồ. Có tín hiệu HELLO, PING, phiên, cập nhật vị trí, tuyến, cấu hình, truyền ảnh và xác nhận | Xuất ảnh chụp trạng thái dạng JSON. Tầng kết nối do ứng dụng chủ quản lý |
| device.zip, app.bin, page/index.bin, assets | Ứng dụng đồng hồ 2.4.1, mã 314, API 3.0, thiết kế 480. Có tài nguyên tốc độ và quyền rung | Bộ nhận ES module và trình mô phỏng tiếng Việt. Chưa đóng gói Zepp OS |
| Thành phần cuộc gọi, giọng nói và đồng bộ danh bạ trong DEX | Chức năng bổ trợ ngoài chỉ đường | Không yêu cầu các quyền này |

Tên lớp và tài nguyên chỉ cho biết cấu trúc. Hai phiên bản chưa được kiểm tra ghép đôi. Không thể xác nhận đầy đủ hành vi khi chạy từ các dấu vết này.

## Ranh giới tích hợp

1. Ứng dụng chủ lấy chỉ dẫn từ SDK định tuyến hoặc dữ liệu do người dùng cung cấp. Khi tính lại tuyến, cấp mã bước lớn hơn cho chỉ dẫn mới.
2. Lõi kiểm tra trạng thái và tính cảnh báo. Ngưỡng rung do dự án chọn là 5 giây theo tốc độ hiện tại, tối thiểu 30 m. Mỗi bước rẽ báo một lần. Đến đích báo thêm một lần.
3. Sao chép bản tin trước lần gọi tiếp theo. Truyền qua kênh ghép đôi do ứng dụng chủ cung cấp. Giữ nguyên seq khi gửi lại. Bản tin đầy đủ cho phép bỏ qua khoảng trống thứ tự, nhưng một lần rung bị mất sẽ không được phát lại ở bản tin mới.
4. Thiết bị nhận chọn session từ ứng dụng chủ, gọi receiver(session, render, vibrate). Gắn render vào giao diện và vibrate vào API rung. Bộ nhận lưu thứ tự trong RAM, cần lưu riêng nếu muốn chống phát lại sau khởi động.

Giao thức v1 của kho này độc lập với định dạng messageType/payload của gói tham khảo. Trước khi triển khai thực tế cần kiểm thử ngắt kết nối, độ trễ, chạy nền và quyền trên thiết bị đích. Không dùng bản mô phỏng làm nguồn chỉ đường khi lái xe.
