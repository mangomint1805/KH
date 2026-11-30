# Minto Quiz

Trò chơi trắc nghiệm trực tiếp trên lớp, kiểu Kahoot, cho Minto English. Chạy trên GitHub Pages và Firebase. Không cần máy chủ riêng, không tốn phí.

- **Học sinh:** `https://mangomint1805.github.io/KH/` (hoặc quét QR trên màn chiếu). Nhập PIN và tên, không cần đăng nhập.
- **Giáo viên, soạn bộ câu hỏi:** `https://mangomint1805.github.io/KH/admin.html`
- **Giáo viên, màn chiếu:** `https://mangomint1805.github.io/KH/host.html`
- **Giáo viên, lịch sử kết quả:** `https://mangomint1805.github.io/KH/ket-qua.html`

Ba trang giáo viên cần đăng nhập Google bằng tài khoản giáo viên (dùng chung đăng nhập với các web khác dưới `mangomint1805.github.io`).

Cài đặt Firebase lần đầu: xem [FIREBASE.md](FIREBASE.md).

## Cách dùng

1. **Soạn bộ câu hỏi** (`admin.html`): bấm **+ Bộ mới**, kéo thả file vào. Nhận được:
   - Excel theo mẫu Kahoot (`.xlsx`): tiêu đề ở hàng 8, cột B câu hỏi, C–F đáp án, G thời gian, H đáp án đúng (`2`, hoặc `1,3` nếu nhiều đáp án).
   - CSV cùng các cột (có hoặc không có dòng tiêu đề, phân cách bằng `,` `;` hoặc tab).
   - Văn bản dạng đề (`.txt`, `.docx`, `.pdf`, hoặc dán thẳng): `1. …` rồi `(A) … (B) …` hoặc `A. …` mỗi dòng một đáp án, dòng `Answer: B` / `Đáp án: B` / `Correct answer: B`. Cũng nhận bảng đáp án ở cuối (`Answer key` rồi `1-B 2-A …`).

   Hoặc bấm **📚 Tạo từ bài học**: chọn khoá (Pre mới / A mới / Pre cũ / Starter TOEIC), chọn bài, số câu, loại câu (từ vựng, loại từ, cụm từ, ngữ pháp, mẹo làm bài), thời gian, trộn câu / đáp án → bản nháp mở ngay trong trang soạn, xem lại rồi Lưu như bộ thường.

   **📦 Nhóm câu (Part 3/4/6/7):** bấm **📦 Gộp với câu trên** ở các câu liền nhau, khung nhóm hiện phía trên: đoạn văn chung, hình, âm thanh (file ≤ 6 MB hoặc link mp3), **Số câu trên đề** (vd. 32 → hiện 32, 33, 34). Tối đa 5 câu một nhóm; **✂ Tách** đưa câu ra khỏi nhóm, **Bỏ nhóm** để bỏ cả nhóm. Excel: cột I `Nhóm` (câu liền nhau ghi cùng tên), cột J `Đoạn văn` (ghi ở câu đầu nhóm), cột A là số câu trên đề. Văn bản đề: `Questions 147-149 refer to…` + đoạn văn tự thành nhóm 147–149.

   File chỉ được đọc trên máy của thầy, không gửi lên đâu. Sau khi đọc, sửa trực tiếp trong bảng: nội dung, đáp án đúng, thời gian (5–240 giây), điểm (thường / gấp đôi / không tính). Câu lỗi được tô đỏ, sửa xong mới lưu được. Có thể thêm, xoá, đổi thứ tự, nhân đôi câu, nhân bản cả bộ, xuất ngược ra Excel mẫu Kahoot.
2. **Tạo phòng** (`host.html`): chọn bộ, bấm **Tạo phòng**. Màn hình hiện PIN 6 số và QR.
3. **Chơi:** bấm **Bắt đầu**. Mỗi câu: hiện câu hỏi 3 giây, mở 2–4 ô màu (theo số đáp án của câu) kèm đồng hồ. Hết giờ, cả lớp đã trả lời, hoặc bấm **Bỏ qua** thì khoá và công bố đáp án kèm biểu đồ. Sau đó là bảng xếp hạng top 5.
   **Nhóm câu:** màn chiếu hiện nội dung chung bên trái, cả nhóm câu bên phải, một đồng hồ chung (tổng thời gian các câu); có âm thanh thì tự phát khi mở giờ (▶ / ↺, phím **A**). Điện thoại hiện đoạn văn + cả nhóm câu, bấm **Nộp bài** một lần (hết giờ tự nộp câu đã chọn). Hết giờ thì chữa từng câu (Space: Câu 32 → 33 → 34), rồi mới tới bảng xếp hạng.
