# G Navigation · 0.1.0

Thư viện C99 xử lý chỉ dẫn từng chặng cho điện thoại, đồng hồ và desktop. Có lớp gọi Kotlin/JNI, Swift Package, công cụ dòng lệnh và trình mô phỏng đồng hồ tiếng Việt. Lõi dùng thư viện chuẩn và toán học, không phụ thuộc nhà cung cấp bản đồ. Giao diện C dùng số nguyên 32 bit và con trỏ phiên ẩn để dùng được với cả tiến trình 32 và 64 bit.

Đây là bản viết mới theo [phân tích hai gói tham khảo](docs/analysis.md). Ứng dụng chủ cung cấp tuyến, khoảng cách, ETA và tốc độ. Chưa gồm GPS, tìm đường, bản đồ ngoại tuyến, đọc thông báo, Bluetooth hay ứng dụng cài đặt hoàn chỉnh. Chưa xác minh tương thích với ứng dụng G Navigation gốc.

## Xem thử

Từ thư mục gốc, chạy `python3 -m http.server 8080 --bind 127.0.0.1` rồi mở [trình mô phỏng](http://127.0.0.1:8080/watch/). Trên Windows có thể dùng `py -m http.server 8080 --bind 127.0.0.1`. Chọn **Bước tiếp** hai lần để xem rẽ trái sau 45 m, tốc độ 40 km/h với giới hạn 30 km/h. Viền sáng mô phỏng rung. Dữ liệu mẫu nằm trong [route.ndjson](watch/route.ndjson).

## Biên dịch desktop

Dùng CMake 3.16 trở lên và trình biên dịch C hiện đại. Trên Linux hoặc macOS chạy

```sh
cmake -S . -B build
cmake --build build
(cd build && ctest --output-on-failure)
./build/gnav_demo
./build/gnav_replay 42 < examples/events.txt > trip.ndjson
```

Trên Windows chạy trong Developer Command Prompt của Visual Studio 2022. Đổi Win32 thành x64 và dùng thư mục build khác cho bản 64 bit.

```bat
cmake -S . -B build32 -G "Visual Studio 17 2022" -A Win32
cmake --build build32 --config Release
cd build32
ctest -C Release --output-on-failure
Release\\gnav_demo.exe
cd ..
```

Để tạo DLL, .so hoặc .dylib, thêm `-DBUILD_SHARED_LIBS=ON` khi cấu hình. Với dự án CMake khác dùng `add_subdirectory(g-navigation)` rồi `target_link_libraries(myapp PRIVATE gnav)`. Xem [API C](src/include/gnav.h) và [ví dụ](examples/demo.c). Mỗi phiên chỉ dùng trên một luồng tại một thời điểm. gn_distance tính khoảng cách đường chim bay bằng mét, không tính chiều dài tuyến đường.

## Dữ liệu đầu vào

Mở tệp trip.ndjson bằng nút **Mở NDJSON**. Mỗi dòng [events.txt](examples/events.txt) chứa 9 số nguyên không âm, cách nhau bằng dấu cách.

| Trường | Quy ước |
|---|---|
| seq | Tăng nghiêm ngặt từ 1, tối đa 2147483647 |
| event | 1 bắt đầu, 2 cập nhật, 3 tạm dừng, 4 tiếp tục, 5 đến đích, 6 kết thúc |
| step | Mã bước dương, giữ nguyên trong cùng thao tác, tăng khi đổi bước |
| turn | 0 thẳng, 1 trái, 2 phải, 3 giữ trái, 4 giữ phải, 5 quay đầu, 6 vòng xoay, 7 nhập làn, 8 lối ra |
| meters, remaining | Mét đến thao tác và đến đích, remaining ≥ meters |
| eta | Số giây còn lại |
| speed, limit | km/h, giới hạn 0 nghĩa là chưa biết |

Ngoài event 2, điền 0 cho 7 trường cuối. Bắt đầu trước cập nhật, chỉ tiếp tục khi đang tạm dừng. Sau khi đến đích chỉ được kết thúc. Mở phiên mới với ID dương khác cho chuyến tiếp theo. Hàm C trả 0 khi thành công, 1 nếu dữ liệu sai, 2 nếu sự kiện cũ, 3 nếu sai trạng thái. Khi lỗi, bản tin trước vẫn giữ nguyên.

## Android

Đặt kho trong thư mục g-navigation bên cạnh module app. Cài NDK và CMake, thêm vào khối android của app/build.gradle.kts, hoặc gọi add_subdirectory từ CMake hiện có.

```kotlin
externalNativeBuild {
    cmake { path = file("../g-navigation/CMakeLists.txt") }
}
sourceSets.getByName("main").java.srcDir("../g-navigation/android")
```

Giữ tên JNI bằng quy tắc R8 `-keep class org.gnav.Trip { *; }`. Dùng Kotlin trong ứng dụng chủ như sau.

```kotlin
org.gnav.Trip(42).use { trip ->
    println(trip.send(1, org.gnav.Trip.Event.START))
    println(trip.send(2, org.gnav.Trip.Event.UPDATE, 1, org.gnav.Trip.Turn.LEFT, 45, 805, 162, 40, 30))
}
```

## iOS và macOS

Trong Xcode thêm thư mục gốc dưới dạng local Swift package rồi liên kết sản phẩm GNavigation. Giữ Trip trên cùng một actor hoặc hàng đợi.

```swift
import GNavigation
func demo() throws {
    guard let trip = Trip(id: 42) else { return }
    print(try trip.send(1, .start))
    print(try trip.send(2, .update, step: 1, turn: .left, meters: 45,
                        remaining: 805, eta: 162, speed: 40, limit: 30))
}
```

## Kiểm thử và giấy phép

Chạy `sh tests/check.sh` với GCC hoặc Clang và Node.js 18+. Bộ kiểm thử đối chiếu dữ liệu C với tuyến mẫu, kiểm tra thứ tự, cảnh báo, trạng thái và thao tác giao diện trên DOM giả lập. Cấu hình CI kiểm tra thêm các đích biên dịch. Kết quả theo từng đích nằm trong [Actions](https://github.com/cryptofundsasia-code/g-navigation/actions).

[MIT](LICENSE) áp dụng cho mã viết mới trong kho. Không phân phối lại các gói tham khảo hoặc cấp phép lại tài nguyên của chúng.
