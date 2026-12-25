# Thiết kế nâng cấp tính chơi lại · Tỷ Phú Phố Việt

**Ngày:** 2026-12-25  
**Phạm vi:** 4 hạng mục được thống nhất cho `games/typhu/` và `shared/rooms.cjs`:
1. **Biến số đầu ván (`Luật Phố`)** chọn ở sảnh phòng & bàn chuyền lượt (`Chuẩn / Khu Vàng / Chiêu Nhanh / Săn Combo / Ngẫu nhiên`).
2. **Cân bằng `hero6` (Huấn Hoa Hồng) & xúc xắc Vàng (`Y`).**
3. **Chuyển lượt nhanh (`Auto-done`)** ở `manage` khi không còn thao tác Mua/Xây hợp lệ.
4. **Emote online** trong phòng Tỷ Phú, dùng lại hạ tầng WebSocket `api.emote`.

**Ngoài phạm vi:** Không thêm Bot AI (hạng mục riêng), không lưu thành tích dài hạn/tài khoản, không thay đổi bố cục 64 ô hay 40 ô đất hiện có.

---

## Kiến trúc & Phương án lựa chọn

Giữ mô hình authoritativeness hiện có của VTGameHub: mọi luật chơi (`variant`, `hot`, cân bằng tướng/xúc xắc) chạy đồng bộ ở `rules.js` & `game.js` (cả local lẫn server), cấu hình phòng và rate-limit emote nằm ở `shared/rooms.cjs`, còn `auto-done` và UI hiển thị đặt ở lớp client (`hud.js`, `map.js`, `table.js`, `lore.js`). Gom logic tính tiền thuê dùng chung 1 helper (`PhoRules.chargeRent`) cho cả đi bộ (`arrive`) và bay Nội Bài (`fly`), và 1 helper chu kỳ hồi chiêu (`PhoGame.cooldown`) cho `unlocked`, sự kiện giảm hồi chiêu, và `MatchHud`.

---

## 1. Biến số đầu ván (`Luật Phố`)

### Các chế độ & ID
- Khai báo trong `PhoRules` (`games/typhu/rules.js`):
  - `variants = ['classic', 'gold', 'fast', 'combo']`, `variantPresets = ['classic', 'gold', 'fast', 'combo', 'random']`, `defaultVariant = 'classic'`.
  - `validVariant(v, allowRandom = false)`: chỉ nhận `variants` (hoặc `variantPresets` khi `allowRandom = true`).
- Luật của từng biến số:
  - **`classic` (Chuẩn):** Giữ nguyên luật hiện tại.
  - **`gold` (Khu Vàng):** Khi `PhoGame.start(...)` khởi tạo chế độ `'gold'`, random `hot = Math.floor(rng() * 8)` (chọn 1 trong 8 khu phố trên bàn). Mọi ô đất thuộc khu `hot` có tiền thuê cơ sở `> 0` cộng thêm **`+1tr`** (lưu cờ `move.gold = true`), cộng dồn với Combo Khu Phố (`+1tr` → tổng `+2tr`), giữ nguyên ngoại lệ Xanh miễn thuê đất (`fee === 0`) và Boy Phố đi lùi miễn thuê, vẫn chịu khóa trần Jack J97 (`1tr`).
  - **`fast` (Chiêu Nhanh):** Kỹ năng tướng mở từ **Vòng 1** và hồi mỗi **4 vòng** (thay vì Vòng 2 và 6 vòng). Hàm `PhoGame.cooldown(g)` trả về `{ start: 1, rounds: 4 }` (mặc định `{ start: 2, rounds: 6 }`) dùng chung cho `unlocked()`, sự kiện COD/Hàng Mã giảm hồi chiêu (`usedAt[i] + rounds - 1 > round(g)`), và hiển thị `MatchHud`.
  - **`combo` (Săn Combo):** Khi `PhoRules.hasCombo(g, tile)` kích hoạt (≥ 3/5 ô cùng khu), tiền thuê cộng thêm **`+2tr`** (thay vì `+1tr`) và `lore`/`tileInfo` hiển thị đúng `+2tr`.
  - **`random` (Ngẫu nhiên):** Chỉ là lựa chọn ở sảnh/bàn chờ; khi bắt đầu ván (`PhoGame.start`), chọn ngẫu nhiên 1 trong 3 biến số đặc biệt `['gold', 'fast', 'combo']` và lưu biến số thực tế + `hot` (nếu `'gold'`) vào `g.variant` / `g.hot`.

