# G Navigation · 0.2.0

Lập tuyến trên trình duyệt, phát thử trên đồng hồ mô phỏng và theo dõi tuyến đã nhập từ Android sang Wear OS. Dự án dùng lõi C99, Kotlin/JNI, Swift Package và ES modules. Đây là bản thử nghiệm kỹ thuật, chưa kiểm chứng khi di chuyển ngoài thực địa.

[Chính sách quyền riêng tư](privacy/index.html) · [Ghi công 17 nguồn](NOTICE.md) · [Dữ liệu và giọng nói](docs/integrations.md) · [Phân tích gói tham khảo](docs/analysis.md) · [MIT](LICENSE)

## Bắt đầu trên trình duyệt

Từ thư mục gốc, chạy lệnh dưới đây rồi mở [G Navigation](http://127.0.0.1:8080/) hoặc [trang chính sách tĩnh](http://127.0.0.1:8080/privacy/). Trên Windows có thể thay python3 bằng py.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

1. Chọn **Dùng mẫu cục bộ** để chạy thử tuyến tại TP.HCM, đổi kiểu mặt đồng hồ và kéo thanh tiến độ. Trang này vẫn cần máy chủ tĩnh nội bộ. Không cần dịch vụ bản đồ bên ngoài.
2. Tải lại và chọn **Đồng ý bật trực tuyến** nếu muốn dùng bản đồ. Chọn ô đi hoặc đến rồi bấm bản đồ. Bạn cũng có thể nhập vĩ độ, kinh độ, hoặc nhập tên rồi nhấn **Tìm địa điểm** và chọn kết quả.
3. Chọn xe máy, ô tô, xe đạp hoặc đi bộ. Nhấn **Tìm đường**. Kiểm tra tuyến và chỉ dẫn trước khi sử dụng. Các chế độ không bảo đảm phản ánh đầy đủ quy định địa phương.
4. Nhấn **Phát thử** hoặc **Theo GPS**. Trình duyệt cần HTTPS hoặc localhost và quyền vị trí. Giữ trang mở khi dùng GPS. Khi lệch tuyến, chọn lại vị trí hiện tại và tính lại đường.
5. Để dùng với điện thoại, chọn **Xuất tuyến cho Android** và chuyển tệp gnav-route.json sang máy. Có thể nạp trước các lớp đường và nhà trong **Dữ liệu** rồi chọn xuất kèm. Không xuất tuyến minh họa. Android đã có sẵn tuyến này.

### Cài thử Android và Wear OS

1. Ghép đôi điện thoại Android và đồng hồ Wear OS có Google Play services. Mở [Actions tạo APK](https://github.com/cryptofundsasia-code/g-navigation/actions/workflows/apk.yml), chọn lần chạy thành công mới nhất và tải gnav-debug-pair. GitHub có thể yêu cầu đăng nhập. Tệp tải có thời hạn.
2. Giải nén rồi cài phone-debug.apk lên điện thoại và wear-debug.apk lên đồng hồ bằng Android Studio hoặc ADB. Dùng hai APK cùng lần chạy để có cùng chữ ký thử nghiệm. Đây là bản debug, chưa ký phát hành.
3. Mở G Navigation trên đồng hồ. Trên điện thoại chọn **Phát thử trên đồng hồ** rồi xác nhận đồng bộ. Phiên mẫu kéo dài khoảng một phút. Kiểm tra hướng, trạng thái kết nối, sơ đồ tuyến và rung.
4. Chọn **Nhập tuyến JSON từ web** và mở tệp đã xuất. Chọn giọng Việt ngoại tuyến nếu máy có cài đặt. Nhấn **Bắt đầu GPS với tuyến đã nhập**, xác nhận phiên và cấp quyền vị trí chính xác. Android xử lý vị trí bằng dịch vụ chạy nền có thông báo.
5. Chọn **Kết thúc** khi xong. **Xóa tuyến đã lưu** xóa bản nhập trong ứng dụng. Xóa riêng tệp tải xuống nếu cần.

Để tự biên dịch, mở thư mục mobile bằng Android Studio với JDK 17, Gradle 8.9, SDK 35, NDK 27.0.12077973 và CMake 3.22.1. Với Gradle đã cài, chạy từ thư mục gốc như sau.

```sh
gradle -p mobile :phone:testDebugUnitTest :phone:assembleDebug :wear:assembleDebug
```

### Giới hạn hiện tại

- Web dùng MapLibre và dịch vụ trực tuyến. Android đọc tệp tuyến đã tải và có thể theo dõi GPS không cần tìm lại tuyến trên máy chủ. Wear OS vẽ hình học tương đối bằng Canvas khi ứng dụng đồng hồ mở. Nét nhà và đường chỉ hiện khi tệp có lớp nền phù hợp. Chưa có gói bản đồ toàn tỉnh hoặc bộ máy tìm đường ngoại tuyến.
- Ghép GPS vào đoạn gần nhất bằng phép chiếu cục bộ, giới hạn tuyến 500 km. Chưa xử lý đầy đủ các giao cắt, cầu vượt, tuyến vòng, đi ngược hoặc mất GPS. ETA tỷ lệ với quãng đường còn lại. Dữ liệu camera nhập chỉ để tra cứu. Chưa tự tính lại tuyến, chưa phát thông báo camera và không đọc cuộc gọi.
- Chưa có gói cài cho Zepp OS, Huawei, Xiaomi, Apple Watch hoặc iPhone. Swift Package là lớp tích hợp. Chưa kiểm chứng rung, tắt màn hình, mất kết nối, độ trễ hoặc pin trên thiết bị thật. Không dùng làm nguồn chỉ dẫn duy nhất.
- Đây là mã viết mới, chưa xác minh tương thích với ứng dụng thương mại cùng tên. MIT chỉ áp dụng cho mã dự án.

### Chính sách và triển khai trang tĩnh

[privacy/index.html](privacy/index.html) độc lập với ứng dụng tương tác, không tải thư viện hoặc tài nguyên ngoài. Android dùng cùng tệp trong assets và hiển thị văn bản gốc không qua WebView. Kiểm thử Chrome trong [web/privacy.cjs](web/privacy.cjs) kiểm tra ngày, nội dung, yêu cầu mạng và cookie trên máy chủ thử nghiệm. Khi thay đổi chính sách, sửa ngày hiển thị, thuộc tính datetime, thông báo lựa chọn trên web và bài kiểm thử. Nếu có loại dữ liệu hoặc mục đích mới, cập nhật giải thích và cơ chế hỏi lại trước khi xử lý.

Kho có [quy trình xuất bản Pages thủ công](.github/workflows/pages.yml) cho nhánh main. Chọn GitHub Actions làm nguồn Pages trước khi chạy Publish navigation site. Kiểm tra cả đường dẫn /g-navigation/privacy/ và các header do máy chủ thực tế trả về sau khi triển khai. Thiết lập dịch vụ bản đồ phù hợp tải sản xuất trước khi công bố rộng rãi.

## Thư viện và trình phát v1

Mở [trình phát NDJSON](http://127.0.0.1:8080/watch/) để kiểm tra bản tin lõi C. Chọn **Bước tiếp** hai lần để xem rẽ trái sau 45 m. Tệp NDJSON khác tệp tuyến JSON của Android.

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

## Nhúng lõi C vào ứng dụng Android khác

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

Chạy `node web/check.mjs` và `python3 -B voice/test_local.py` để kiểm tra các bộ chuyển đổi. Chạy `sh tests/check.sh` với GCC hoặc Clang và Node.js 18+. Bộ kiểm thử đối chiếu dữ liệu C với tuyến mẫu, kiểm tra thứ tự, cảnh báo, trạng thái và thao tác giao diện trên DOM giả lập. Cấu hình CI kiểm tra thêm các đích biên dịch. Kết quả theo từng đích nằm trong [Actions](https://github.com/cryptofundsasia-code/g-navigation/actions).

[MIT](LICENSE) áp dụng cho mã viết mới trong kho. Không phân phối lại các gói tham khảo hoặc cấp phép lại tài nguyên của chúng.