4. **Cuối game:** bục top 3, nút **Tải kết quả CSV** (tên, điểm từng câu, đúng/sai, thời gian trả lời). Bảng điểm (tên, điểm, hạng, số câu đúng) tự lưu vào **Lịch sử kết quả**.
5. **Lịch sử kết quả** (`ket-qua.html`): xem lại từng buổi, tải CSV, xoá buổi. Thẻ **Cộng dồn** cộng điểm nhiều buổi theo tên học sinh (tổng điểm, trung bình, số lần top 1 / top 3, số câu đúng). Tên khác dấu hoặc chữ hoa tự gộp; tên gõ khác hẳn thì tick rồi bấm **Gộp**.
6. **⛏️ Đào vàng cả lớp**: lúc tạo phòng chọn chế độ Đào vàng (hoặc nút ⛏️ ở bộ câu hỏi). Mỗi bạn tự trả lời liên tục trên điện thoại (`vang.html`), đúng được 10 vàng × hệ số chuỗi (×1.5 / ×2 / ×3 từ chuỗi 3 / 5 / 10); màn chiếu hiện đồng hồ và bảng vàng. Cần luật RTDB mới (FIREBASE.md).
7. **📝 Bài về nhà**: nút 📝 ở bộ câu hỏi tạo link `hw.html?id=…` có hạn nộp; học sinh làm, nộp một lần, xem điểm + đáp án; thầy xem bảng ở `ket-qua.html` thẻ Bài về nhà. Cần luật Firestore mới (FIREBASE.md).
8. **📌 Đề đã dùng với lớp nào**: nhãn dưới mỗi bộ (lớp, ngày, ▶ trên lớp / ⛏️ Đào vàng / 📝 về nhà / ✋ đánh dấu tay; nhãn vàng ≈ khi trùng nhiều câu với bộ lớp đó đã làm, so theo nội dung câu + đáp án). Tạo phòng (ô **Lớp**) và Giao về nhà (ô **Giao cho lớp**) cảnh báo nếu lớp đã làm, bấm **Vẫn dùng** để tiếp. Nút **📌 Đã dùng** để tự đánh dấu / bỏ đánh dấu.

Phím tắt trên màn host: **Space / Enter** sang bước tiếp, **F** toàn màn hình, **J** chọn tới câu (phòng chờ, bảng xếp hạng, lúc chữa; câu đã chơi bị khoá). Góc trái dưới có nút bật/tắt nhạc nền và âm báo (âm thanh tự tạo bằng WebAudio).

## Tính điểm

- Đúng: `round(1000 × (1 − (thời gian trả lời / thời gian giới hạn) / 2))`, tức 500–1000 điểm. Câu gấp đôi nhân 2, câu không tính điểm được 0.
- Thưởng chuỗi đúng liên tiếp: +100 mỗi câu từ câu thứ 2, tối đa +500 (tắt được khi tạo phòng).
- Thời gian trả lời tính theo lúc học sinh bấm (giờ máy chủ Firebase đã hiệu chỉnh), nên mạng chậm vài giây không bị trừ điểm. Luật Firebase chỉ nhận giờ bấm trong vòng 5 giây trước lúc gửi và không sớm hơn lúc mở câu; máy thầy bỏ qua câu trả lời khai giờ sai.

## Tình huống đặc biệt

- Học sinh tải lại trang hoặc rớt mạng: tự vào lại đúng phòng, giữ nguyên điểm.
- Thầy tải lại màn host: tự mở lại phòng đang chơi.
- Mạng yếu: điện thoại báo "Đang gửi…" và tự gửi lại; máy thầy mất mạng thì hiện thanh đỏ và tạm dừng. Thử bằng cách thêm `?sim=weak` vào địa chỉ.
- Vào trễ giữa game: vẫn vào được, các câu đã qua tính 0 điểm.
- Trùng tên: tự thêm số phía sau (`An 2`).
- Dữ liệu phòng tự xoá sau 24 giờ (khi thầy mở lại trang host), hoặc bấm **Đóng phòng** cuối game.

## Cấu trúc