### Lưu trữ phòng & UI chọn ở Sảnh / Bàn chuyền lượt
- `shared/rooms.cjs`: thêm `variant: PR.defaultVariant` vào phòng `typhu` (cũng mặc định lại nếu chưa có khi đọc SQLite), hỗ trợ `op: 'variant'` (chỉ chủ phòng `i === 0`, `!room.game`, `match === room.match`, `PR.validVariant(variant, true)`), trả `variant` trong state response, truyền `room.variant` vào `P.start(...)`, giữ lại `room.variant` khi `returnToLobby(r)`.
- `games/typhu/table.js`: ngay dưới `paintRoundPicker` ở `roomHud` và màn chọn ghế local (`hud.js` khi `!game && picking`), vẽ 1 hàng pill chọn biến số (`Chuẩn`, `Khu Vàng`, `Chiêu Nhanh`, `Săn Combo`, `🎲 Ngẫu nhiên`) — chỉ chủ phòng / local mới bấm được, khách chỉ xem chip trạng thái.
- Hiển thị trong trận:
  - Khi `g.variant === 'gold'`: các ô đất trống/đã mua thuộc khu `g.hot` trên bàn cờ có viền vàng nhạt phân biệt (`map.js`), `tileInfo` gắn thêm nhãn `★ Khu Vàng +1tr thuê`.
  - `MatchHud` (`companion.js`): hiển thị chip tên biến số hiện tại (và tên khu phố nếu là `Khu Vàng`, vd `Khu Vàng · Hồ Gươm`).
  - Lượt đầu tiên vào `choose` (sau `pick`), nếu `variant !== 'classic'`, hiện ngắn thông báo `roundNote` tên biến số đang áp dụng.

---

## 2. Cân bằng Huấn Hoa Hồng (`hero6`) & Xúc xắc Vàng (`Y`)

- **Huấn Hoa Hồng (`hustle` trong `games/typhu/game.js`):**
  - Mọi lần kích hoạt chiêu đều **luôn cộng `+1tr` (`+U`)** vào `g.bank[i]` và bật `g.discount[i] = true` (giảm `1tr` mua đất hoặc `2tr` xây/nâng nhà 1 lần trong lượt đó).
  - Trên lượt thu (lượt lẻ ở 3–4p hoặc lần đầu ở 2p), nếu chọn đối thủ hợp lệ (`assetsOf(k) < assetsOf(i) && bank[k] > 0`) và không bị Khiên chặn, thu thêm `min(1tr, bank[t])` (tổng nhận `2tr` + giảm giá).
  - Cập nhật copy mô tả trong `table.js` (`HeroArt`), `lore.js` (`skillCutin`), `README.md`, và `game.test.cjs`.
- **Xúc xắc Vàng (`Y` trong `games/typhu/rules.js`):**
  - Giữ nguyên điều kiện *"Trùng số hoặc tổng 2 viên ≥ 11"* (`a === b || steps >= 15`), tăng thưởng từ `2 * unit` lên **`5 * step` (`2,5tr` = `2500`)**.
  - Cập nhật `rules.test.cjs`, `companion.js` (`rules`, `helpPages`), `README.md`. Giữ nguyên chuỗi `'Trùng số hoặc tổng từ 11'` ở trang 2 Sổ tay để `tools/typhu/online.py` tiếp tục khớp.
- **Tiêu chí nghiệm thu cân bằng:** Chạy `node tools/typhu/full_balance.cjs 2000 86420` xác nhận `hero6` tăng từ vùng `18–20%` lên cân bằng (~`23–27%`) và không làm lệch đột biến các tướng khác.

---

## 3. Chuyển lượt nhanh (`Auto-done`)

