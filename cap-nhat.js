/* Minto Quiz — "Có gì mới". Thêm mục mới lên ĐẦU danh sách; bản mới nhất tự hiện một lần trên trang giáo viên. */
(function () {
  'use strict';
  var NEWS = [
    { v: '1.25', d: '2026-11-30', items: [
      '🔢 Chọn tới câu (nút 🔢 ở góc trái dưới hoặc phím J): ở phòng chờ thì bắt đầu trò chơi từ câu bạn chọn; lúc chữa hoặc đang xem bảng xếp hạng thì nhảy thẳng tới câu đó, bỏ qua các câu ở giữa.',
      'Câu bỏ qua không tính điểm và vẫn chọn lại được sau. Câu đã chơi bị làm mờ, không mở lại được, để học viên không phải nộp lại.'
    ] },
    { v: '1.24', d: '2026-11-27', items: [
      '👥 Người chơi (nút 👥 hoặc phím N) ngay trong lúc chơi: xem cả lớp, bạn nào đã trả lời câu này (✅), bạn nào bỏ trống liền 2 lượt trở lên (💤, chữ đỏ). Bấm × để mời một bạn ra khỏi phòng.',
      'Không phải chờ bạn treo máy nữa: bạn nào bỏ trống liền 2 lượt (câu hoặc nhóm câu) thì máy không đợi bạn đó, cả lớp làm xong là tự chấm. Ô đếm hiện thêm số bạn 💤. Bạn đó trả lời lại là được tính như cũ.',
      'Bạn bị mời ra giữa chừng vẫn có điểm trong Lịch sử kết quả và file CSV, chỉ không hiện trên bảng xếp hạng nữa.',
      '⏱ Còn 15s (phím L) cho câu nhóm Part 3/4/6/7 không giới hạn giờ: bấm là cả lớp thấy đồng hồ đếm ngược 15 giây trên điện thoại và màn chiếu. Hết giờ, điện thoại tự nộp những câu đã chọn rồi máy chấm luôn.'
    ] },
    { v: '1.23.1', d: '2026-11-11', items: [
      'Theme Thiên thần: nhạc nền phát trọn cả bài, hết bài nối lại từ đầu liền mạch đúng nhịp (không khựng, không có khoảng lặng).'
    ] },
    { v: '1.23', d: '2026-11-09', items: [
      '⏸ Dừng giờ (phím P): chỉ dừng đồng hồ, học viên vẫn làm bài, âm thanh vẫn chạy. Bấm ▶ Chạy giờ để đếm tiếp. Muốn dừng hẳn (khoá điện thoại, tắt âm thanh) thì bấm ⏹ Dừng tất cả.',
      'Câu nhóm Part 3/4/6/7 không giới hạn thời gian nữa (đồng hồ hiện ∞, điện thoại ghi "Không giới hạn"): cả lớp làm xong thì tự chấm, hoặc thầy bấm Chấm bài ⏭. Trả lời đúng là được trọn điểm, không tính nhanh chậm.',
      'Lúc chữa nhóm câu: quay lại câu trước được (nút ◀ hoặc bấm số câu ở trên), chữa lại bao nhiêu lần cũng được.',
      '❓ Xem câu hỏi (phím Q) lúc chữa: hiện câu hỏi và 4 đáp án thật to giữa màn hình, bấm để đóng. Transcript lúc chữa chữ to hơn, khung cao hơn.'
    ] },
    { v: '1.22.1', d: '2026-11-09', items: [
      'Câu hỏi theo nhóm (Part 6, 7…): bài đọc rộng hơn và chữ to hơn, khung câu hỏi gọn lại cho đỡ chiếm chỗ.',
      'Thêm nút 📝 Ẩn câu hỏi (phím H) khi làm câu nhóm: bấm để bài đọc chiếm cả màn hình, bấm lần nữa để hiện lại câu hỏi. Máy nhớ lựa chọn cho các câu sau.'
    ] },
    { v: '1.22', d: '2026-11-08', items: [
      '📚 Tạo từ bài học có thêm khoá "Starter TOEIC" (sách Starter TOEIC 3rd ed.) cho lớp mới bắt đầu: 12 unit, mỗi unit ghép một chủ điểm ngữ pháp với một chủ đề (Unit 1 Trợ động từ · Sức khoẻ, Unit 2 Các thì · Trường học … Unit 12 Liên từ, giới từ · Sở thích).',
      'Mỗi unit có sẵn 31–33 câu ngắn, dễ: nghĩa từ vựng của chủ đề (Anh → Việt, Việt → Anh), loại từ, cụm từ đi kèm, ngữ pháp kiểu Part 5 câu ngắn, mẹo Part 1 / Part 2. Câu soạn mới theo nội dung từng unit, không chép bài tập trong sách.',
      'Bản nháp Starter để "Dùng chung · chưa gán lớp"; muốn gán lớp nào thì chọn ở ô Lớp trước khi Lưu. Phần nghe của sách không đưa vào (audio là một file dài cho cả Part, Part 1 cần ảnh trong sách); thầy vẫn tự gắn audio cho câu hoặc nhóm câu được như thường.'
    ] },
    { v: '1.21.2', d: '2026-11-06', items: [
      '✎ Sửa đáp án lúc chữa: bấm ✎ Sửa đáp án (phím E) rồi bấm vào ô đáp án để thêm hoặc bỏ đáp án đúng, ví dụ cho một câu có 2 đáp án đúng. Điểm cả lớp được chấm lại ngay, điện thoại học sinh cũng cập nhật.',
      'Đáp án mới được lưu luôn vào bộ câu hỏi, lần sau chơi lại không cần sửa nữa.'
    ] },
    { v: '1.21.1', d: '2026-11-06', items: [
      '🎧 Câu nghe có audio riêng: thanh âm thanh mới điều khiển hết được: ▶/⏸ (phím A), ⏪/⏩ 5 giây (phím ← →), kéo thanh thời gian để nghe đúng đoạn, ↺ nghe lại từ đầu, đổi tốc độ. Bấm nhiều lần cũng không bị nhảy câu nữa.',
      'Nghe xong không tự chuyển sang phần trả lời: thầy bấm ⏭ Cho trả lời khi cả lớp sẵn sàng.',
      'Màn chữa luôn hiện đủ 4 đáp án. Transcript ẩn sẵn, bấm 📜 Transcript (phím S) mới hiện.'
    ] },
    { v: '1.21', d: '2026-11-05', items: [
      '📌 Nhớ đề đã dùng với lớp nào: ở trang Bộ câu hỏi, dưới tên mỗi bộ có nhãn xanh ghi lớp đã làm bộ đó, ngày và cách làm (▶ trên lớp, ⛏️ Đào vàng, 📝 về nhà, ✋ đánh dấu tay). Rê chuột vào nhãn để xem đủ các lần. Nhãn vàng "≈ trùng 9/12" nghĩa là bộ này trùng nhiều câu với một bộ khác lớp đó đã làm (so theo nội dung câu hỏi và đáp án, nên bộ nhập lại câu ETS cũ cũng nhận ra).',
      'Tạo phòng: màn chọn bộ có thêm ô "Lớp" (mặc định theo lớp của bộ câu hỏi, hoặc lớp đang lọc). Nếu lớp đó đã làm bộ này hoặc một bộ trùng nhiều câu, máy hiện cảnh báo kiểu "Lớp TOA117110 đã làm bộ này ngày 05/11 (▶ trên lớp)". Không chặn: bấm "Vẫn dùng" là tạo phòng bình thường.',
      'Giao về nhà: hộp giao bài có ô "Giao cho lớp", chọn lớp nào thì cảnh báo ngay nếu lớp đó đã làm. Link bài về nhà tự chọn sẵn lớp đó cho học sinh.',
      'Nút "📌 Đã dùng" ở mỗi bộ: xem lớp nào đã làm, và tự đánh dấu "đã dùng với lớp …" cho lần làm trên giấy hoặc kiểm tra ngoài app (chọn lớp, ngày, ghi chú). Bấm "✕ Bỏ" để bỏ đánh dấu.',
      'Ván chơi cũ chưa ghi lớp thì máy đoán theo mã lớp trong tên bộ hoặc lớp của bộ (có dấu "?"), không đoán được thì ghi "chưa rõ lớp". Lịch sử kết quả giờ cũng hiện lớp của từng ván mới. Không cần dán thêm luật Firebase.'
    ] },
    { v: '1.20.2', d: '2026-11-05', items: [
      '📜 Chữa nhóm câu nghe (Part 3, 4) giờ cũng hiện transcript song ngữ như chữa câu lẻ: dòng đáp án đúng ở trên, rồi tới lời thoại tiếng Anh kèm tiếng Việt. Khung transcript tự cuộn nếu dài.'
    ] },
    { v: '1.20.1', d: '2026-11-05', items: [
      '🎧 Thanh âm thanh của nhóm câu nghe (Part 3, 4) giờ điều khiển được hết: ▶/⏸ Phát, dừng (phím A), ⏪ lùi 5 giây và ⏩ tới 5 giây (phím ← →), kéo thanh thời gian để nghe lại đúng đoạn cần chữa, đổi tốc độ 1× / 0,85× / 0,75×.',
      'Thanh âm thanh có ở cả lúc làm bài và lúc chữa từng câu, nên chữa câu nào thì tua tới đúng đoạn đó.'
    ] },
    { v: '1.20', d: '2026-11-04', items: [
      '📦 Nhóm câu cho Part 3, 4, 6, 7: các câu liền nhau (ví dụ 32–34) làm thành một nhóm có đoạn văn, hình và/hoặc âm thanh dùng chung. Trong trang soạn bấm "📦 Gộp với câu trên" ở câu thứ hai, thứ ba… rồi điền đoạn văn, thêm hình hoặc âm thanh (file mp3 hoặc dán link) và "Số câu trên đề" (ví dụ 32) ở khung nhóm.',
      'Nhập Excel: thêm cột I "Nhóm" (các câu cùng nhóm ghi cùng một tên, ví dụ P7-1) và cột J "Đoạn văn" (ghi ở câu đầu nhóm); cột A ghi số câu trên đề (32, 33, 34). Nhập văn bản đề / Word / PDF: đoạn "Questions 147-149 refer to…" giờ được giữ lại làm đoạn văn của nhóm 147–149. File cũ vẫn đọc như trước.',
      'Trên lớp: màn chiếu hiện đoạn văn / hình / âm thanh bên trái và cả nhóm câu bên phải, một đồng hồ chung (cộng thời gian từng câu); nhóm có âm thanh tự phát khi mở giờ (nút ▶ / ↺ hoặc phím A để phát lại), nhạc nền tự tắt. Điện thoại học sinh hiện đoạn văn và cả nhóm câu trên một màn, chọn xong bấm "Nộp bài" một lần (đổi được trước khi nộp, hết giờ tự nộp các câu đã chọn).',
      'Chữa bài: sau nhóm, thầy bấm Space để chữa lần lượt Câu 32 → 33 → 34 (biểu đồ + đáp án đúng từng câu), đoạn văn / hình vẫn để bên trái, có nút 🖼 Xem lại ảnh. Bảng xếp hạng hiện sau cả nhóm. Điểm từng câu tính như cũ, tốc độ tính theo lúc nộp nhóm.',
      'Bài về nhà: mỗi nhóm một màn kèm đoạn văn, "Câu tiếp" sang nhóm sau (không kèm hình, âm thanh). Đào vàng: câu trong nhóm có đoạn văn hiện đoạn văn phía trên câu hỏi; nhóm câu nghe (có âm thanh) không đưa vào Đào vàng.',
      'Cần dán lại luật Realtime Database (FIREBASE.md, mục Nhóm câu). Chưa dán thì vẫn chơi được: các câu trong nhóm chạy từng câu một như trước, màn chiếu vẫn hiện đoạn văn / hình / âm thanh.'
    ] },
    { v: '1.19', d: '2026-11-04', items: [
      '🎧 Câu nghe có audio: câu hỏi nào gắn audio thì màn chiếu tự phát khi hiện câu. Nghe xong đồng hồ mới bắt đầu chạy. Có nút ▶ Phát lại và ⏭ Cho trả lời luôn.',
      '📝 Chế độ thi thật: bộ câu hỏi bật chế độ này sẽ ẩn chữ của câu hỏi và đáp án, cả trên màn chiếu lẫn điện thoại, chỉ còn A, B, C như lúc đi thi.',
      '📜 Lúc chữa bài, câu có transcript sẽ hiện transcript kèm nghĩa tiếng Việt, đáp án đúng được tô vàng. Bấm 🔁 Nghe lại hoặc phím R để nghe lại câu đó.'
    ] },
    { v: '1.18', d: '2026-11-04', items: [
      '📚 Tạo từ bài học: ở trang Bộ câu hỏi bấm "📚 Tạo từ bài học", chọn khoá (Pre mới, A mới, Pre cũ) rồi chọn bài (Unit hoặc Weekly Revision), có ngay bản nháp câu hỏi soạn theo đúng nội dung bài đó.',
      'Mỗi bài có sẵn khoảng 20–30 câu: nghĩa từ vựng (Anh → Việt và Việt → Anh), loại từ, cụm từ đi kèm, ngữ pháp kiểu Part 5 và mẹo làm bài nghe / đọc. Chọn số câu (10, 15, 20 hoặc tất cả), loại câu, thời gian mỗi câu, có trộn câu và trộn đáp án.',
      'Bản nháp mở trong trang soạn như một bộ mới: thầy sửa, xoá, thêm câu hay đổi đáp án thoải mái, bấm Lưu thì thành bộ câu hỏi bình thường, tạo phòng, Đào vàng hay Giao về nhà đều được.',
      'Trang soạn câu hỏi trên điện thoại không còn bị tràn ngang: các ô đáp án xếp gọn một cột, không phải kéo qua lại.'
    ] },
    { v: '1.17.2', d: '2026-11-03', items: [
      '🔍 Câu hỏi có hình: bấm vào hình, nút 🔍 ở góc hình hoặc phím Z để phóng to toàn màn chiếu. Bấm bất kỳ đâu, Esc hoặc Space để đóng.',
      '🖼 Màn chữa đáp án có nút "Xem lại ảnh" (hoặc phím Z) để mở lại hình của câu vừa làm khi sửa bài.'
    ] },
    { v: '1.17.1', d: '2026-11-03', items: [
      'Nút "Vào phòng" và các nút màu cam đậm hơn một chút, chữ trắng trên nút đọc rõ hơn trên điện thoại học sinh.',
      'Khi mạng lỗi không tải được dịch vụ đăng nhập, thông báo lỗi giờ nằm trong khung trắng dễ đọc thay vì chữ đỏ trên nền tím.',
      'Theme Hành baro: nút chính màu hồng đậm hơn một chút cho chữ trắng đọc rõ.'
    ] },
    { v: '1.17', d: '2026-11-02', items: [
      '🎵 Nhạc nền theme Thiên thần lặp đoạn ngắn hơn (khoảng 23 giây thay vì 34 giây), chỉ phần dạo đầu nhẹ nhàng, không còn nghe đoạn trống.'
    ] },
    { v: '1.16', d: '2026-10-31', items: [
      '⛏️ Đào vàng cả lớp: chế độ chơi mới, chọn lúc tạo phòng (hoặc bấm "⛏️ Đào vàng" ở bộ câu hỏi). Mỗi bạn tự trả lời liên tục trên điện thoại, không chờ cả lớp. Đúng được 10 vàng, đúng liên tiếp được nhân vàng: ×1.5 từ chuỗi 3, ×2 từ chuỗi 5, ×3 từ chuỗi 10. Sai thì hiện đáp án đúng vài giây và chuỗi về 0.',
      'Màn chiếu Đào vàng có đồng hồ đếm ngược (mặc định 5 phút, chọn 3–15 phút), bảng vàng top 10 tự đổi chỗ khi có bạn vượt lên, tổng vàng cả lớp; hết giờ hiện bục vinh danh, lưu vào Lịch sử kết quả và tải được CSV.',
      '📝 Giao bài về nhà: ở mỗi bộ câu hỏi bấm "📝 Giao về nhà", chọn hạn nộp (có thể bật tính giờ từng câu) rồi gửi link cho học sinh. Học sinh nhập họ tên + lớp, làm theo tốc độ của mình, nộp một lần, xem điểm và đáp án từng câu ngay sau khi nộp.',
      'Lịch sử kết quả có thêm thẻ "📝 Bài về nhà": xem bảng từng bạn (điểm, lớp, thời gian làm, đúng/sai từng câu) và tải CSV.'
    ] },
    { v: '1.15.1', d: '2026-10-30', items: [
      'Theme Thiên thần: nhạc nền giờ chỉ lặp đoạn đầu bài (khoảng 34 giây), quay lại đầu bài trước đoạn dồn trống và đoạn drop, nên không còn khúc dồn dập chen vào lúc học sinh đang làm bài. Chỗ quay lại vào đúng nhịp, nghe liền như một bài.'
    ] },
    { v: '1.15', d: '2026-10-29', items: [
      'Bộ câu hỏi chia theo lớp: trang soạn và màn chọn bộ (lúc tạo phòng) gom các bộ theo từng lớp (TOA117110, TOPRE115276, PRE115275), có thanh lọc "Tất cả / từng lớp". Máy nhớ lớp thầy chọn lần trước.',
      'Trang soạn có ô chọn Lớp ngay cạnh tên bộ. Bộ cũ tự nhận lớp theo mã lớp ghi trong tên, ví dụ "(TOPRE115276)"; bộ không ghi mã lớp nằm ở mục "Dùng chung". Bấm + Bộ mới khi đang lọc một lớp thì bộ mới tự gán lớp đó.'
    ] },
    { v: '1.14', d: '2026-10-29', items: [
      'Thanh trên cùng màn chiếu: tên bộ câu hỏi, mã PIN và số người chơi giờ là các thẻ riêng, đổi kiểu theo từng theme (Tím Kahoot, Hành baro, Thiên thần, Băng hoại). Mã PIN to và nổi hơn, số người chơi nảy lên mỗi khi có bạn vào.',
      'Theme Thiên thần đổi sang font pixel VT323: to hơn, rõ hơn và đủ dấu tiếng Việt (font cũ bị vỡ dấu kiểu "kỳ" thành "ky`").'
    ] },
    { v: '1.13', d: '2026-10-29', items: [
      'Nhạc theme không còn để công khai trên GitHub: thầy tải file nhạc lên ở mục "🎵 Nhạc theme" cuối trang Bộ câu hỏi, nhạc lưu trên Firebase và chỉ tài khoản giáo viên nghe được.',
      'Mỗi theme Hành baro / Thiên thần / Băng hoại có nút Tải nhạc lên, Nghe thử, Đổi bài, Xoá. Âm lượng bài mới tự đo và chỉnh cho đều tai với các theme khác.',
      'Theme chưa có nhạc (hoặc mạng chậm chưa tải xong) thì màn chiếu dùng nhạc tự tạo, tải xong tự chuyển sang bài thật.'
    ] },
    { v: '1.12', d: '2026-10-29', items: [
      'Màn chiếu: bấm Space/Enter dồn hay giữ phím không còn làm game nhảy câu; bấm lúc đang hiện "Hết giờ!" không còn kẹt ở câu cuối.',
      'Câu hỏi dài quá 1000 ký tự (hoặc đáp án quá 500) bị chặn lúc lưu thay vì làm kẹt game giữa chừng. Đoạn văn dài nên chụp thành hình.',
      'Đọc đề nhiều phần (mỗi phần đánh số lại và có bảng đáp án riêng) lấy đúng đáp án; đoạn văn dẫn "Questions 3-4 refer to…" không còn dính vào đáp án D.',
      'Nhập file vào bộ đã có câu: hỏi rõ "thêm vào cuối" hay "thay toàn bộ", bấm Huỷ là không nhập gì.',
      'Bấm Lưu hai lần không còn tạo hai bộ trùng; bỏ hình khỏi câu rồi lưu thì hình cũ được xoá.',
      'Tải lại màn chiếu không còn dồn một loạt tiếng "ting" khi bấm lần đầu; file nhạc theme lỗi thì tự chuyển sang nhạc tự tạo.',
      'File CSV an toàn khi mở bằng Excel (tên bắt đầu bằng = + - @). Lịch sử không còn kiểu 5/4 câu đúng, không tự gộp "Thu" với "Thư".',
      'Ctrl+P / Ctrl+F không còn làm tạm dừng hay bật toàn màn hình; tạm dừng đúng lúc học sinh vừa bấm không còn báo nhầm "gửi không kịp".'
    ] },
    { v: '1.11.1', d: '2026-10-29', items: [
      'Sửa lỗi đổi theme mà nhạc nền không đổi theo (hay gặp khi bấm đổi theme nhanh liên tiếp). Giờ đổi lúc nào nhạc cũng đổi ngay sang bài của theme mới.',
      'Hành baro: bỏ dải sóng âm chạy ngang phía sau ô đáp án cho đỡ rối mắt; vẫn giữ cột equalizer ở đáy màn hình.'
    ] },
    { v: '1.11', d: '2026-10-28', items: [
      'Thanh trên cùng (logo Minto Quiz, tên bộ câu, PIN) đổi màu theo theme, cả màn chiếu lẫn điện thoại.',
      'Hành baro làm lại theo phong cách Miku: xanh ngọc – hồng, chữ tròn, viền thẻ xanh ngọc, cột equalizer nhảy ở đáy màn hình, sóng âm chạy ngang, đèn sân khấu xanh – hồng.',
      'Thiên thần làm lại theo phong cách KAngel: nền hồng – tím – xanh trời ô caro, chữ pixel, thẻ câu hỏi thành "cửa sổ máy tính" có thanh tiêu đề minto_quiz.exe, vầng hào quang lơ lửng, tim pixel.',
      'Băng hoại làm lại theo phong cách Honkai Impact 3rd: xanh đêm – vàng, khung cắt góc viền vàng, chữ kiểu HUD, tinh thể đỏ – tím bay lên, lưới lục giác, khung ngắm ở góc màn hình.',
      'Âm lượng đo lại theo độ to tai người nghe (chuẩn LUFS, đo cả bài nhạc): nhạc nền và âm báo 4 theme giờ chênh nhau không quá khoảng 1 đơn vị, gần như không nhận ra.'
    ] },
    { v: '1.10.1', d: '2026-10-28', items: [
      'Theme Hành baro dùng bài nhạc nền "Melt" (bản hộp nhạc). Giờ cả Hành baro, Thiên thần và Băng hoại đều có nhạc thật; Tím Kahoot giữ nhạc tự tạo.',
      'Âm lượng bài mới đã đo và chỉnh cho bằng các theme khác.'
    ] },
    { v: '1.10', d: '2026-10-28', items: [
      'Theme Băng hoại đổi sang nhạc nền "Home Box" (Honkai Impact 3rd).',
      'Mỗi theme có hiệu ứng nền chuyển động riêng: Hành baro có sao, nốt nhạc lấp lánh và 2 luồng đèn sân khấu quét qua lại; Thiên thần có tim, hoa, bong bóng bay lên đung đưa và quầng sáng hồng – tím; Băng hoại có hình neon chớp tắt, lưới chạy và vạch quét ngang. Điện thoại học sinh cũng có hiệu ứng theo theme.',
      'Âm lượng giữa các theme đã được đo và chỉnh cho đều nhau: đổi theme giữa chừng nhạc nền và âm báo không còn lúc to lúc nhỏ.'
    ] },
    { v: '1.9.1', d: '2026-10-28', items: [
      'Màn chiếu thấp (1024×768, 1366×768 — loại máy chiếu hay gặp ở lớp): câu hỏi dài không còn đẩy 4 ô đáp án tràn xuống dưới. Chữ câu hỏi, ô đáp án, đồng hồ và biểu đồ kết quả tự co theo chiều cao màn hình.',
      'Câu hỏi dài (trên 100 ký tự) tự dùng cỡ chữ nhỏ hơn một chút, cả màn chiếu và điện thoại.',
      'Phòng chờ đông (trên 14 bạn): tên nhỏ lại, mã QR thu bớt để còn chỗ; quá đông thì danh sách tên tự cuộn, không đẩy nút Bắt đầu ra khỏi màn hình.',
      'Điện thoại màn hình nhỏ: 4 ô đáp án thấp lại một chút cho vừa, không phải cuộn.'
    ] },
    { v: '1.9', d: '2026-10-28', items: [
      'Theme Băng hoại dùng bài nhạc nền "Gion", theme Thiên thần dùng bài "Approval desire" (thay cho nhạc tự tạo). Hai theme còn lại giữ nhạc cũ.',
      'Bài nhạc chạy liền mạch từ phòng chờ sang lúc trả lời, không bị phát lại từ đầu mỗi câu; 5 giây cuối nhạc nhanh lên một chút. Bảng xếp hạng vẫn tạm tắt nhạc như cũ.',
      'Thanh âm lượng nhạc nền và nút tắt nhạc dùng được cho cả hai bài này.'
    ] },
    { v: '1.8.1', d: '2026-10-28', items: [
      'Tiếng báo khi có bạn chọn đáp án to và rõ hơn hẳn (trước bị nhạc nền che mất). Mỗi lần có bạn trả lời, nhạc nền tự nhỏ lại một chút cho tiếng báo nghe rõ.'
    ] },
    { v: '1.8', d: '2026-10-28', items: [
      'Mỗi theme có nhạc nền và âm báo riêng: Tím Kahoot giữ như cũ; Hành baro kiểu nhạc idol sôi động, tiếng lấp lánh; Thiên thần kiểu hộp nhạc, tiếng chuông và bong bóng dễ thương; Băng hoại kiểu synthwave, tiếng laser điện tử. Đổi theme giữa chừng là nhạc đổi theo.',
      'Bấm 🎵 ở góc trái dưới màn chiếu để mở bảng âm thanh: bật/tắt và kéo chỉnh âm lượng nhạc nền, âm báo riêng từng cái. Kéo thanh âm báo sẽ phát thử một tiếng. Máy nhớ mức âm lượng cho lần sau.',
      'Điện thoại học sinh: câu hỏi chữ to hơn, căn giữa; chữ trên ô đáp án cũng to hơn.',
      'Chỗ trống ------- trong câu không còn bị ngắt làm hai dòng (cả màn chiếu và điện thoại).'
    ] },
    { v: '1.7.1', d: '2026-10-28', items: [
      'Sửa lỗi: khi dùng theme Hành baro, Thiên thần hoặc Băng hoại, điện thoại học sinh không hiện nền xanh (đúng) / đỏ (sai). Giờ theme nào cũng hiện đúng màu.',
      'Theme Thiên thần: dải "Tham gia tại… PIN" phía trên đậm hơn, chữ trắng dễ đọc.',
      'Màn đếm ngược và tạm dừng đổi màu theo theme, không còn phủ tím.',
      'Hành baro: nền xanh ngọc đậm hơn một chút cho chữ trắng rõ hơn; đáp án sai mờ hẳn đi; nút chính màu hồng. Thiên thần: nút chính màu hồng đậm.'
    ] },
    { v: '1.7', d: '2026-10-28', items: [
      'Thêm 3 theme giống web Minto English: Hành baro (xanh ngọc), Thiên thần (hồng – lavender), Băng hoại (xanh đêm neon). Chọn lúc tạo phòng, hoặc bấm 🎨 / phím T để đổi giữa chừng.',
      'Điện thoại học sinh tự đổi màu theo theme của màn chiếu.',
      'Máy thầy nhớ theme lần trước; lần đầu thì lấy theo theme thầy đang dùng trên web Minto English.',
      'Đăng nhập Google trên iPhone (Safari, Zalo) dùng bản sửa lỗi mới của web chính.'
    ] },
    { v: '1.6', d: '2026-10-28', items: [
      'Phòng chờ: mã QR to gần gấp đôi, PIN nằm bên trái, QR bên phải.',
      'Màu xanh dương của ô đáp án đổi sang xanh trời, không còn lẫn với nền tím.',
      'Bảng xếp hạng không còn nhạc nền.',
      'Khi cả lớp đã trả lời, màn chiếu hiện "Everyone\'s locked in! ✅".'
    ] },
    { v: '1.5', d: '2026-10-27', items: [
      'Bảng xếp hạng đẹp hơn: điểm đếm tăng ở chỗ cũ trước, rồi mới đổi chỗ.',
      'Bạn từ ngoài top 5 lội ngược dòng: bay từ dưới lên, nhãn "🚀 Lội ngược dòng ▲n", viền sáng vàng và tiếng vút lên.',
      'Bạn bị đẩy khỏi top 5 trượt xuống mờ dần; mũi tên tụt hạng màu cam cho dễ phân biệt.',
      'Bạn ngoài top 5 mà vượt từ 3 bậc trở lên được nhắc tên dưới bảng để cổ vũ.'
    ] },
    { v: '1.4', d: '2026-10-27', items: [
      'Hình cho câu hỏi (ví dụ Part 1 tả tranh): trong trang soạn, bấm "🖼 Thêm hình" ở từng câu. Hình chỉ hiện trên màn chiếu, máy tự thu nhỏ cho nhẹ.',
      'Nút ⏸ Tạm dừng giữa câu (hoặc phím P): đồng hồ đứng yên, điện thoại học sinh báo "Thầy tạm dừng xíu nha" và chưa bấm được. Thời gian dừng không bị tính vào điểm tốc độ.',
      'Lớp đông bấm cùng lúc thì tiếng "bụp" không còn dồn dập loạn xạ.'
    ] },
    { v: '1.3', d: '2026-10-27', items: [
      'Phòng chờ: mã QR to hơn, nằm ngay đầu màn chiếu.',
      'Đang chơi: thanh "Tham gia tại … · PIN" trên cùng màn chiếu như Kahoot, bạn vào trễ vẫn thấy chỗ vào. Bấm biểu tượng QR để phóng to mã QR.',
      'Mỗi lần có bạn chọn đáp án, máy thầy kêu một tiếng "bụp" nhỏ, càng nhiều bạn trả lời tiếng càng cao.'
    ] },
    { v: '1.2', d: '2026-10-26', items: [
      'Lịch sử kết quả: chơi xong mỗi ván, bảng điểm tự lưu lại. Mở từ nút "📒 Lịch sử kết quả" trên trang bộ câu hỏi để xem lại từng buổi, tải CSV hoặc xoá buổi.',
      'Cộng dồn điểm nhiều buổi theo tên học sinh: chọn các buổi muốn cộng, xem tổng điểm, số lần top 1, top 3, số câu đúng. Tên gõ khác dấu hay chữ hoa vẫn được gộp; bạn nào gõ khác hẳn thì tick rồi bấm Gộp.',
      'Chống gian lận: điện thoại không khai được giờ bấm sớm hơn lúc mở câu để lấy đủ điểm tốc độ.'
    ] },
    { v: '1.1', d: '2026-10-26', items: [
      'Giao diện giống Kahoot hơn: nền tím có hình trôi, đếm ngược 3–2–1 trước câu đầu, chữ "Hết giờ!", ô đáp án đúng nhấp nháy, cột biểu đồ mọc lên.',
      'Nhạc mới: nhạc phòng chờ vui hơn, nhạc lúc trả lời dồn dập và nhanh dần ở 5 giây cuối, trống dồn trước bục vinh danh.',
      'Bảng xếp hạng có hiệu ứng đổi chỗ, điểm đếm tăng dần, mũi tên cho bạn vừa lên hạng.',
      'Điện thoại học sinh: lời khen, lời an ủi kiểu thầy kèm emoji (cả lúc gỡ lại sau câu sai, đứt chuỗi, lên hay tụt hạng, câu cuối), nền xanh khi đúng, đỏ khi sai, hiện "kém bạn phía trên bao nhiêu điểm", pháo giấy khi lên bục.',
      'Mạng yếu: điện thoại báo "Đang gửi…" và tự gửi lại khi chập chờn, điểm tốc độ tính theo lúc bấm nên mạng chậm vài giây không bị trừ điểm, tự vẽ lại màn hình khi có mạng hay mở lại màn hình; máy thầy mất mạng thì hiện thanh đỏ và tạm dừng.'
    ] },
    { v: '1.0', d: '2026-10-26', items: [
      'Ra mắt Minto Quiz: trò chơi trắc nghiệm trực tiếp trên lớp kiểu Kahoot, miễn phí.',
      'Tạo bộ câu hỏi bằng file Excel mẫu Kahoot, CSV, Word, PDF hoặc dán văn bản đề.',
      'Học sinh vào bằng điện thoại qua mã PIN hoặc QR, không cần đăng nhập.',
      'Tính điểm theo tốc độ như Kahoot, thưởng chuỗi đúng, tải kết quả CSV cuối game.'
    ] }
  ];
  var KEY = 'qz.news.seen';
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function open() {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:rgba(30,35,43,.45);display:flex;align-items:center;justify-content:center;z-index:100;padding:16px';
    d.innerHTML = '<div class="card" style="max-width:520px;width:100%;max-height:80vh;overflow:auto"><h2 style="margin-top:0">✨ Có gì mới</h2>' +
      NEWS.map(function (n) { return '<h3 style="margin:14px 0 4px">Bản ' + esc(n.v) + ' <small class="muted">· ' + esc(n.d) + '</small></h3><ul style="margin:0;padding-left:20px">' + n.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>'; }).join('') +
      '<div style="text-align:right;margin-top:14px"><button class="btn pri">Đã hiểu</button></div></div>';
    d.onclick = function (e) { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); };
    document.body.appendChild(d);
    try { localStorage.setItem(KEY, NEWS[0].v); } catch (e) {}
  }
  function auto() { var s = ''; try { s = localStorage.getItem(KEY) || ''; } catch (e) {} if (s !== NEWS[0].v) open(); }
  window.MNEWS = { open: open, auto: auto, list: NEWS };
})();