```
index.html          → chuyển tới play.html
play.html           màn học sinh        js/play.js
host.html           màn chiếu           js/host.js
admin.html          soạn bộ câu hỏi     js/admin.js
ket-qua.html        lịch sử kết quả     js/ket-qua.js
vang.html           học sinh Đào vàng   js/vang.js
hw.html             học sinh bài về nhà js/hw.js
js/parse.js         đọc Excel / CSV / văn bản đề
js/common.js        Firebase, đồng hồ máy chủ, âm thanh, tính điểm
js/dadung.js        📌 đề đã dùng với lớp nào, so trùng câu
cap-nhat.js         mục "Có gì mới"
data/bai-hoc/       ngân hàng câu theo bài học (sinh từ test/bai-hoc/*.txt bằng node test/build-bai-hoc.js, đừng sửa tay)
firebase/           luật Realtime Database và Firestore để dán vào Console
test/               kiểm thử (bộ đọc câu hỏi, chơi thử cả trận trên Firebase Emulator)
```

Dữ liệu Realtime Database, nhánh `quiz/{pin}/`: `meta`, `state`, `qpub/{câu}` (câu hỏi, không có đáp án; câu trong nhóm có thêm `g` câu đầu nhóm, `no` số câu trên đề, câu đầu nhóm có `gn` số câu và `p` đoạn văn), `key/{câu}` (đáp án, chỉ ghi khi công bố), `players/{uid}`, `answers/{câu}/{uid}`, `scores/{uid}`, `kick/{uid}`. Nhóm câu khi chơi: `state.q`/`state.qs` là câu đầu nhóm lúc mở giờ, học sinh ghi cả nhóm vào `answers/{từng câu}/{uid}` trong một lần ghi; lúc chữa, `state.q` là câu đang chữa. Bộ câu hỏi lưu ở Firestore `quizzes/{id}` (câu trong nhóm có `g`, nội dung nhóm ở `groups/{g}` = `p`, `no`, `img`, `au`/`aurl`; âm thanh chia phần ở `quizImg/{id}` + `quizImg/{id}_{i}`), bảng điểm từng ván ở `quizResults/{ngày-PIN}` (có `lop` lớp chơi, `fp` mã từng câu; tên gộp lưu ở `quizResults/_gop`, đánh dấu tay "đã dùng" ở `quizResults/_dadung`). Cả hai chỉ tài khoản giáo viên đọc/ghi.

Thư viện tải từ CDN, có ghi phiên bản: Firebase 10.12.2, SheetJS 0.18.5, mammoth 1.6.0, pdf.js 3.11.174, qrcode-generator 1.4.4.

## Chạy thử trên máy

```bash
node test/parse.test.js                       # bộ đọc câu hỏi
node test/build-bai-hoc.js                    # sinh lại data/bai-hoc/ sau khi sửa test/bai-hoc/*.txt (kiểm tra từng câu)
node test/build-rules.js                      # ghép luật cho Emulator
cd test/emu && npx firebase-tools emulators:start --project minto-english
node test/server.js                           # cửa sổ khác: http://127.0.0.1:8000/KH/
node test/e2e.js "Kahoot - ….xlsx"            # chơi thử cả trận: 1 host + 4 người chơi (hình, tạm dừng, thanh tham gia…)
node test/e2e-board.js "Kahoot - ….xlsx"      # 7 người, xem hiệu ứng bảng xếp hạng (lội ngược dòng)
node test/e2e-jump.js "Kahoot - ….xlsx"       # 🔢 chọn tới câu: bắt đầu từ câu 5, nhảy tới câu 11
node test/e2e-nhom.js                         # 📦 nhóm câu: 3 người chơi, nộp cả nhóm, chữa từng câu, bộ cũ, bài về nhà
```

`test/server.js` thay `/acc.js` bằng `test/mock-acc.js` để nối vào Emulator.

## Nguồn tham khảo

- [Rahoot](https://github.com/Ralex91/Rahoot) (MIT, © Ralex91): tham khảo luồng chơi và bố cục màn host / người chơi. Không chép code; phần realtime viết lại bằng Firebase.
- [supabase-community/kahoot-alternative](https://github.com/supabase-community/kahoot-alternative) (MIT): tham khảo cách chia dữ liệu game, người chơi, câu trả lời.
- Không dùng code từ ClassQuiz (MPL-2.0) hay Kuizzy (GPL-3.0).