- Hoàn toàn phía client (`map.js` + `hud.js`), không đổi protocol server để không phá bài kiểm thử E2E/online:
  - Khi ở `game.phase === 'manage' && me === game.current`, kiểm tra điều kiện rỗng: `!PhoRules.canBuy(game) && !game.owner.some((_, x) => PhoRules.canBuild(game, x))`.
  - Chỉ bắt đầu đếm `2200ms` khi bảng rảnh hoàn toàn (`!rolling && !travel && !busy && !building && !aim && !menu && !Book.open && !MatchHud.open && TownFx.inspectedTile() < 0 && !TownFx.cutinLive(now)`).
  - Bất kỳ thao tác nào của người chơi (bấm chạm vào thẻ ô, mở Sổ tay, mở Bảng trận, chọn menu) đều hủy/dừng `auto-done` cho lượt đó; nút `Xong` hiển thị đếm gọn (`Xong · 2s`, `Xong · 1s`) để người chơi biết trước và vẫn bấm ngay được bất cứ lúc nào.
  - Khóa theo `(game.turn, game.rev)` để không bao giờ gửi trùng `submit('done')`. Vì `2200ms` lớn hơn rất nhiều chu kỳ ~50ms của `check_typhu.py` / `online.py`, các bài test tự động bấm `done` trước khi timer kích hoạt và không bị race.

---

## 4. Emote Online (`api.emote`)

- **Backend (`shared/rooms.cjs`):**
  - Mở rộng `op === 'emote'` cho cả `xao` và `typhu`:
    - Với `typhu`: yêu cầu `room.game && match === room.match && room.game.phase !== 'end' && !room.game.out[i]`.
    - Danh sách hợp lệ riêng từng game: `typhu` chỉ nhận `['haha', 'salty', 'mercy', 'gg']`; `xao` giữ nguyên `['taunt', 'scared', 'hehe']`.
    - Giữ rate-limit `2800ms`/ghế; phát `api.emote?.(code, { i, kind: action })`.
- **Frontend (`games/typhu/table.js`, `hud.js`, `map.js`):**
  - Khai báo map nhãn hiển thị: `{ haha: 'Haha 😆', salty: 'Cay cú 😤', mercy: 'Xin tha 🙏', gg: 'Quá đỉnh 🔥' }`.
  - Nút mở khay emote (`💬`, hit `44×44`) chỉ hiện khi `room && game && game.phase !== 'end' && !game.out[me] && !Entry.visible && !Book.open && gallery < 0 && !menu`:
    - Đặt gọn tại mép trái phía dưới hàng ví (`x = safe[3] + 24`, `y = walletLayout().bottom + 24` trên bàn cờ, hoặc khi `hoa`/`rps`/`pick` ở `safe[3] + 24, safe[0] + 64`). Khi mở khay, xếp 4 pill ngang sát bên nút trong vùng safe-area.
  - Khi bấm gửi: gọi `Live.rpc('/typhu-api', { code: room.code, key: room.key, match: room.match, op: 'emote', action: kind })` (dùng kênh nhẹ không set `busy` khóa thao tác chính), kích hoạt cục bộ ngay + đặt cooldown `3000ms`, nhận `Live.onEmote(({ i, kind }) => ...)` bỏ qua duplicate của chính mình trong 900ms đầu (giống `XẠO!`).
  - Hiển thị bong bóng emote (~`2200ms`): Neo ngay dưới ví của ghế `i` (trên `drawFund`) khi đang ở bàn cờ, hoặc cạnh badge ghế `i` khi đang ở màn Chiếu Hoa / Kéo Búa Bao / Chọn tướng để mọi người đều thấy mà không che ô đất hay nút điều khiển.

---

## Kiểm thử dự kiến
- `rules.test.cjs`: thêm test `validVariant`, `gold` (+1tr khu vàng + cộng dồn Combo + giữ Xanh miễn thuê đất), `combo` (+2tr), và `Y` bonus `2,5tr`.
- `game.test.cjs`: thêm test `PhoGame.start` với `variant` (`fast` CD vòng 1 / 4 vòng + COD giảm hồi chiêu, `gold` gán `hot` 0..7, `random` phân giải thành `gold|fast|combo`), và `hero6` luôn nhận `+1tr` + giảm giá + `+1tr` lượt lẻ.
- `room.test.cjs`: test `op: 'variant'` (host đổi ở sảnh, khách bị từ chối, giữ qua SQLite, chọn `random` phân giải khi `start`) và `op: 'emote'` cho `typhu` (chấp nhận 4 kind, từ chối kind lạ / người rời bàn / hết ván / cooldown).
- `npm test`, `node tools/typhu/full_balance.cjs 2000 86420`, `check_table.py`, `check_cinema.py`, `tools/check_typhu.py`, + kiểm thử online & chụp ảnh kiểm tra UI `roomHud`, `Khu Vàng`, `Emote bubble`, `Auto-done`.
