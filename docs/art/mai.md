# Thẩm định nhân vật Mai

Mai dùng chung bộ xương, lưới cơ thể và nhóm hoạt ảnh với Hạ. Điểm nhận diện gồm tóc bob nâu đỏ, hai kẹp đồng, khuyên giọt ngọc, áo tím và mặt dây chuyền xanh. Hình đại diện trong sảnh được kết xuất từ cùng mô hình bằng Blender Cycles.

| Hạng mục | Điều kiện đạt | Cách kiểm tra |
| --- | --- | --- |
| Nhận diện | Phân biệt Mai với Hạ ở kích thước nút 62 px, kể cả khi không đọc tên. Tóc không che mắt. | Đặt [Mai](../../games/ember/cast-4.png) và [Hạ](../../games/ember/cast-2.png) cạnh nhau trong sảnh. |
| Đúng trang phục | Chỉ nhóm Style4 hiện. Không lẫn kính, búi tóc hay râu của nhóm khác. | Kiểm tra trong Blender và ở ghế đối diện, ghế bên trên bàn 3D. |
| Liên kết xương | Mọi đỉnh của tóc, kẹp, khuyên có trọng số 1 trên Head. Dây và mặt ngọc có trọng số 1 trên Chest. | Chạy `verify_cast.py` với tệp Mai. |
| Cử động | Có đủ 8 hoạt ảnh nhân vật và hai điểm gắn bài. Không có giá trị vô hạn hoặc thiếu trên xương đầu, ngực và hai bàn tay trong 73 khung hình nổ. | Kiểm tra tự động từng khung hình và xem lại ở tốc độ thật. |
| Cầm bài và bom | Nhìn rõ tay cầm quạt bài, vỏ bom không có đầu ngón tay xuyên qua ở góc cận. | Soi tư thế chờ và khung 1–13 của BlastReact. |
| Gương mặt | Chỉ một lớp mặt hiện ở mỗi khung. Mặt sạch trước khung 17, mặt muội từ khung 17. Đọc được mắt và miệng khi khói tan. | Kiểm tra 73 khung hình và cảnh nổ ở POV của Mai. |
| Cùng bàn | Hai thiết bị phải thấy cùng nhân vật cho mỗi người, kể cả khi vị trí trái, phải thay đổi theo người xem. | Thử hai cửa sổ Chrome, đổi nhân vật trong sảnh rồi bắt đầu và tải lại. |
| Điện thoại | Ở 844 × 390, nút chọn nhân vật nằm trong vùng nhìn thấy. Khi chọn lá cướp, chỉ có lưng bài mục tiêu, cuộn được đến lá cuối. | Kiểm tra trên Chrome ở chế độ cảm ứng mô phỏng. |

## Dựng và kiểm tra lại

Chạy từ thư mục gốc bằng Blender 5.3. Thay `blender` bằng đường dẫn đến chương trình nếu cần.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/art-direction/build_ember_glb.py -- export
blender -b --factory-startup --python-exit-code 1 -P tools/art-direction/build_ember_glb.py -- cast
blender -b build/mai.blend --python-exit-code 1 -P tools/art-direction/verify_cast.py
python games/ember/smoke.py
python tools/check_hub.py
```

Xuất cảnh tạo `build/mai.blend`, `build/ember-reaction.blend`, `build/ember_scene.glb` và gói nhúng `games/ember/assets3d.js`. Xuất chân dung tạo bốn tệp PNG trong thư mục game. Các phép kiểm tra xương không đo va chạm bề mặt hoặc tốc độ khung hình trên điện thoại thật.
