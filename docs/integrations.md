# Hướng dẫn tích hợp nguồn dữ liệu và giọng nói

## Cấu hình bản đồ

Danh mục máy đọc được nằm trong [web/sources.mjs](../web/sources.mjs). Giao diện **Ghi công** đọc trực tiếp danh mục này. Khi đổi nhà cung cấp, thay cả URL và thông tin hiển thị. Nên triển khai Photon và Valhalla riêng khi đưa vào sử dụng thường xuyên. Endpoint mẫu dành cho thử nghiệm thưa, không dùng để tìm liên tục theo từng phím hoặc tải dữ liệu hàng loạt. Kiểm tra [điều kiện máy chủ Valhalla](https://valhalla.github.io/valhalla/start/introduction/) trước khi phát hành công khai.

| Tham số defaults | Đầu vào của dịch vụ | Kết quả mong đợi |
|---|---|---|
| style | MapLibre Style JSON qua HTTPS | Nền theo lược đồ OpenMapTiles, sprite và glyph |
| terrain | Mẫu URL Terrarium z/x/y | Raster DEM 256 px, ghi công theo vùng |
| photon | q, lon, lat, limit | GeoJSON FeatureCollection các Point |
| route | GET với json gồm locations, costing, shape_format | trip.legs[0], maneuvers, polyline6 và summary.time |

Cho phép CORS từ tên miền ứng dụng và header X-Client-Id khi tự triển khai. Chọn khóa Geoapify dùng trên trình duyệt được giới hạn theo miền và hạn mức. Không ghi khóa bí mật vào kho. Trình duyệt gửi khóa trong truy vấn API. Khi nhập khóa, toàn bộ truy vấn tìm kiếm trực tuyến dùng Geoapify, kể cả trong nước. Xóa khóa để quay về Photon.

Với MapLibre, không gỡ ghi công khi thay đổi giao diện. Nền OpenFreeMap dùng dữ liệu OSM và lược đồ OpenMapTiles. Mapzen chỉ bật khi người dùng chọn. Không tải trước ô bản đồ công cộng để tạo gói ngoại tuyến.

## Dữ liệu cục bộ

Mở **Dữ liệu**, chọn nguồn, rồi chọn một tệp cho mỗi lớp. Tọa độ GeoJSON theo WGS84, thứ tự kinh độ rồi vĩ độ. Chỉ dùng khu vực cần thiết, tối đa 8 MB và 25.000 đối tượng mỗi tệp. Chuyển đổi trước từ GeoParquet hoặc NDJSON bằng QGIS hay GDAL. Không tự tải kho dữ liệu toàn cầu.

| Nguồn | Kiểu hình học | Kết quả |
|---|---|---|
| Overture Transportation | LineString, MultiLineString | Nét đường bổ sung |
| Microsoft Building Footprints | Polygon, MultiPolygon | Hình nhà |
| Overture Places | Point, names.primary hoặc name | Điểm và tìm theo tên |
| Foursquare OS Places | Point, name | Điểm và tìm theo tên |
| NPA Đài Loan | Point hoặc mảng JSON có Longitude, Latitude, Address, limit, direct | Điểm camera, hướng và giới hạn khi bấm |

Ví dụ điểm tự tạo để thử bộ đọc, không phải dữ liệu của nhà cung cấp.

```json
{"type":"FeatureCollection","features":[{"type":"Feature","geometry":{"type":"Point","coordinates":[106.7,10.77]},"properties":{"name":"Điểm thử"}}]}
```

Các lớp nhập không thay đổi đồ thị định tuyến hoặc tự đặt giới hạn tốc độ. Không suy đoán camera ngoài phạm vi dữ liệu. Ô tìm kiếm tra tên điểm cục bộ đồng thời truy vấn dịch vụ trực tuyến. Dữ liệu nhập không được tải lên, nhưng thao tác xem một khu vực có thể tạo truy vấn ô bản đồ.

Tùy chọn **Xuất kèm nét đường và nhà** đưa hình học giản lược trong khung bao tuyến cộng biên 400 m vào JSON. Tối đa 20.000 đoạn, tệp xuất tối đa 2 MB. Watch hiển thị tối đa 300 đoạn gần vị trí. Đường đi luôn là lớp riêng. Chỉ giữ biên ngoài nhà. Nếu chia sẻ dữ liệu, giữ các thông báo nguồn theo bản phát hành, kiểm tra điều khoản phối hợp và phân phối dữ liệu. Xem [NOTICE](../NOTICE.md).

## Giọng nói

Trình duyệt dùng SpeechSynthesis vi-VN nếu có. Thiết bị Android chỉ chọn giọng Việt cài sẵn không cần mạng khi người dùng bật đọc. Chất lượng và sự có mặt của giọng Việt phụ thuộc thiết bị. Android không thu âm.

[voice/local.py](../voice/local.py) là công cụ riêng cho máy phát triển. Không tự tải trọng số. Cài môi trường tách biệt và dùng tệp được phép sử dụng. Hai lệnh sherpa và cam cần numpy cùng sherpa-onnx. Piper cần bản CLI tương thích rhasspy trên PATH và tệp cấu hình tương ứng. Gipformer cần bộ suy luận và phụ thuộc từ [G-Group AI Lab](https://github.com/ggroup-ai-lab/gipformer). Chỉ chạy mã nguồn tin cậy.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install sherpa-onnx numpy
python voice/local.py sherpa models/vi/model.onnx "Rẽ phải" --out right.wav
python voice/local.py piper models/vi.onnx "Đi thẳng" --out straight.wav
python voice/local.py cam models/campplus.onnx consent.wav --out vector.npy
python voice/local.py gip models/gipformer-68M-rnnt test.wav --infer-script tools/gipformer/infer_onnx.py --noncommercial
```

- Với sherpa, đặt tokens.txt và espeak-ng-data cạnh mô hình VITS tương thích.
- CAM++ nhận WAV mono PCM 16 bit, 16 kHz và xuất vector đặc trưng cho một đoạn. Muốn phân tách người nói theo thời gian cần thêm phân đoạn và phân cụm. Chỉ dùng bản ghi được cho phép và bảo vệ vector như dữ liệu cá nhân.
- Gipformer 1.0 dùng bộ encoder, decoder, joiner và tokens.txt. Cờ --noncommercial chỉ xác nhận mục đích dùng, không cấp thêm quyền. Không đóng gói trọng số trong APK MIT.
- Các công cụ này chưa nhúng vào Android. Kiểm thử CI kiểm tra tham số và điều kiện bật, không kiểm định chất lượng của mô hình.

## Thêm hệ sinh thái đồng hồ

Lõi [gnav.h](../src/include/gnav.h) tạo trạng thái; [receiver.mjs](../watch/receiver.mjs) hỗ trợ kiểm tra thứ tự JSON v1. Android gửi trạng thái mới nhất qua Wear Data Layer theo đường dẫn /gnav/v1. Trường time là mili giây UTC, label là tiếng Việt, street là tên đường. line chứa cặp x,y theo mét tương đối, trục y hướng bắc. background chứa nhóm 5 số gồm loại 0 đường hoặc 1 nhà, x1, y1, x2, y2. Trạng thái waiting của bộ chuyển Wear báo mất GPS hoặc lệch tuyến. Dữ liệu quá 15 giây bị ẩn. Đồng hồ cần đồng bộ giờ. Data Item có thể gộp cập nhật, không đảm bảo từng lần rung được chuyển tới.

Để thêm Zepp OS, Vela hoặc Huawei, viết cầu nối tương ứng cho SDK hãng. Đầu tiên xác nhận model cho phép cài ứng dụng, kiểm tra kích thước gói và API rung. Chỉ gửi chỉ dẫn dạng chữ nếu thiết bị không hỗ trợ hình học. Không coi thuộc tính Bluetooth là bảo đảm tương thích. Dự án chưa phát hành gói cài cho các hãng này.
