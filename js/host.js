/* Minto Quiz — màn host (thầy chiếu lên lớp).
   Luồng chơi tham khảo Rahoot (https://github.com/Ralex91/Rahoot, MIT); phần realtime viết lại bằng Firebase RTDB. */
import { $, esc, qtHtml, base, isTeacher, serverClock, points, streakBonus, Sound, confetti, bgfx, countUp, simWeak, COLORS, SHAPES, LETTERS, THEMES, themeOf, applyTheme, savedTheme, loadTrack, quizClass, classLabel, byClass, groupRuns, qLabel, fetchAudio, PMAX } from './common.js?v=21';
import { loadUses, badges, confirmUse, lopOptions, fps } from './dadung.js?v=3';

const SHOW_MS = 3000, LS_KEY = 'qz.host';
let B = null, D = null, now = () => Date.now();
let PIN = '', meta = null, quiz = null, state = {}, players = {}, answers = {}, keys = {};
let golds = {};
// 📌 lớp đang chơi (chỉ lưu trên máy thầy + Firestore quizResults, không ghi lên Realtime Database)
let LOP = '', LOPG = false;
const LOPKEY = 'qz.host.lop';
function lopSave() { try { localStorage.setItem(LOPKEY, JSON.stringify({ pin: PIN, lop: LOP, g: LOPG })); } catch (e) {} }
function lopLoad() { try { const o = JSON.parse(localStorage.getItem(LOPKEY) || 'null'); if (o && o.pin === PIN) { LOP = o.lop || ''; LOPG = !!o.g; return true; } } catch (e) {} return false; }
let unsub = [], ansOff = null, timer = 0, autoT = 0, wake = null;
// hình của câu hỏi (Firestore quizImg/{id}), tải sẵn lúc tạo phòng
const IMGS = {}; let imgP = Promise.resolve();
function loadImgs() {
  const G = quiz.groups || {}, gs = [...new Set(quiz.qs.map((Q) => Q.g).filter((g) => g && G[g]))].map((g) => G[g]);
  gs.forEach((x) => { if (x.au && !AUD[x.au]) fetchAudio(x.au).then((u) => { if (u) { AUD[x.au] = u; audPaint(); } }).catch((e) => console.warn('audio', x.au, e)); });
  const ids = [...new Set(quiz.qs.map((Q) => Q.img).concat(gs.map((x) => x.img)).filter(Boolean))];
  if (!ids.length) return Promise.resolve();
  return window.MACC.fs().then((x) => Promise.all(ids.map((id) => x.F.getDoc(x.F.doc(x.db, 'quizImg', id)).then((d) => { if (d.exists()) IMGS[id] = d.data().d; }).catch((e) => console.warn('img', id, e)))));
}
function imgTag(Q, cls) { return Q.img && IMGS[Q.img] ? '<span class="qzw"><img class="' + cls + '" src="' + IMGS[Q.img] + '" alt="Hình câu hỏi" title="Bấm để phóng to"><button type="button" class="qzoom" title="Phóng to (phím Z)" aria-label="Phóng to hình">🔍</button></span>' : ''; }
// ---------- 📦 nhóm câu (Part 3/4/6/7) ----------
// SR: nhóm theo dữ liệu bộ câu (để hiện đoạn văn / hình / âm thanh chung). RUN: nhóm được CHƠI chung (cả nhóm một màn, nộp một lần)
// — chỉ khi luật RTDB đã có qpub/g (GRP); luật cũ thì các câu trong nhóm chơi từng câu một nhưng vẫn hiện nội dung chung.
let SR = [], RUN = [], GRP = false;
const AUD = {};
const grpOf = (q) => RUN[q] || null;
const gData = (q) => (SR[q] && quiz.groups && quiz.groups[SR[q].id]) || null;
const lbl = (q) => qLabel(SR, quiz.groups, q);
const span = (q) => { const R = grpOf(q); return R ? Array.from({ length: R.n }, (_, i) => R.f + i) : [q]; };
const pk = (q) => (grpOf(q) ? grpOf(q).f : q); // khoá tạm dừng: cả nhóm dùng chung khoảng dừng của câu đầu
// 1.23: câu nhóm (Part 3/4/6/7) không giới hạn thời gian; thầy bấm "Chấm bài ⏭" khi cả lớp xong
const untimed = (q) => !!grpOf(q);
const OPEN_MS = 6 * 3600 * 1000; // "không giới hạn" = mở 6 tiếng (luật RTDB vẫn cần endAt)
function limitOf(q) { return span(q).reduce((t, i) => t + (quiz.qs[i].time || 20), 0); }
function setRuns() { SR = groupRuns(quiz.qs); RUN = GRP && meta.mode !== 'gold' ? SR : quiz.qs.map(() => null); }
const hasGroups = () => SR.some(Boolean);
// luật RTDB đã có trường nhóm chưa: thử ghi một câu mẫu có g rồi xoá
async function probeGrp() {
  if (!hasGroups()) return false;
  const k = 'qz.grp.' + PIN; try { const v = localStorage.getItem(k); if (v) return v === '1'; } catch (e) {}
  let ok = true;
  try { await D.set(r('qpub/999'), { t: 'thử luật nhóm câu', o: ['x', 'y'], time: 5, pts: 0, g: '999', gn: 2, no: 1, p: 'x' }); await D.remove(r('qpub/999')).catch(() => {}); }
  catch (e) { ok = false; console.warn('Luật RTDB chưa có nhóm câu (xem FIREBASE.md)', e); }
  try { localStorage.setItem(k, ok ? '1' : '0'); } catch (e) {}
  return ok;
}
function qpubOf(i, plain) {
  const Q = quiz.qs[i], o = !plain && isEx(Q) ? { t: '🎧 Câu ' + (i + 1) + ': nghe rồi chọn đáp án đúng nhất', o: Q.o.map((x, k) => (x ? 'Đáp án ' + LETTERS[k] : '')), time: Q.time || 20, pts: Q.pts == null ? 1 : Q.pts } : { t: String(Q.t).slice(0, 1000), o: Q.o.map((x) => String(x || '').slice(0, 500)), time: Q.time || 20, pts: Q.pts == null ? 1 : Q.pts };
  const R = GRP && SR[i]; if (!R) return o;
  const G = gData(i) || {};
  o.g = String(R.f); o.no = Math.max(1, Math.min(999, lbl(i)));
  if (i === R.f) { o.gn = R.n; if (G.p) o.p = String(G.p).slice(0, PMAX); }
  return o;
}
// âm thanh nhóm (Part 3/4): một máy phát dùng chung cho cả màn, đổi màn không bị ngắt
const aud = new Audio(); aud.preload = 'auto';
const audSrc = (G) => (G ? (G.au ? AUD[G.au] || '' : G.aurl || '') : '');
const mmss = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
function audPaint() {
  const b = main && main.querySelector('.gaud'); if (!b) return;
  const G = gData(+b.dataset.q), src = audSrc(G);
  if (src && aud.dataset.src !== src) { aud.src = src; aud.dataset.src = src; }
  b.classList.toggle('wait', !src);
  const p = b.querySelector('[data-au=play]'); if (p) p.textContent = !src ? '⏳ Đang tải âm thanh' : aud.paused ? '▶ Phát' : '⏸ Dừng';
  const t = b.querySelector('.aut'); if (t) t.textContent = src ? mmss(aud.currentTime) + ' / ' + mmss(aud.duration) : '';
  const r = b.querySelector('.aur'); if (r && !audDrag) { r.value = aud.duration ? Math.round(aud.currentTime / aud.duration * 1000) : 0; r.disabled = !src; }
  const sp = b.querySelector('[data-au=spd]'); if (sp) sp.textContent = (aud.playbackRate === 1 ? '1×' : String(aud.playbackRate).replace('.', ',') + '×');
}
let audDrag = false;
// tua: kéo thanh thời gian, ⏪/⏩ 5 giây (phím ← →), đổi tốc độ 1× → 0,85× → 0,75×
function audSeek(t) { if (!aud.src || !isFinite(aud.duration)) return; aud.currentTime = Math.min(Math.max(0, t), Math.max(0, aud.duration - 0.05)); audPaint(); }
document.addEventListener('input', (e) => { const r = e.target.closest && e.target.closest('.gaud .aur'); if (!r) return; audDrag = true; if (aud.duration) { aud.currentTime = r.value / 1000 * aud.duration; const t = r.closest('.gaud').querySelector('.aut'); if (t) t.textContent = mmss(aud.currentTime) + ' / ' + mmss(aud.duration); } });
document.addEventListener('change', (e) => { if (e.target.closest && e.target.closest('.gaud .aur')) { audDrag = false; audPaint(); e.target.blur(); } });
['play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach((ev) => aud.addEventListener(ev, audPaint));
function gAudPlay(fromStart) { const b = main.querySelector('.gaud'); if (!b) return; audPaint(); if (!aud.src) return; if (fromStart) aud.currentTime = 0; Sound.mode(null); aud.play().catch((e) => console.warn('audio', e)); }
function gAudStop() { if (!aud.paused) aud.pause(); }
function gAudToggle() { if (aud.paused) gAudPlay(aud.ended); else gAudStop(); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-au]'); if (!b) return;
  const k = b.dataset.au;
  if (k === 'play') gAudToggle(); else if (k === 're') gAudPlay(true);
  else if (k === 'back') audSeek(aud.currentTime - 5); else if (k === 'fwd') audSeek(aud.currentTime + 5);
  else if (k === 'spd') { const R = [1, 0.85, 0.75]; aud.playbackRate = R[(R.indexOf(aud.playbackRate) + 1) % R.length]; audPaint(); }
  if (b.blur) b.blur();
});
// khung nội dung chung của nhóm: âm thanh + hình + đoạn văn (đoạn dài tự cuộn)
function stimHtml(q) {
  const G = gData(q); if (!G) return '';
  const au = !!(G.au || G.aurl), im = G.img && IMGS[G.img];
  return '<div class="gstim">' + (au ? '<div class="gaud" data-q="' + q + '"><button type="button" class="btn" data-au="play">▶ Phát</button><button type="button" class="btn" data-au="back" title="Lùi 5 giây (phím ←)" aria-label="Lùi 5 giây">⏪ 5s</button><button type="button" class="btn" data-au="fwd" title="Tới 5 giây (phím →)" aria-label="Tới 5 giây">5s ⏩</button><button type="button" class="btn" data-au="re" title="Phát lại từ đầu" aria-label="Phát lại từ đầu">↺</button><button type="button" class="btn" data-au="spd" title="Tốc độ phát" aria-label="Đổi tốc độ phát">1×</button><input type="range" class="aur" min="0" max="1000" step="1" value="0" aria-label="Kéo để nghe tại đoạn bất kỳ"><span class="aut"></span></div>' : '') +
    (im ? '<span class="qzw"><img class="qimg gimg" src="' + IMGS[G.img] + '" alt="Hình của nhóm câu" title="Bấm để phóng to"><button type="button" class="qzoom" title="Phóng to (phím Z)" aria-label="Phóng to hình">🔍</button></span>' : '') +
    (G.p ? '<div class="gp">' + qtHtml(G.p) + '</div>' : '') + (!im && !G.p && !au ? '<div class="gp muted">(Nhóm này chưa có đoạn văn, hình hay âm thanh)</div>' : '') + '</div>';
}
const optsHtml = (Q, rev) => '<div class="gop">' + Q.o.map((o, i) => o ? '<span class="k' + i + (rev ? (Q.c.includes(i) ? ' win' : ' dim') : '') + '"><i>' + SHAPES[i] + ' ' + LETTERS[i] + '</i>' + esc(o) + (rev && Q.c.includes(i) ? ' ✔' : '') + '</span>' : '').join('') + '</div>';
const gqHtml = (i, withOpts) => '<div class="gq"><div class="st"><b>' + lbl(i) + '.</b> ' + qtHtml(quiz.qs[i].t) + '</div>' + (withOpts ? optsHtml(quiz.qs[i]) : '') + '</div>';
// phóng to hình câu hỏi: bấm vào hình / nút 🔍 / phím Z; bấm bất kỳ đâu, Esc, Space hoặc Enter để đóng
function zoomOpen(src) {
  if (!src) return; zoomClose();
  const d = document.createElement('div'); d.id = 'qzbox'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Hình phóng to');
  d.innerHTML = '<img src="' + src + '" alt="Hình câu hỏi phóng to"><button type="button" class="qzx" aria-label="Đóng">✕</button>';
  d.onclick = zoomClose; document.body.appendChild(d);
  // hình nhỏ cũng phóng cho vừa màn chiếu (giữ đúng tỉ lệ)
  const im = d.querySelector('img'), fit = () => { const w = im.naturalWidth, h = im.naturalHeight; if (!w || !h) return; const k = Math.min(innerWidth * 0.96 / w, innerHeight * 0.92 / h); im.style.width = Math.round(w * k) + 'px'; im.style.height = Math.round(h * k) + 'px'; };
  if (im.complete) fit(); else im.onload = fit;
}
function zoomClose() { const d = document.getElementById('qzbox'); if (d) d.remove(); }
// ---------- audio câu nghe (Q.aud) + chế độ thi thật (quiz.exam: ẩn chữ câu hỏi/đáp án tới lúc chữa) ----------
let qAud = null;
const isEx = (Q) => !!(Q && Q.aud && quiz && quiz.exam);
function audStop() { if (qAud) { qAud.onended = null; qAud.onerror = null; try { qAud.pause(); } catch (e) {} qAud = null; } }
function audPlay(Q, q, onEnd, noPlay) {
  audStop();
  const a = new Audio(Q.aud); a.preload = 'auto'; qAud = a;
  const st = (t) => { const el = $('audst'); if (el) el.textContent = t; };
  a.onended = () => { if (qAud !== a) return; st('✓ Nghe xong'); qPaint(); if (onEnd) onEnd(); };
  a.onerror = () => { if (qAud !== a) return; st('⚠ Không tải được audio, bấm ▶ để thử lại'); };
  ['timeupdate', 'play', 'pause', 'loadedmetadata', 'ratechange', 'seeked'].forEach((ev) => a.addEventListener(ev, () => { if (qAud === a) qPaint(); }));
  if (noPlay) { st('🔊 Bấm ▶ để nghe'); return; }
  const p = a.play(); if (p && p.catch) p.catch(() => { if (qAud === a) st('Bấm ▶ để nghe'); });
  st('🔊 Đang phát…');
}
// thanh điều khiển audio câu nghe: ▶/⏸, ⏪/⏩ 5 giây, ↺, tốc độ, kéo thanh để nghe đúng đoạn
let qDrag = false, qCur = null;
function qBarHtml(extra) {
  return '<div class="audbar qaud"><span id="audst">🔊 Đang tải audio…</span>' +
    '<button type="button" class="btn big" data-qa="play" title="Phát / dừng (phím A)">▶</button>' +
    '<button type="button" class="btn" data-qa="back" title="Lùi 5 giây (phím ←)">⏪ 5s</button><button type="button" class="btn" data-qa="fwd" title="Tới 5 giây (phím →)">5s ⏩</button>' +
    '<button type="button" class="btn" data-qa="re" title="Nghe lại từ đầu">↺</button><button type="button" class="btn" data-qa="spd" title="Tốc độ phát">1×</button>' +
    '<input type="range" class="aur qar" min="0" max="1000" step="1" value="0" aria-label="Kéo để nghe tại đoạn bất kỳ"><span class="aut qat"></span>' + (extra || '') + '</div>';
}
function qPaint() {
  const b = main && main.querySelector('.qaud'); if (!b) return; const a = qAud;
  const pl = b.querySelector('[data-qa=play]'); if (pl) pl.textContent = a && !a.paused && !a.ended ? '⏸' : '▶';
  const t = b.querySelector('.qat'); if (t) t.textContent = a ? mmss(a.currentTime) + ' / ' + mmss(a.duration) : '';
  const r = b.querySelector('.qar'); if (r && !qDrag) r.value = a && a.duration ? Math.round(a.currentTime / a.duration * 1000) : 0;
  const sp = b.querySelector('[data-qa=spd]'); if (sp) sp.textContent = (!a || a.playbackRate === 1 ? '1×' : String(a.playbackRate).replace('.', ',') + '×');
}
function qEnsure() { if (!qAud && qCur) audPlay(qCur, -1, null, true); return qAud; }
function qToggle() { const a = qEnsure(); if (!a) return; if (a.paused || a.ended) { const p = a.play(); if (p && p.catch) p.catch(() => {}); const el = $('audst'); if (el) el.textContent = '🔊 Đang phát…'; } else { a.pause(); const el = $('audst'); if (el) el.textContent = '⏸ Đang dừng'; } qPaint(); }
function qSeek(t) { const a = qEnsure(); if (!a || !isFinite(a.duration)) return; a.currentTime = Math.min(Math.max(0, t), Math.max(0, a.duration - 0.05)); qPaint(); }
document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('.qaud [data-qa]'); if (!b) return;
  const k = b.dataset.qa, a = qEnsure(); if (!a) return;
  if (k === 'play') qToggle(); else if (k === 'back') qSeek(a.currentTime - 5); else if (k === 'fwd') qSeek(a.currentTime + 5);
  else if (k === 're') { a.currentTime = 0; if (a.paused) qToggle(); }
  else if (k === 'spd') { const RR = [1, 0.85, 0.75]; a.playbackRate = RR[(RR.indexOf(a.playbackRate) + 1) % RR.length]; }
  qPaint(); if (b.blur) b.blur();
});
document.addEventListener('input', (e) => { const r = e.target.closest && e.target.closest('.qaud .qar'); if (!r) return; const a = qEnsure(); if (!a || !a.duration) return; qDrag = true; a.currentTime = r.value / 1000 * a.duration; const t = r.parentNode.querySelector('.qat'); if (t) t.textContent = mmss(a.currentTime) + ' / ' + mmss(a.duration); });
document.addEventListener('change', (e) => { if (e.target.closest && e.target.closest('.qaud .qar')) { qDrag = false; qPaint(); e.target.blur(); } });
// transcript: ẩn sẵn, bấm nút 📜 (phím S) mới hiện
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#bTr'); if (!b) return; const x = main.querySelector('.trbox'); if (x) { x.hidden = !x.hidden; b.classList.toggle('pri', !x.hidden); } if (b.blur) b.blur(); });
function trHtml(Q) {
  if (!Array.isArray(Q.tr) || !Q.tr.length) return '';
  return '<div class="trbox" hidden><div class="trh">📜 Transcript</div>' + Q.tr.map((l) => '<div class="trl' + (l.ok ? ' ok' : '') + '"><b class="trk">' + esc(l.k || '') + '</b><div><div class="tren">' + esc(l.en || '') + (l.ok ? ' <span class="trok">✔</span>' : '') + '</div>' + (l.vi ? '<div class="trvi">' + esc(l.vi) + '</div>' : '') + '</div></div>').join('') + '</div>';
}
function curImgSrc() { const i = main && main.querySelector('.qimg'); const G = quiz && state && gData(state.q); return i ? i.src : (quiz && state && quiz.qs[state.q] && IMGS[quiz.qs[state.q].img]) || (G && IMGS[G.img]) || ''; }
document.addEventListener('click', (e) => {
  const t = e.target.closest && e.target.closest('.qzoom, .qimg, #bZoom');
  if (!t) return;
  if (t.id === 'bZoom') return zoomOpen(t.dataset.src);
  const w = t.closest('.qzw'), im = w ? w.querySelector('img') : t;
  if (im && im.src) zoomOpen(im.src);
});
// (8) tạm dừng: lúc dừng, state.phase = 'show' nhưng vẫn giữ startAt/endAt (luật cũ chấp nhận, điện thoại không gửi được đáp án).
// Khoảng dừng lưu trên máy thầy để trừ ra khi tính thời gian trả lời.
let PZ = {};
function pzLoad() { try { PZ = JSON.parse(localStorage.getItem('qz.pz.' + PIN) || '{}'); } catch (e) { PZ = {}; } try { FRZ = JSON.parse(localStorage.getItem('qz.frz.' + PIN) || 'null'); } catch (e) { FRZ = null; } }
function pzSave() { try { localStorage.setItem('qz.pz.' + PIN, JSON.stringify(PZ)); } catch (e) {} }
function pausedMs(q, at) { return (PZ[q] || []).reduce((t, [a, b]) => t + (a < at ? Math.min(b, at) - a : 0), 0); }
const isPaused = () => state.phase === 'show' && state.endAt != null;

const main = $('main');
function r(p) { return D.ref(B.db, 'quiz/' + PIN + (p ? '/' + p : '')); }
// Thanh "Tham gia tại …" trên cùng khi đang chơi (giống Kahoot), bấm biểu tượng QR để phóng to
const QR_IC = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm13-2h3v3h-3zm-5 0h3v3h-3zm3 3h3v3h-3zm-3 3h3v2h-3zm5 0h3v2h-3z"/></svg>';
function qrSvg(cell) { try { const g = window.qrcode(0, 'M'); g.addData(playUrl(true)); g.make(); return g.createSvgTag({ cellSize: cell || 6, margin: 2, scalable: true }); } catch (e) { return ''; } }
function paintStrip() {
  const el = $('jstrip'); if (!el) return;
  const on = !!PIN && !!state.phase && state.phase !== 'lobby' && state.phase !== 'end';
  el.hidden = !on;
  if (!on || el.dataset.pin === PIN) return;
  el.dataset.pin = PIN;
  el.innerHTML = '<button type="button" class="qrbtn" title="Hiện mã QR">' + QR_IC + '</button><span>Tham gia tại <b>' + esc(shortUrl()) + '</b> · PIN <b class="jpin">' + PIN + '</b></span>';
  el.querySelector('.qrbtn').onclick = bigQr;
}
function bigQr() {
  const ov = document.createElement('div'); ov.className = 'overlay qrov';
  ov.innerHTML = '<div class="qrcard"><div class="qr">' + qrSvg(8) + '</div><div class="lbl">Tham gia tại <b>' + esc(shortUrl()) + '</b></div><div class="pin">' + PIN + '</div><div class="muted">Bấm vào đâu cũng được để đóng</div></div>';
  ov.onclick = () => ov.remove();
  document.body.appendChild(ov);
}
// ---------- theme ----------
let THEME = applyTheme(savedTheme()); Sound.setTheme(THEME);
function paintThemes() { document.querySelectorAll('.thm').forEach((b) => b.classList.toggle('on', b.dataset.t === THEME)); }
function setTheme(id) {
  THEME = applyTheme(id); Sound.setTheme(THEME); paintThemes(); loadTrack(THEME);
  try { localStorage.setItem('qz.theme', THEME); } catch (e) {}
  if (PIN && meta) { meta.theme = THEME; D.update(r('meta'), { theme: THEME }).catch((e) => console.warn('theme', e)); }
}
function nextTheme() { const i = THEMES.findIndex((t) => t.id === THEME); setTheme(THEMES[(i + 1) % THEMES.length].id); toast('Theme: ' + themeOf(THEME).n); }
// thanh trên cùng: thẻ PIN + thẻ số người chơi (nảy lên khi số người đổi)
function stat(pin, n) {
  const el = $('stat'); if (!pin) { el.innerHTML = ''; delete el.dataset.pin; return; }
  if (el.dataset.pin !== pin) {
    el.dataset.pin = pin;
    el.innerHTML = '<span class="chip cpin"><small>PIN</small><b>' + esc(pin) + '</b></span><span class="chip cppl"><i aria-hidden="true"></i><b class="pplv"></b><small>người chơi</small></span>';
  }
  const v = el.querySelector('.pplv'), t = String(n);
  if (v.textContent !== t) {
    const first = v.textContent === ''; v.textContent = t;
    if (!first) { const c = el.querySelector('.cppl'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  }
}
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3500); }
function fail(e) { console.error(e); toast('Lỗi: ' + ((e && (e.code || e.message)) || 'không rõ')); }
function playUrl(withPin) { return new URL('play.html' + (withPin ? '?pin=' + PIN : ''), location.href).href; }
function shortUrl() { return new URL('.', location.href).href.replace(/^https?:\/\//, '').replace(/\/$/, ''); }

// ---------- đăng nhập thầy ----------
async function boot() {
  try { B = await base(); } catch (e) { main.innerHTML = '<div class="loading err">Không tải được dịch vụ đăng nhập. Kiểm tra mạng rồi tải lại trang.</div>'; return; }
  D = B.D;
  const u = B.auth.currentUser;
  if (!u || !isTeacher(u.email)) {
    main.innerHTML = '<div class="loading"><div class="card" style="text-align:center;max-width:420px"><h2>Trang dành cho giáo viên</h2><p class="muted">' +
      (u ? 'Tài khoản ' + esc(u.email) + ' không có quyền mở trang này.' : 'Đăng nhập Google bằng tài khoản giáo viên để tạo phòng.') +
      '</p><button class="btn pri" id="gIn">Đăng nhập Google</button></div></div>';
    $('gIn').onclick = () => window.MACC.quick();
    window.MACCPAINT = () => { const x = window.MACC.user(); if (x && isTeacher(x.email)) location.reload(); };
    return;
  }
  now = serverClock(D, B.db);
  loadTrack(THEME);
  watchNet(); simWeak(D, B.db, 'host');
  $('ctrl').hidden = false;
  cleanup();
  const params = new URLSearchParams(location.search);
  const old = (() => { try { return localStorage.getItem(LS_KEY) || ''; } catch (e) { return ''; } })();
  if (old && !params.get('quiz')) {
    const ok = await resume(old).catch((e) => { console.error(e); return false; });
    if (ok) return;
  }
  pick(params.get('quiz'), params.get('mode'));
}

// Mất mạng: hiện thanh đỏ trên cùng; Firebase tự gửi lại khi có mạng, trò chơi tạm dừng tới lúc đó.
function watchNet() {
  let seen = false, bar = null;
  D.onValue(D.ref(B.db, '.info/connected'), (s) => {
    const on = s.val() === true;
    if (on) { seen = true; if (bar) { bar.remove(); bar = null; toast('Đã có mạng lại ✓'); } return; }
    if (!seen || bar) return;
    bar = document.createElement('div'); bar.className = 'netbar'; bar.textContent = '⚠ Máy thầy mất mạng — trò chơi tạm dừng, sẽ tự tiếp tục khi có mạng lại';
    document.body.appendChild(bar);
  });
}

// Xoá phòng quá 24 giờ (không có máy chủ nên trang host tự dọn mỗi lần mở)
async function cleanup() {
  try {
    const s = await D.get(D.ref(B.db, 'quiz')); const all = s.val() || {}, up = {};
    Object.keys(all).forEach((pin) => { const m = all[pin] && all[pin].meta; if (!m || !m.at || Date.now() - m.at > 24 * 3600e3) up[pin] = null; });
    if (Object.keys(up).length) await D.update(D.ref(B.db, 'quiz'), up);
  } catch (e) { console.warn('cleanup', e); }
}

// ---------- chọn bộ câu hỏi ----------
const goldPicked = () => { const x = document.querySelector('[name=qmode]:checked'); return !!(x && x.value === 'gold'); };
async function pick(want, wantMode) {
  main.innerHTML = '<div class="wrap" style="width:100%"><h1>Chọn bộ câu hỏi</h1><div class="modes lopsel" style="margin:0 0 14px"><b>Lớp:</b><label><select id="optLop"><option value="@">Theo lớp của bộ câu hỏi</option>' + lopOptions('@') + '</select></label><span>để nhớ lớp nào đã làm bộ nào</span></div><div id="qs" class="qlist"><div class="muted">Đang tải…</div></div>' +
    '<div class="modes"><b>Chế độ:</b><label><input type="radio" name="qmode" value="" checked> Cổ điển · cả lớp cùng câu</label><label><input type="radio" name="qmode" value="gold"> ⛏️ Đào vàng cả lớp · mỗi bạn tự làm trên điện thoại</label>' +
    '<label id="gMin" hidden>Thời gian <select id="optMin">' + [3, 5, 7, 10, 15].map((m) => '<option' + (m === 5 ? ' selected' : '') + '>' + m + '</option>').join('') + '</select> phút</label></div>' +
    '<label id="lStreak" style="display:flex;gap:8px;align-items:center;margin-top:18px"><input type="checkbox" id="optStreak" checked> Thưởng chuỗi trả lời đúng liên tiếp (+100 mỗi câu, tối đa +500)</label>' +
    '<div class="themes" id="themes"><b>Theme:</b>' + THEMES.map((t) => '<button type="button" class="thm" data-t="' + t.id + '"><i style="background:' + t.sw + '"></i>' + esc(t.n) + '</button>').join('') + '</div>' +
    '<p class="muted" style="margin-top:18px">Chưa có bộ câu hỏi? <a href="admin.html">Tạo hoặc nhập từ file</a>.</p></div>';
  paintThemes();
  const paintMode = () => { const g = goldPicked(); $('gMin').hidden = !g; $('lStreak').hidden = g; };
  document.querySelectorAll('[name=qmode]').forEach((x) => { x.checked = x.value === (wantMode || ''); x.onchange = paintMode; });
  paintMode();
  $('themes').querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => setTheme(b.dataset.t); });
  try {
    const x = await window.MACC.fs();
    const qs = await x.F.getDocs(x.F.collection(x.db, 'quizzes'));
    const L = []; qs.forEach((d) => L.push({ id: d.id, ...d.data() }));
    L.sort((a, b) => (b.upd || 0) - (a.upd || 0));
    const G = byClass(L); let lf = '*'; try { lf = localStorage.getItem('qz.lop') || '*'; } catch (e) {}
    let U = null; const uP = loadUses(x.F, x.db, L).then((u) => { U = u; draw(); }).catch((e) => console.warn('dadung', e));
    if (lf !== '*' && lf && $('optLop').querySelector('option[value="' + lf + '"]')) $('optLop').value = lf;
    const lopOf = (q) => { const v = $('optLop').value; return v === '@' ? { lop: quizClass(q), g: false } : { lop: v, g: false }; };
    const go = async (q) => { if (!q) return; await Promise.race([uP, new Promise((ok) => setTimeout(ok, 4000))]); const o = lopOf(q); if (!(await confirmUse(U, q, o.lop, goldPicked() ? 'Đào vàng' : 'tạo phòng'))) return; LOP = o.lop; LOPG = o.g; create(q); };
    const draw = () => {
      if (lf !== '*' && !G.some((g) => g[0] === lf)) lf = '*';
      $('qs').innerHTML = L.length ? '<div class="loptabs"><button type="button" class="thm' + (lf === '*' ? ' on' : '') + '" data-lf="*">Tất cả · ' + L.length + '</button>' + G.map((g) => '<button type="button" class="thm' + (lf === g[0] ? ' on' : '') + '" data-lf="' + esc(g[0]) + '">' + esc(g[0] || 'Dùng chung') + ' · ' + g[1].length + '</button>').join('') + '</div>' +
        G.filter((g) => lf === '*' || g[0] === lf).map((g) => '<h3 class="lophd">' + esc(classLabel(g[0])) + '</h3>' + g[1].map((q) => '<div class="card qrow"><div class="t"><b>' + esc(q.title || '(chưa đặt tên)') + '</b><span class="muted">' + (q.qs || []).length + ' câu</span><span class="usedw">' + badges(U, q) + '</span></div><button class="btn pri" data-id="' + esc(q.id) + '">Tạo phòng</button></div>').join('')).join('') : '<div class="muted">Chưa có bộ câu hỏi nào.</div>';
      $('qs').querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => go(L.find((q) => q.id === b.dataset.id)); });
      $('qs').querySelectorAll('[data-lf]').forEach((b) => { b.onclick = () => { lf = b.dataset.lf; try { localStorage.setItem('qz.lop', lf); } catch (e) {} draw(); }; });
    };
    draw();
    if (want) { const q = L.find((x) => x.id === want); if (q) go(q); }
  } catch (e) { $('qs').innerHTML = '<div class="err">Không đọc được bộ câu hỏi (' + esc(e.code || e.message) + ').</div>'; }
}

async function create(q) {
  if (!q || !q.qs || !q.qs.length) return toast('Bộ câu hỏi trống.');
  Sound.unlock();
  quiz = q;
  let pin = '';
  for (let i = 0; i < 20 && !pin; i++) {
    const p = String(100000 + Math.floor(Math.random() * 900000));
    if (!(await D.get(D.ref(B.db, 'quiz/' + p + '/meta'))).exists()) pin = p;
  }
  PIN = pin;
  const gold = goldPicked();
  meta = { title: String(q.title || 'Minto Quiz').slice(0, 120), n: Math.min(500, q.qs.length), qz: q.id, streak: gold ? false : $('optStreak').checked, theme: THEME, at: D.serverTimestamp() };
  if (gold) { meta.mode = 'gold'; goldMinSet(+$('optMin').value || 5); }
  imgP = gold ? Promise.resolve() : loadImgs(); pzLoad(); goneLoad();
  try { await D.set(r(), { meta, state: { phase: 'lobby', q: -1, qs: '-1' } }); }
  catch (e) {
    // chế độ Đào vàng cần luật mới (meta/mode, nhánh gold): chưa dán luật thì báo cho thầy, không tạo phòng
    if (gold) { console.error(e); PIN = ''; return toast('Chưa mở được chế độ Đào vàng: thầy cần dán luật Firebase mới (xem FIREBASE.md, mục Đào vàng).'); }
    // luật Realtime Database cũ chưa có trường theme: tạo phòng không kèm theme (điện thoại dùng màu tím mặc định)
    delete meta.theme;
    try { await D.set(r(), { meta, state: { phase: 'lobby', q: -1, qs: '-1' } }); console.warn('Luật RTDB chưa có meta/theme, xem FIREBASE.md'); }
    catch (e2) { return fail(e2); }
  }
  meta.at = Date.now();
  setRuns(); GRP = await probeGrp(); setRuns();
  try { localStorage.setItem(LS_KEY, PIN); } catch (e) {}
  lopSave();
  history.replaceState(null, '', location.pathname);
  attach();
}

async function resume(pin) {
  PIN = pin;
  const s = await D.get(r()); const room = s.val();
  if (!room || !room.meta) { try { localStorage.removeItem(LS_KEY); } catch (e) {} return false; }
  meta = room.meta;
  if (meta.theme) { THEME = applyTheme(meta.theme); Sound.setTheme(THEME); loadTrack(THEME); }
  const x = await window.MACC.fs();
  const d = await x.F.getDoc(x.F.doc(x.db, 'quizzes', meta.qz));
  if (!d.exists()) return false;
  quiz = { id: d.id, ...d.data() };
  // bộ câu hỏi có thể đã bị sửa sau khi tạo phòng: giữ nguyên số câu như lúc tạo
  quiz.qs = quiz.qs.slice(0, meta.n);
  if (quiz.qs.length < meta.n) return false;
  if (!lopLoad()) { LOP = quizClass(quiz); LOPG = true; }
  keys = room.key || {}; answers = room.answers || {};
  setRuns(); GRP = await probeGrp(); setRuns();
  imgP = loadImgs(); pzLoad(); goneLoad();
  await imgP;
  attach();
  return true;
}

function attach() {
  unsub.forEach((f) => f()); unsub = [];
  $('title').textContent = meta.title;
  unsub.push(D.onValue(r('players'), (s) => { const old = players; players = s.val() || {}; if (Object.keys(players).some((k) => !old[k]) && state.phase === 'lobby') Sound.join(); onPlayers(); }));
  unsub.push(D.onValue(r('state'), (s) => {
    const first = !state.phase;
    state = s.val() || { phase: 'lobby' };
    paintStrip();
    if (first) restore();
  }));
  if (meta.mode === 'gold') unsub.push(D.onValue(r('gold'), (s) => { golds = s.val() || {}; if (state.phase === 'gold') goldPaint(); }));
  unsub.push(D.onValue(r('meta'), (s) => { if (!s.exists()) { toast('Phòng đã bị xoá.'); try { localStorage.removeItem(LS_KEY); } catch (e) {} setTimeout(() => location.reload(), 1200); } }));
  keepAwake();
}

// mở lại trang host giữa chừng: dựng lại đúng màn hình
function restore() {
  const p = state.phase, q = state.q;
  if (p === 'lobby') return lobby();
  if (meta.mode === 'gold') return p === 'gold' ? goldView() : goldEnd();
  if (p === 'show') return isPaused() ? pauseView(q) : goShow(q);
  if (p === 'answer') return now() < state.endAt ? answerView(q) : goReveal(q);
  if (p === 'reveal') return goReveal(q);
  if (p === 'board') return boardView(q);
  if (p === 'end') return endView();
}

function onPlayers() {
  const n = Object.keys(players).length;
  stat(PIN, n);
  if (state.phase === 'lobby') lobbyNames();
  if (state.phase === 'answer') updAnswered();
}

// ---------- phòng chờ ----------
function lobby() {
  Sound.mode('lobby');
  const qr = qrSvg(8);
  main.innerHTML = '<div class="lobby2"><div class="joinbar"><div class="jl"><div class="lbl">Vào <b>' + esc(shortUrl()) + '</b><br>hoặc quét mã QR 👉</div>' +
    '<div class="lbl" style="margin-top:14px">Mã PIN</div><div class="pin">' + PIN + '</div></div>' + (qr ? '<div class="qr">' + qr + '</div>' : '') + '</div>' +
    '<div class="lobbyrow"><span class="count" id="cnt">0 người chơi</span><span class="brand">Minto Quiz</span>' +
    '<button class="btn big pri" id="bStart" disabled>Bắt đầu ▶</button></div><div class="names" id="names"></div>' +
    '<p class="hint" id="hint">Đang chờ học sinh vào phòng<span class="waitdots"></span> Bấm × để mời một bạn ra (ví dụ tên không phù hợp).</p></div>';
  $('bStart').onclick = () => start();
  if (hasGroups() && !GRP) $('hint').insertAdjacentHTML('beforebegin', '<p class="hint ghint">⚠ Luật Firebase chưa có <b>nhóm câu</b>: các nhóm sẽ chơi từng câu một (vẫn hiện đoạn văn, hình, âm thanh). Dán luật mới theo FIREBASE.md (mục Nhóm câu) để cả nhóm làm chung một màn, nộp một lần.</p>');
  if (meta.mode === 'gold') $('hint').insertAdjacentHTML('beforebegin', '<p class="hint ghint">⛏️ <b>Đào vàng cả lớp</b> · ' + goldMin() + ' phút · mỗi bạn tự trả lời trên điện thoại, đúng liên tiếp được nhân vàng (×1.5 từ chuỗi 3, ×2 từ chuỗi 5, ×3 từ chuỗi 10)</p>');
  lobbyNames();
}
function lobbyNames() {
  const el = $('names'); if (!el) return;
  const L = Object.entries(players).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  $('cnt').textContent = L.length + ' người chơi';
  $('bStart').disabled = !L.length;
  el.classList.toggle('many', L.length > 14); el.classList.toggle('lots', L.length > 28);
  el.innerHTML = L.map(([id, p]) => '<span class="nm">' + esc(p.name) + '<button title="Mời ra" data-k="' + esc(id) + '">×</button></span>').join('');
  el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => kick(b.dataset.k); });
}
function kick(uid) {
  const p = players[uid]; if (!p) return false;
  if (!confirm('Mời "' + p.name + '" ra khỏi phòng?')) return false;
  if (state.phase && state.phase !== 'lobby') { GONE[uid] = p.name; goneSave(); } // đang chơi: giữ điểm để lưu lịch sử
  D.update(r(), { ['players/' + uid]: null, ['kick/' + uid]: true, ['scores/' + uid]: null, ...(meta.mode === 'gold' ? { ['gold/' + uid]: null } : {}) }).catch(fail);
  return true;
}
let GONE = {};
function goneSave() { try { localStorage.setItem('qz.gone.' + PIN, JSON.stringify(GONE)); } catch (e) {} }
function goneLoad() { try { GONE = JSON.parse(localStorage.getItem('qz.gone.' + PIN) || '{}') || {}; } catch (e) { GONE = {}; } }

let starting = false;
// Đếm ngược 3–2–1 trước câu đầu (giống Kahoot), phím Space không bấm được hai lần
function start() {
  if (!Object.keys(players).length || starting) return;
  starting = true; Sound.mode(null); Sound.go();
  const ov = document.createElement('div'); ov.className = 'overlay'; document.body.appendChild(ov);
  let n = 3;
  const step = () => {
    if (n === 0) { ov.remove(); (meta.mode === 'gold' ? goldStart() : goShow(JUMP)).finally(() => { starting = false; }); return; }
    ov.innerHTML = '<div class="t">' + esc(meta.title) + '</div><div class="big" key="' + n + '">' + n + '</div><div class="t" style="font-size:26px">Chuẩn bị nhé!</div>';
    Sound.count(n); n--; setTimeout(step, 1000);
  };
  step();
}

// ---------- câu hỏi ----------
async function goShow(q) {
  clearTimeout(autoT); clearInterval(timer); stopAns(); audStop();
  const Q = quiz.qs[q];
  await Promise.race([imgP, new Promise((ok) => setTimeout(ok, 4000))]);
  // nhóm câu: đưa cả nhóm lên cùng lúc (điện thoại hiện hết các câu trên một màn)
  const up = { state: { phase: 'show', q, qs: String(q) } };
  span(q).forEach((i) => { up['qpub/' + i] = qpubOf(i); });
  try { await D.update(r(), up); } catch (e) { return fail(e); }
  if (state.q !== q || state.phase !== 'show') state = { phase: 'show', q, qs: String(q) };
  clearBoardT();
  Sound.mode(null); Sound.whoosh();
  if (gData(q) && aud.dataset.src !== audSrc(gData(q))) gAudStop();
  if (gData(q)) {
    const R = grpOf(q);
    main.innerHTML = qHead(q) + '<div class="qbanner">' + (R ? '📦 Câu ' + lbl(R.f) + '–' + lbl(R.l) + ' · làm cả nhóm rồi nộp một lần' : 'Câu ' + lbl(q)) + '</div>' +
      '<div class="gwrap">' + stimHtml(q) + '<div class="gqs">' + span(q).map((i) => gqHtml(i)).join('') + '</div></div><div class="prog"><i id="pg"></i></div>';
    audPaint();
    requestAnimationFrame(() => requestAnimationFrame(() => { const pg = $('pg'); if (pg) pg.style.width = '100%'; }));
    autoT = setTimeout(() => goAnswer(q), SHOW_MS);
    return;
  }
  main.innerHTML = qHead(q) + '<div class="qbanner">' + (q + 1 === quiz.qs.length && quiz.qs.length > 1 ? hsay(HL.lastQ, PIN) : 'Câu ' + (q + 1) + ' / ' + quiz.qs.length) + '</div>' + (imgTag(Q, 'qimg big') ? '<div class="qtext sm' + qlen(Q.t) + '">' + qtHtml(Q.t) + '</div><div class="qimgbox">' + imgTag(Q, 'qimg big') + '</div>' : '<div class="qtext' + qlen(Q.t) + '" style="flex:1;display:flex;align-items:center;justify-content:center">' + qtHtml(Q.t) + '</div>') +
    (Q.pts === 2 ? '<div class="tag2">⭐ Câu điểm gấp đôi</div>' : Q.pts === 0 ? '<div class="tag2" style="background:#fff;color:var(--dim)">Câu này không tính điểm</div>' : '') +
    '<div class="prog"><i id="pg"></i></div>';
  if (Q.aud) {
    const pr = main.querySelector('.prog'); if (pr) pr.remove();
    if (isEx(Q)) { const qt = main.querySelector('.qtext'); if (qt) qt.innerHTML = '🎧 Câu ' + (q + 1) + '<div style="font-size:.55em;opacity:.75;margin-top:8px">Nghe và chọn câu trả lời đúng nhất</div>'; }
    qCur = Q;
    main.insertAdjacentHTML('beforeend', qBarHtml('<button class="btn big pri" id="bGo">⏭ Cho trả lời</button>'));
    $('bGo').onclick = () => { audStop(); goAnswer(q); };
    audPlay(Q, q, () => { const el = $('audst'); if (el) el.textContent = '✓ Nghe xong · bấm ⏭ Cho trả lời'; });
    return;
  }
  requestAnimationFrame(() => requestAnimationFrame(() => { const pg = $('pg'); if (pg) pg.style.width = '100%'; }));
  autoT = setTimeout(() => goAnswer(q), SHOW_MS);
}
// câu dài thì chữ nhỏ lại để 4 ô đáp án vẫn nằm trọn màn hình
const qlen = (t) => { const n = String(t || '').length; return n > 170 ? ' xlong' : n > 100 ? ' long' : ''; };
function qHead(q, one) {
  const R = !one && grpOf(q), n = quiz.qs.length;
  const t = R ? 'Câu ' + lbl(R.f) + '–' + lbl(R.l) + ' <small class="muted">· ' + (R.f + 1) + '–' + (R.l + 1) + '/' + n + '</small>' : lbl(q) !== q + 1 ? 'Câu ' + lbl(q) + ' <small class="muted">· ' + (q + 1) + '/' + n + '</small>' : 'Câu ' + (q + 1) + '/' + n;
  return '<div class="qmeta"><span>' + t + '</span><span class="muted">PIN ' + PIN + '</span></div>';
}

async function goAnswer(q) {
  clearTimeout(autoT); if (qAud && !qAud.ended) audStop();
  const startAt = Math.round(now()) + 300, endAt = startAt + (untimed(q) ? OPEN_MS : limitOf(q) * 1000);
  FRZ = null; frzSave();
  try { await D.set(r('state'), { phase: 'answer', q, qs: String(q), startAt, endAt }); } catch (e) { return fail(e); }
  state = { phase: 'answer', q, qs: String(q), startAt, endAt };
  answerView(q);
  if (gData(q) && main.querySelector('.gaud')) gAudPlay(true); // Part 3/4: tự phát đoạn nghe khi mở giờ
}

function answerView(q, still) {
  const Q = quiz.qs[q], G = gData(q), T = limitOf(q);
  if (!still) Sound.mode(G && (G.au || G.aurl) ? null : 'q'); // nhóm có đoạn nghe: tắt nhạc nền
  const C = 2 * Math.PI * 58;
  const ex = isEx(Q);
  const ring = '<div class="ring" id="ring"><svg viewBox="0 0 140 140"><circle class="bgc" cx="70" cy="70" r="58"/><circle class="fg" id="arc" cx="70" cy="70" r="58" stroke-dasharray="' + C + '" stroke-dashoffset="0"/></svg><div class="timer' + (untimed(q) ? ' inf' : '') + '" id="tm">' + (untimed(q) ? '∞' : T) + '</div></div>';
  if (G) {
    main.innerHTML = qHead(q) + '<div class="gwrap">' + stimHtml(q) + '<div class="gqs">' + span(q).map((i) => gqHtml(i, true)).join('') + '</div></div>' +
      '<div class="gbot">' + qsBtn() + '<span style="flex:1"></span>' + ring + '<div class="answered"><b id="na">0</b>' + (grpOf(q) ? 'đã nộp' : 'đã trả lời') + '</div>' + ctrlBtns(q) + '</div>';
    audPaint();
  } else main.innerHTML = qHead(q) + '<div class="qtext' + (imgTag(Q, 'x') ? ' sm' : '') + (ex ? '' : qlen(Q.t)) + '">' + (ex ? '🎧 Câu ' + (q + 1) + ': chọn A, B hay C?' : qtHtml(Q.t)) + '</div>' +
    '<div class="mid">' + ring + '<div id="pics">' + imgTag(Q, 'qimg') + '</div><div class="answered"><b id="na">0</b>đã trả lời<br><div class="ctl">' + ctrlBtns(q) + '</div></div></div>' +
    '<div class="hgrid">' + Q.o.map((o, i) => o ? '<div class="hopt k' + i + '"><span class="shape">' + SHAPES[i] + '</span>' + esc(o) + '</div>' : '<div></div>').join('') + '</div>';
  $('bSkip').onclick = () => goReveal(q);
  if ($('bFrz')) $('bFrz').onclick = () => toggleFrz();
  $('bPause').onclick = () => pause();
  if ($('bPpl')) $('bPpl').onclick = pplOpen;
  if ($('bLC')) $('bLC').onclick = lastCall;
  stopAns();
  let heard = -1, lastBeep = 0;
  // nhóm câu: nghe câu trả lời của mọi câu trong nhóm, đếm số bạn đã nộp
  ansOff = span(q).map((i) => D.onValue(r('answers/' + i), (s) => {
    answers[i] = s.val() || {};
    const n = answeredBy(q).size;
    // lần đầu là dữ liệu có sẵn (vd. tải lại trang): không kêu; lớp đông bấm dồn: cách nhau ít nhất 120ms
    if (heard >= 0 && n > heard && state.phase === 'answer' && Date.now() - lastBeep > 120) { Sound.answer(n); lastBeep = Date.now(); }
    heard = n;
    updAnswered();
  }));
  let last = -1;
  clearInterval(timer);
  if (still) return;
  if (untimed(q)) { if (state.endAt - now() < 3600e3) lcTick(q); return; } // không giới hạn: không đếm ngược (trừ khi thầy đã bấm ⏱ 15s)
  timer = setInterval(() => {
    if (FRZ && FRZ.q === q) { const tm = $('tm'); if (tm) { tm.textContent = Math.ceil(FRZ.left / 1000); $('ring').classList.add('frz'); } Sound.hurry(false); return; }
    const ms = Math.max(0, state.endAt - now()), left = Math.min(T, Math.ceil(ms / 1000)), tm = $('tm');
    if ($('ring')) $('ring').classList.remove('frz');
    if (tm) { tm.textContent = left; $('ring').classList.toggle('low', left <= 5); $('arc').style.strokeDashoffset = (C * (1 - Math.min(1, ms / (T * 1000)))).toFixed(1); }
    if (left !== last && left <= 5 && left > 0) { Sound.tick(); Sound.hurry(true); }
    last = left;
    if (now() > state.endAt + 500) goReveal(q);
  }, 200);
}
let pauseOv = null;
async function pause() {
  if (state.phase !== 'answer') return;
  const q = state.q, at = Math.round(now());
  if (FRZ && FRZ.q === q) { state.endAt = at + FRZ.left; (PZ[pk(q)] = PZ[pk(q)] || []).push([FRZ.at, at]); pzSave(); FRZ = null; frzSave(); }
  clearInterval(timer); Sound.mode(null); gAudStop();
  PZ.cur = { q, at }; pzSave();
  const st = { phase: 'show', q, qs: String(q), startAt: state.startAt, endAt: state.endAt };
  try { await D.set(r('state'), st); } catch (e) { delete PZ.cur; pzSave(); answerView(q); return fail(e); }
  state = st;
  pauseView(q);
}
function pauseView(q) {
  clearInterval(timer); clearTimeout(autoT);
  if (!$('tm')) answerView(q, true);
  const left = Math.max(0, Math.ceil((state.endAt - (PZ.cur ? PZ.cur.at : now())) / 1000));
  const tm = $('tm'); if (tm) tm.textContent = left;
  if (pauseOv) pauseOv.remove();
  pauseOv = document.createElement('div'); pauseOv.className = 'overlay pauseov';
  pauseOv.innerHTML = '<div class="pic">⏸</div><div class="t">Tạm dừng · còn ' + left + ' giây</div><div class="pbtns"><button class="btn pri" id="bResume">▶ Tiếp tục</button><button class="btn" id="bSkip2">Bỏ qua ⏭</button></div><div class="ph">Phím Space hoặc P để tiếp tục</div>';
  document.body.appendChild(pauseOv);
  $('bResume').onclick = unpause; $('bSkip2').onclick = () => goReveal(q);
}
// ⏸ Dừng giờ: chỉ dừng đồng hồ, học viên vẫn làm bài, âm thanh vẫn chạy (mở endAt thật xa, nhớ số giây còn lại)
let FRZ = null;
function frzSave() { try { localStorage.setItem('qz.frz.' + PIN, JSON.stringify(FRZ)); } catch (e) {} }
function ctrlBtns(q) {
  const f = FRZ && FRZ.q === q;
  return (untimed(q) ? (state.endAt - now() < 3600e3 ? '<span class="nolim">⏱ Đang đếm ngược ' + LC_S + ' giây</span> ' : '<span class="nolim">⏱ Không giới hạn thời gian</span> <button class="btn" id="bLC" title="Cho cả lớp ' + LC_S + ' giây cuối rồi tự nộp (phím L)">⏱ Còn ' + LC_S + 's</button> ') : '<button class="btn' + (f ? ' pri' : '') + '" id="bFrz" title="Dừng / chạy lại đồng hồ, học viên vẫn làm bài (phím P)">' + (f ? '▶ Chạy giờ' : '⏸ Dừng giờ') + '</button> ') +
    '<button class="btn" id="bPpl" title="Người chơi: xem ai treo máy, mời ra (phím N)">👥</button> <button class="btn" id="bPause" title="Dừng tất cả: khoá điện thoại, dừng âm thanh">⏹ Dừng tất cả</button> <button class="btn" id="bSkip">' + (untimed(q) ? 'Chấm bài ⏭' : 'Bỏ qua ⏭') + '</button>';
}
async function toggleFrz() {
  if (state.phase !== 'answer' || untimed(state.q)) return;
  const q = state.q, t = Math.round(now());
  let st;
  if (FRZ && FRZ.q === q) { st = { phase: 'answer', q, qs: String(q), startAt: state.startAt, endAt: t + FRZ.left }; }
  else { const left = Math.max(1000, state.endAt - t); st = { phase: 'answer', q, qs: String(q), startAt: state.startAt, endAt: t + OPEN_MS }; FRZ = { q, left, at: t }; }
  try { await D.set(r('state'), st); } catch (e) { return fail(e); }
  if (st.endAt !== t + OPEN_MS) { (PZ[pk(q)] = PZ[pk(q)] || []).push([FRZ.at, t]); pzSave(); FRZ = null; }
  frzSave(); state = st;
  const b = $('bFrz'); if (b) { const f = FRZ && FRZ.q === q; b.textContent = f ? '▶ Chạy giờ' : '⏸ Dừng giờ'; b.classList.toggle('pri', !!f); }
  toast(FRZ ? '⏸ Đã dừng đồng hồ · học viên vẫn làm bài' : '▶ Đồng hồ chạy tiếp');
}
// ⏱ 15s: câu nhóm không giới hạn → đếm ngược 15 giây cho cả lớp, hết giờ điện thoại tự nộp câu đã chọn rồi chấm
const LC_S = 15;
async function lastCall() {
  if (state.phase !== 'answer' || !untimed(state.q) || state.endAt - now() < 3600e3) return;
  const q = state.q, st = { phase: 'answer', q, qs: String(q), startAt: state.startAt, endAt: Math.round(now()) + LC_S * 1000 };
  try { await D.set(r('state'), st); } catch (e) { return fail(e); }
  state = st; toast('⏱ Còn ' + LC_S + ' giây · hết giờ điện thoại tự nộp');
  const b = $('bLC'); if (b) { b.disabled = true; b.classList.add('pri'); }
  lcTick(q);
}
function lcTick(q) {
  const C = 2 * Math.PI * 58; let last = -1;
  clearInterval(timer);
  timer = setInterval(() => {
    if (state.phase !== 'answer' || state.q !== q) { clearInterval(timer); return; }
    const ms = Math.max(0, state.endAt - now()), left = Math.ceil(ms / 1000), tm = $('tm'), ring = $('ring');
    if (tm) { tm.textContent = left; tm.classList.remove('inf'); }
    if (ring) ring.classList.toggle('low', left <= 5);
    const arc = $('arc'); if (arc) arc.style.strokeDashoffset = (C * (1 - Math.min(1, ms / (LC_S * 1000)))).toFixed(1);
    if (left !== last && left <= 5 && left > 0) { Sound.tick(); Sound.hurry(true); }
    last = left;
    if (now() > state.endAt + 1200) goReveal(q); // chờ thêm chút cho điện thoại tự nộp kịp
  }, 200);
}
function closePause() { if (pauseOv) { pauseOv.remove(); pauseOv = null; } }
async function unpause() {
  if (!isPaused()) return;
  const q = state.q, t = Math.round(now()), from = PZ.cur && PZ.cur.q === q ? PZ.cur.at : t;
  const dur = Math.max(0, t - from);
  const st = { phase: 'answer', q, qs: String(q), startAt: state.startAt, endAt: state.endAt + dur };
  try { await D.set(r('state'), st); } catch (e) { return fail(e); }
  (PZ[pk(q)] = PZ[pk(q)] || []).push([from, t]); delete PZ.cur; pzSave();
  state = st; closePause();
  answerView(q);
}
function answeredBy(q) { const S = new Set(); span(q).forEach((i) => Object.keys(answers[i] || {}).forEach((k) => { if (players[k]) S.add(k); })); return S; }
// 💤 treo máy: bạn bỏ trống IDLE_N lượt (câu / nhóm câu) đã chữa gần nhất thì không bắt cả lớp chờ nữa
const IDLE_N = 2;
function missedRuns(uid, q) {
  const starts = []; for (let i = 0; i < q; i += span(i).length) starts.push(i);
  const done = starts.filter((i) => keys[i]); const joined = (players[uid] && players[uid].at) || 0;
  let miss = 0;
  for (let j = done.length - 1; j >= 0; j--) {
    const i = done[j]; if (keys[i].s && joined > keys[i].s) break; // vào phòng sau lượt này: không tính
    if (span(i).some((x) => answers[x] && answers[x][uid])) break;
    miss++;
  }
  return miss;
}
function idleSet(q) { const S = new Set(); Object.keys(players).forEach((u) => { if (missedRuns(u, q) >= IDLE_N) S.add(u); }); return S; }
function updAnswered() {
  const q = state.q, A = answeredBy(q), idle = idleSet(q), ids = Object.keys(players);
  const need = ids.filter((u) => !idle.has(u) || A.has(u)), n = A.size, total = need.length, zz = ids.length - total;
  const el = $('na'); if (el) el.textContent = n + '/' + total + (zz ? ' (' + zz + ' 💤)' : '');
  if (state.phase === 'answer' && total && need.every((u) => A.has(u))) goReveal(q);
}
// 👥 danh sách người chơi trong lúc chơi: xem ai treo máy, mời ra
function pplOpen() {
  const old = document.getElementById('pplbox'); if (old) { old.remove(); return; }
  const q = state.q || 0, A = state.phase === 'answer' ? answeredBy(q) : new Set();
  const L = Object.entries(players).map(([u, p]) => ({ u, name: p.name, m: missedRuns(u, q), a: A.has(u) })).sort((x, y) => y.m - x.m || String(x.name).localeCompare(String(y.name)));
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'pplbox';
  ov.innerHTML = '<div class="card" style="max-width:560px;width:92vw;max-height:80vh;overflow:auto;text-align:left;color:#222;background:#fff;padding:18px 20px;border-radius:14px">' +
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="font-size:20px">👥 Người chơi (' + L.length + ')</b><span style="flex:1"></span><button class="btn sm" id="pplX">Đóng</button></div>' +
    '<p style="margin:0 0 10px;color:#666;font-size:14px">💤 = bỏ trống ' + IDLE_N + ' lượt gần nhất trở lên: không bắt cả lớp chờ bạn này. Bấm × để mời ra (điểm vẫn lưu trong Lịch sử kết quả).</p>' +
    L.map((x) => '<div style="display:flex;align-items:center;gap:10px;padding:7px 4px;border-top:1px solid #eee;' + (x.m >= IDLE_N ? 'color:#c62828;font-weight:600' : '') + '"><span style="flex:1">' + (x.m >= IDLE_N ? '💤 ' : x.a ? '✅ ' : '') + esc(x.name) + '</span><span style="font-size:13px;color:#888">' + (x.m ? 'bỏ ' + x.m + ' lượt' : '') + '</span><button class="btn sm" data-pk="' + esc(x.u) + '" title="Mời ra">×</button></div>').join('') + '</div>';
  document.body.appendChild(ov);
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  $('pplX').onclick = () => ov.remove();
  ov.querySelectorAll('[data-pk]').forEach((b) => { b.onclick = () => { if (kick(b.dataset.pk)) { ov.remove(); setTimeout(pplOpen, 400); } }; });
}
// 🔢 Chọn tới câu nào: ở phòng chờ (bắt đầu từ câu đó), bảng điểm hoặc lúc chữa. Câu đã chơi thì không mở lại (học sinh không nộp lại được).
let JUMP = 0;
const canJump = () => PIN && quiz && !busy && !starting && revealing === -1 && ['lobby', 'board', 'reveal'].includes(state.phase) && meta.mode !== 'gold';
function jumpOpen() {
  const old = document.getElementById('jumpbox'); if (old) { old.remove(); return; }
  if (!canJump()) { toast('Chọn câu được khi đang ở phòng chờ, bảng điểm hoặc lúc chữa câu'); return; }
  const n = quiz.qs.length, cur = state.phase === 'lobby' ? -1 : state.q, items = [];
  for (let i = 0; i < n; i++) {
    const R = grpOf(i); if (R && i !== R.f) continue;
    const last = R ? R.l : i, here = cur >= i && cur <= last;
    items.push({ i, t: R ? lbl(R.f) + '–' + lbl(R.l) : String(lbl(i)), done: here || !!keys[i] || !!keys[last], here });
  }
  const ov = document.createElement('div'); ov.className = 'overlay'; ov.id = 'jumpbox';
  ov.innerHTML = '<div class="card jumpc" role="dialog" aria-label="Chọn tới câu"><div class="jh"><b>🔢 Chọn tới câu</b><span style="flex:1"></span><button class="btn sm" id="jumpX">Đóng</button></div>' +
    '<p class="jp">' + (state.phase === 'lobby' ? 'Bắt đầu trò chơi từ câu bạn chọn.' : 'Bỏ qua các câu ở giữa, chuyển thẳng tới câu bạn chọn. Câu bỏ qua không tính điểm, sau này vẫn chọn lại được.') + ' Câu đã chơi bị làm mờ.</p>' +
    '<div class="jg">' + items.map((x) => '<button class="btn jq' + (x.done ? ' done' : '') + (x.here ? ' here' : '') + '" data-j="' + x.i + '"' + (x.done ? ' disabled title="Đã chơi"' : '') + '>' + x.t + '</button>').join('') + '</div></div>';
  document.body.appendChild(ov);
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  $('jumpX').onclick = () => ov.remove();
  ov.querySelectorAll('[data-j]').forEach((b) => { b.onclick = () => { ov.remove(); jumpTo(+b.dataset.j); }; });
}
function jumpTo(t) {
  if (!canJump() || keys[t]) return;
  const R = grpOf(t); if (R) t = R.f;
  zoomClose();
  if (state.phase === 'lobby') { if (!Object.keys(players).length) { toast('Chưa có ai vào phòng'); return; } JUMP = t; start(); return; }
  busy = true; Promise.resolve(goShow(t)).catch(fail).finally(() => { busy = false; });
}
function stopAns() { if (ansOff) { [].concat(ansOff).forEach((f) => f()); ansOff = null; } }

let revealing = -1;
async function goReveal(q) {
  if (revealing === q) return;
  revealing = q;
  clearInterval(timer); stopAns(); Sound.mode(null); closePause(); audStop();
  const wasOpen = state.phase === 'answer' || isPaused();
  if (FRZ && FRZ.q === q) { (PZ[pk(q)] = PZ[pk(q)] || []).push([FRZ.at, Math.round(now())]); pzSave(); FRZ = null; frzSave(); }
  if (isPaused()) { const t = Math.round(now()), from = PZ.cur ? PZ.cur.at : t; (PZ[pk(q)] = PZ[pk(q)] || []).push([from, t]); delete PZ.cur; pzSave(); }
  const Q = quiz.qs[q];
  if (wasOpen) gAudStop();
  let ov = null;
  if (wasOpen) {
    Sound.timeup();
    ov = document.createElement('div'); ov.className = 'overlay';
    const A0 = answeredBy(q), I0 = idleSet(q), all = Object.keys(players).every((u) => A0.has(u) || I0.has(u));
    ov.innerHTML = '<div class="timesup">' + (all ? "Everyone's locked in! ✅" : 'Hết giờ! ⏰') + '</div>';
    document.body.appendChild(ov);
  }
  const t0 = Date.now();
  try {
    if (wasOpen) await D.update(r('state'), { phase: 'reveal' });
    state.phase = 'reveal';
    // nhóm câu: đọc câu trả lời cả nhóm; chữa từng câu một (state.q = câu đang chữa)
    const S = await Promise.all(span(q).map((i) => D.get(r('answers/' + i))));
    span(q).forEach((i, k) => { answers[i] = S[k].val() || {}; });
    if (!keys[q]) keys[q] = { c: Q.c.slice(), s: state.startAt, e: state.endAt };
    const res = compute();
    const up = { ['key/' + q]: keys[q] };
    if (state.q !== q) { up['state/q'] = q; state.q = q; }
    Object.keys(players).forEach((uid) => {
      const x = res.by[uid], it = x.q[q] || {};
      up['scores/' + uid] = { s: x.s, k: x.k, r: x.r, n: res.n, q, p: it.pts || 0, b: it.b || 0, ok: !!it.ok, c: Q.c.slice() };
    });
    await D.update(r(), up);
  } catch (e) { fail(e); }
  if (ov) { await new Promise((ok) => setTimeout(ok, Math.max(0, 1300 - (Date.now() - t0)))); ov.remove(); }
  Sound.reveal();
  revealView(q);
  revealing = -1;
}

// quay lại / nhảy tới câu đã chữa trong cùng nhóm
function goRevealBack(i) {
  const R = grpOf(state.q);
  if (state.phase !== 'reveal' || !R || i < R.f || i > R.l || i === state.q || !keys[i] || busy || revealing !== -1) return;
  keyEdit = false; goReveal(i);
}
// ❓ Xem câu hỏi: hiện câu hỏi + 4 đáp án thật to (bấm để đóng), giống xem hình
function qvOpen() {
  const q = state.q, Q = quiz && quiz.qs[q]; if (!Q) return;
  zoomClose();
  const d = document.createElement('div'); d.id = 'qzbox'; d.className = 'qv'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Câu hỏi phóng to');
  d.innerHTML = '<div class="qvcard"><div class="qvt"><b>' + lbl(q) + '.</b> ' + qtHtml(Q.t) + '</div><div class="qvo">' + Q.o.map((o, i) => o ? '<div class="hopt k' + i + (Q.c.includes(i) ? ' win' : ' dim') + '"><span class="shape">' + SHAPES[i] + '</span>' + esc(o) + (Q.c.includes(i) ? '<span class="ok">✔</span>' : '') + '</div>' : '').join('') + '</div></div><button type="button" class="qzx" aria-label="Đóng">✕</button>';
  d.onclick = zoomClose; document.body.appendChild(d);
}

// Lời thầy trên màn chiếu (sửa được qua form lời nhắn)
const HL = {
  allOk: ['Cả lớp đúng hết luôn, tự hào ghê 🥹', '100% đúng, quá đỉnh 💯', 'Everyone got it! 🥹', 'Perfect score, class! 💯'],
  allNo: ['Cả lớp sai hết vậy đó hả 😭', 'Ủa cả lớp?? Câu này thầy giảng lại nha 😭', 'Houston, we have a problem 😭', 'Everyone missed it?? 😭'],
  lastQ: ['Câu cuối cùng rồi nè 🔥', 'Câu cuối, lật kèo là ở đây 😤', 'Final question! 🔥'],
};
const hsay = (arr, seed) => arr[String(seed).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % arr.length];
function revealView(q) {
  if (gData(q)) return gRevealView(q);
  const Q = quiz.qs[q], a = answers[q] || {}, cnt = [0, 0, 0, 0];
  Object.keys(a).forEach((k) => { if (players[k] && a[k] && cnt[a[k].a] != null) cnt[a[k].a]++; });
  const mx = Math.max(1, ...cnt), tot = cnt.reduce((x, y) => x + y, 0), right = Q.c.reduce((x, i) => x + (cnt[i] || 0), 0);
  const vibe = tot >= 2 && Q.c.length < 4 ? (right === tot ? hsay(HL.allOk, PIN + q) : right === 0 ? hsay(HL.allNo, PIN + q) : '') : '';
  main.innerHTML = qHead(q) + '<div class="qtext' + qlen(Q.t) + '">' + qtHtml(Q.t) + '</div>' + (vibe ? '<div class="vibe">' + esc(vibe) + '</div>' : '') +
    '<div class="chart" id="chart">' + Q.o.map((o, i) => o ? '<div class="col' + (Q.c.includes(i) ? '' : ' dim') + '"><span class="n">' + cnt[i] + (Q.c.includes(i) ? ' ✔' : '') + '</span><div class="b k' + i + '" style="--h:' + Math.max(8, Math.round(cnt[i] / mx * 120)) + 'px"></div><div class="s k' + i + '">' + SHAPES[i] + '</div></div>' : '').join('') + '</div>' +
    '<div class="hgrid">' + Q.o.map((o, i) => o ? '<div class="hopt k' + i + (Q.c.includes(i) ? ' win' : ' dim') + '" data-i="' + i + '"><span class="shape">' + SHAPES[i] + '</span>' + esc(o) + (Q.c.includes(i) ? '<span class="ok">✔</span>' : '') + '</div>' : '<div></div>').join('') + '</div>' + trHtml(Q) +
    (Q.aud ? qBarHtml() : '') +
    '<div style="text-align:right"><button class="btn big" id="bKey" title="Thêm / bỏ đáp án đúng rồi chấm lại (phím E)">✎ Sửa đáp án</button> ' + (trHtml(Q) ? '<button class="btn big" id="bTr" title="Hiện / ẩn transcript (phím S)">📜 Transcript</button> ' : '') + (Q.img && IMGS[Q.img] ? '<button class="btn big" id="bZoom" title="Xem lại hình của câu này (phím Z)">🖼 Xem lại ảnh</button> ' : '') + '<button class="btn big" id="bQv" title="Xem lại câu hỏi to (phím Q)">❓ Xem câu hỏi</button> ' + '<button class="btn big pri" id="bNext">' + (q + 1 < quiz.qs.length ? 'Bảng xếp hạng ▶' : 'Xem kết quả 🏆') + '</button></div>';
  $('bNext').onclick = () => { audStop(); next(); };
  $('bQv').onclick = qvOpen;
  if (Q.aud) { qCur = Q; if (!qAud) audPlay(Q, q, null, true); else qPaint(); const el = $('audst'); if (el && qAud.paused) el.textContent = '🔊 Bấm ▶ để nghe lại'; }
  if ($('bZoom')) $('bZoom').dataset.src = IMGS[Q.img];
  requestAnimationFrame(() => requestAnimationFrame(() => { const c = $('chart'); if (c) c.classList.add('go'); }));
}

// nhóm câu: chữa từng câu, nội dung chung (đoạn văn / hình / âm thanh) vẫn để bên trái
function gRevealView(q) {
  const Q = quiz.qs[q], a = answers[q] || {}, cnt = [0, 0, 0, 0], R = grpOf(q), G = gData(q);
  Object.keys(a).forEach((k) => { if (players[k] && a[k] && cnt[a[k].a] != null) cnt[a[k].a]++; });
  const mx = Math.max(1, ...cnt), tot = cnt.reduce((x, y) => x + y, 0), right = Q.c.reduce((x, i) => x + (cnt[i] || 0), 0);
  const vibe = tot >= 2 && Q.c.length < 4 ? (right === tot ? hsay(HL.allOk, PIN + q) : right === 0 ? hsay(HL.allNo, PIN + q) : '') : '';
  const more = R && q < R.l;
  main.innerHTML = qHead(q, true) + '<div class="gwrap rev">' + stimHtml(q) + '<div class="grev">' +
    (R ? '<div class="gdots">' + span(q).map((i) => '<button type="button" data-gq="' + i + '" class="' + (i === q ? 'on' : keys[i] ? 'done' : '') + '"' + (i === q || !keys[i] ? ' disabled' : '') + ' title="' + (keys[i] && i !== q ? 'Quay lại chữa câu ' + lbl(i) : '') + '">' + lbl(i) + '</button>').join('') + '</div>' : '') +
    '<div class="gq cur"><div class="st"><b>' + lbl(q) + '.</b> ' + qtHtml(Q.t) + '</div></div>' + (vibe ? '<div class="vibe">' + esc(vibe) + '</div>' : '') +
    '<div class="chart" id="chart">' + Q.o.map((o, i) => o ? '<div class="col' + (Q.c.includes(i) ? '' : ' dim') + '"><span class="n">' + cnt[i] + (Q.c.includes(i) ? ' ✔' : '') + '</span><div class="b k' + i + '" style="--h:' + Math.max(8, Math.round(cnt[i] / mx * 120)) + 'px"></div><div class="s k' + i + '">' + SHAPES[i] + '</div></div>' : '').join('') + '</div>' +
    '<div class="hgrid gh">' + Q.o.map((o, i) => o ? '<div class="hopt k' + i + (Q.c.includes(i) ? ' win' : ' dim') + '" data-i="' + i + '"><span class="shape">' + SHAPES[i] + '</span>' + esc(o) + (Q.c.includes(i) ? '<span class="ok">✔</span>' : '') + '</div>' : '<div></div>').join('') + '</div>' + trHtml(Q) + '</div></div>' +
    '<div style="text-align:right"><button class="btn big" id="bKey" title="Thêm / bỏ đáp án đúng rồi chấm lại (phím E)">✎ Sửa đáp án</button> ' + (trHtml(Q) ? '<button class="btn big" id="bTr" title="Hiện / ẩn transcript (phím S)">📜 Transcript</button> ' : '') + (G.img && IMGS[G.img] ? '<button class="btn big" id="bZoom" title="Xem lại hình của nhóm (phím Z)">🖼 Xem lại ảnh</button> ' : '') +
    (R && q > R.f ? '<button class="btn big" id="bPrev" title="Quay lại chữa câu trước">◀ Câu ' + lbl(q - 1) + '</button> ' : '') + '<button class="btn big" id="bQv" title="Xem lại câu hỏi to (phím Q)">❓ Xem câu hỏi</button> ' + '<button class="btn big pri" id="bNext">' + (more ? 'Câu ' + lbl(q + 1) + ' ▶' : q + 1 < quiz.qs.length ? 'Bảng xếp hạng ▶' : 'Xem kết quả 🏆') + '</button></div>';
  $('bNext').onclick = next;
  if ($('bPrev')) $('bPrev').onclick = () => goRevealBack(q - 1);
  main.querySelectorAll('[data-gq]').forEach((b) => { b.onclick = () => goRevealBack(+b.dataset.gq); });
  $('bQv').onclick = qvOpen;
  if ($('bZoom')) $('bZoom').dataset.src = IMGS[G.img];
  audPaint();
  requestAnimationFrame(() => requestAnimationFrame(() => { const c = $('chart'); if (c) c.classList.add('go'); }));
}

// ✎ Sửa đáp án lúc chữa: bấm nút (phím E) rồi bấm vào ô đáp án để thêm / bỏ đáp án đúng; chấm lại cả lớp, lưu luôn vào bộ câu hỏi
let keyEdit = false;
function keyEditPaint() {
  const g = main.querySelector('.hgrid'), b = $('bKey'); if (!g || !b) return;
  g.classList.toggle('kedit', keyEdit); b.classList.toggle('pri', keyEdit);
  b.textContent = keyEdit ? '✓ Xong sửa đáp án' : '✎ Sửa đáp án';
  let h = main.querySelector('.khint');
  if (keyEdit && !h) { h = document.createElement('div'); h.className = 'khint'; h.textContent = 'Bấm vào đáp án để thêm hoặc bỏ đáp án đúng. Điểm cả lớp được chấm lại ngay.'; g.parentNode.insertBefore(h, g); }
  if (!keyEdit && h) h.remove();
}
async function setKey(q, c) {
  const Q = quiz.qs[q]; if (!Q || !c.length) return;
  c = c.slice().sort((x, y) => x - y);
  Q.c = c.slice(); keys[q] = { ...(keys[q] || { s: state.startAt, e: state.endAt }), c: c.slice() };
  const res = compute(), up = { ['key/' + q]: keys[q] };
  Object.keys(players).forEach((uid) => {
    const x = res.by[uid], it = x.q[q] || {};
    up['scores/' + uid] = { s: x.s, k: x.k, r: x.r, n: res.n, q, p: it.pts || 0, b: it.b || 0, ok: !!it.ok, c: c.slice() };
  });
  try { await D.update(r(), up); } catch (e) { return fail(e); }
  revealView(q); keyEditPaint();
  try {
    const x = await window.MACC.fs(), ref = x.F.doc(x.db, 'quizzes', quiz.id), d = await x.F.getDoc(ref);
    const qs = d.exists() && d.data().qs;
    if (qs && qs[q] && qs[q].t === Q.t) { qs[q].c = c.slice(); await x.F.setDoc(ref, { qs, upd: Date.now() }, { merge: true }); toast('✓ Đã chấm lại và lưu đáp án câu ' + lbl(q) + ' vào bộ câu hỏi'); }
    else toast('✓ Đã chấm lại câu ' + lbl(q) + ' (bộ câu hỏi đã đổi nên chưa lưu vào bộ)');
  } catch (e) { toast('✓ Đã chấm lại câu ' + lbl(q) + ' · chưa lưu được vào bộ câu hỏi'); }
}
document.addEventListener('click', (e) => {
  const kb = e.target.closest && e.target.closest('#bKey');
  if (kb) { keyEdit = !keyEdit; keyEditPaint(); kb.blur(); return; }
  const t = keyEdit && e.target.closest && e.target.closest('.hgrid.kedit .hopt[data-i]');
  if (!t || state.phase !== 'reveal') return;
  const q = state.q, Q = quiz.qs[q], i = +t.dataset.i;
  const c = Q.c.includes(i) ? Q.c.filter((x) => x !== i) : Q.c.concat(i);
  if (!c.length) return toast('Câu nào cũng phải có ít nhất 1 đáp án đúng');
  setKey(q, c);
});
async function goBoard(q) {
  keyEdit = false;
  gAudStop();
  try { await D.update(r('state'), { phase: 'board' }); } catch (e) { return fail(e); }
  state.phase = 'board';
  boardView(q);
}
let boardT = [];
function clearBoardT() { boardT.forEach(clearTimeout); boardT = []; }
function boardView(q) {
  clearBoardT();
  Sound.mode(null); // bảng xếp hạng: không nhạc nền
  const res = compute(), H = 74, TOP = 5;
  // điểm vừa được ở câu này (nhóm câu: cộng cả nhóm)
  const gain = (x) => span(q).reduce((t, i) => t + ((x.q[i] && x.q[i].pts) || 0), 0);
  // thứ hạng trước câu này (theo điểm trước câu) để biết ai lên, ai xuống
  const prev = res.list.map((x) => ({ x, ps: x.s - gain(x) })).sort((a, b) => b.ps - a.ps || a.x.name.localeCompare(b.x.name));
  const prevRank = {}; prev.forEach((p, i) => { prevRank[p.x.uid] = i; });
  const top = res.list.slice(0, TOP);
  const anim = q > 0;
  // bạn rớt khỏi top 5: vẫn vẽ để thấy bị đẩy xuống
  const dropped = anim ? prev.filter((p, i) => i < TOP && res.list.indexOf(p.x) >= TOP).map((p) => p.x) : [];
  const rows = top.concat(dropped);
  let below = 0;
  const startTop = (x) => { const pi = prevRank[x.uid]; return !anim || pi < TOP ? (anim ? pi : res.list.indexOf(x)) * H : (TOP + below++) * H + 30; };
  // lội ngược dòng: trước ngoài top 5, giờ vào top 5
  const climb = (x) => anim && prevRank[x.uid] >= TOP && res.list.indexOf(x) < TOP;
  // bạn tiến nhiều nhất ngoài top 5 (vượt từ 3 bậc): nhắc tên ở dưới bảng
  const riser = anim ? res.list.slice(TOP).map((x) => ({ x, up: prevRank[x.uid] - res.list.indexOf(x) })).filter((o) => o.up >= 3).sort((a, b) => b.up - a.up)[0] : null;
  const lead = res.list[0];
  main.innerHTML = '<h1 style="text-align:center;margin:0">Bảng xếp hạng</h1>' +
    '<div class="lead" id="lead"></div>' +
    '<div class="board2" id="bd" style="height:' + (Math.max(1, top.length) * H) + 'px">' +
    (rows.length ? rows.map((x) => {
      const it = { pts: gain(x) }, ni = res.list.indexOf(x), up = anim ? prevRank[x.uid] - ni : 0, out = ni >= TOP, c = climb(x);
      return '<div class="r' + (x.r === 1 && !out ? ' first' : '') + (c ? ' cl' : '') + (out ? ' out' : '') + '" data-u="' + esc(x.uid) + '" data-to="' + (out ? TOP * H + 10 : ni * H) + '" style="top:' + startTop(x) + 'px">' +
        '<span class="rk" data-r="' + x.r + '">' + (anim ? prevRank[x.uid] + 1 : x.r) + '</span><span class="nm">' + esc(x.name) + '</span>' +
        (c ? '<span class="badge">🚀 Lội ngược dòng ▲' + up + '</span>' : '') +
        (it.pts ? '<span class="up">+' + it.pts + '</span>' : '') + (x.k >= 2 ? '<span class="up">🔥' + x.k + '</span>' : '') +
        '<span class="mv' + (up >= 3 ? ' big' : '') + (up < 0 ? ' dn' : '') + '">' + (up > 0 && !c ? '▲' + up : up < 0 && !out ? '▼' + (-up) : '') + '</span>' +
        '<span class="sc" data-from="' + (x.s - (it.pts || 0)) + '" data-to="' + x.s + '">' + (x.s - (it.pts || 0)) + '</span></div>';
    }).join('') : '<p class="muted" style="text-align:center">Chưa có ai.</p>') +
    '</div><div class="riser" id="riser"></div><div style="text-align:right;margin-top:auto"><button class="btn big pri" id="bNext">Câu tiếp ▶</button></div>';
  $('bNext').onclick = next;
  const bd = $('bd');
  // 1) điểm đếm tăng  2) đổi chỗ: bạn lội ngược dòng bay từ dưới lên, sáng rực; bạn rớt hạng trượt xuống mờ dần  3) nhắc bạn tiến xa nhất ngoài top 5
  bd.querySelectorAll('.sc').forEach((el) => countUp(el, +el.dataset.from, +el.dataset.to, 1100));
  const cls = bd.querySelectorAll('.r.cl');
  if (!anim && lead && res.list.length > 1) { $('lead').textContent = '👑 ' + lead.name + ' đang top 1 nè'; $('lead').classList.add('on'); }
  boardT.push(setTimeout(() => {
    bd.querySelectorAll('.r').forEach((el) => { el.style.top = el.dataset.to + 'px'; const rk = el.querySelector('.rk'); rk.textContent = rk.dataset.r; });
    bd.classList.add('done');
    if (cls.length) { Sound.climb(); cls.forEach((el) => el.classList.add('go')); }
  }, 1200));
  boardT.push(setTimeout(() => {
    cls.forEach((el) => el.classList.add('glow'));
    const ld = $('lead'); if (ld && lead && res.list.length > 1) { ld.textContent = '👑 ' + lead.name + ' đang top 1' + (lead.k >= 2 ? ', chuỗi 🔥' + lead.k + ' nóng quá trời' : ' nè'); ld.classList.add('on'); }
    if (riser) { const el = $('riser'); if (el) { el.innerHTML = '📈 <b>' + esc(riser.x.name) + '</b> vượt ' + riser.up + ' bậc, lên hạng ' + riser.x.r + '. Cố lên nữa nha!'; el.classList.add('on'); } }
  }, 2200));
}

async function goEnd() {
  clearInterval(timer); stopAns(); clearBoardT(); gAudStop();
  try { await D.update(r('state'), { phase: 'end' }); } catch (e) { return fail(e); }
  state.phase = 'end';
  endView(true);
}

// ---------- lưu bản tổng kết vào Firestore (chỉ thầy đọc được) để xem lại trong Lịch sử kết quả ----------
let savedPin = '';
function resultId() {
  const d = new Date(meta.at || Date.now()), pad = (n) => ('0' + n).slice(-2);
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + PIN;
}
function saveMark(t, retry) {
  const el = $('saveSt'); if (!el) return;
  el.innerHTML = t + (retry ? ' <button class="btn sm" id="bSaveAgain">Thử lại</button>' : '');
  if (retry) $('bSaveAgain').onclick = saveResult;
}
async function saveResult() {
  if (savedPin === PIN) return saveMark('✅ Đã lưu vào <a href="ket-qua.html">Lịch sử kết quả</a>');
  const res = compute(true); if (!res.n) return saveMark('');
  saveMark('Đang lưu vào lịch sử…');
  try {
    const x = await window.MACC.fs(), F = x.F;
    const nq = quiz.qs.length;
    await F.setDoc(F.doc(x.db, 'quizResults', resultId()), {
      title: meta.title, qz: meta.qz || '', pin: PIN, at: meta.at || Date.now(), saved: Date.now(), nq, streak: !!meta.streak, lop: LOP, ...(LOPG ? { lopg: true } : {}), fp: fps(quiz.qs),
      players: res.list.map((p) => ({ name: String(p.name || '').slice(0, 40), s: p.s, r: p.r, ok: p.ok })),
    });
    savedPin = PIN;
    saveMark('✅ Đã lưu vào <a href="ket-qua.html">Lịch sử kết quả</a>');
  } catch (e) {
    console.error(e);
    saveMark('⚠️ Chưa lưu được vào lịch sử (' + esc(e.code || e.message || 'lỗi') + ').', true);
  }
}
function endView(anim) {
  Sound.mode(null);
  const res = compute(), t = res.list;
  const slot = (x, k) => x ? '<div class="p p' + k + '"><div class="nm">' + esc(x.name) + '</div><div class="blk">' + k + '<small>' + x.s + ' điểm</small></div></div>' : '<div class="p p' + k + '"></div>';
  main.innerHTML = '<h1 style="text-align:center;margin:0">🏆 ' + esc(meta.title) + '</h1>' +
    '<div class="podium">' + slot(t[1], 2) + slot(t[0], 1) + slot(t[2], 3) + '</div>' +
    (t.length > 3 ? '<div class="rest">' + t.slice(3, 10).map((x) => '<span>' + x.r + '. ' + esc(x.name) + ' · ' + x.s + '</span>').join('') + '</div>' : '') +
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn pri" id="bCsv">⬇ Tải kết quả CSV</button><button class="btn" id="bNew">Chơi bộ khác</button><button class="btn danger" id="bClose">Đóng phòng (xoá dữ liệu)</button></div>' +
    '<p class="muted" style="text-align:center" id="saveSt"></p>' +
    '<p class="muted" style="text-align:center">Phòng chơi tự xoá sau 24 giờ. Bảng điểm đã lưu trong Lịch sử kết quả, file CSV có thêm chi tiết từng câu.</p>';
  $('bCsv').onclick = csv;
  $('bNew').onclick = () => { try { localStorage.removeItem(LS_KEY); } catch (e) {} location.href = 'host.html'; };
  $('bClose').onclick = async () => { if (!confirm('Xoá phòng ' + PIN + '? Học sinh sẽ không xem lại được kết quả.')) return; unsub.forEach((f) => f()); unsub = []; await D.remove(r()).catch(fail); try { localStorage.removeItem(LS_KEY); } catch (e) {} location.href = 'host.html'; };
  saveResult();
  if (anim) { Sound.drum(2.1); setTimeout(() => { Sound.win(); confetti($('fx'), 8000); }, 2300); }
}

let busy = false;
// Space/Enter/nút ▶: chỉ chạy một bước một lần; đang đếm ngược hay đang công bố đáp án thì bỏ qua
function next() {
  if (busy || starting || revealing !== -1) return;
  busy = true;
  Promise.resolve(step1()).catch(fail).finally(() => { busy = false; });
}
function step1() {
  const p = state.phase, q = state.q;
  if (p === 'lobby') return start();
  if (p === 'gold') return; // đang đào vàng: chỉ kết thúc bằng nút trên màn hình
  if (p === 'show') return isPaused() ? unpause() : goAnswer(q);
  if (p === 'answer') return goReveal(q);
  if (p === 'reveal') { const R = grpOf(q); if (R && q < R.l) return goReveal(q + 1); return q + 1 < quiz.qs.length ? goBoard(q) : goEnd(); }
  if (p === 'board') return goShow(q + 1);
}

// ---------- tính điểm (tính lại từ đầu, nên tải lại trang vẫn đúng) ----------
function compute(withGone) {
  const by = {}, ids = Object.keys(players);
  if (withGone) Object.keys(GONE).forEach((u) => { if (!players[u]) ids.push(u); });
  ids.forEach((uid) => { by[uid] = { uid, name: players[uid] ? players[uid].name : GONE[uid], s: 0, k: 0, ok: 0, q: {} }; });
  quiz.qs.forEach((Q, q) => {
    const K = keys[q]; if (!K) return;
    const a = answers[q] || {};
    ids.forEach((uid) => {
      const x = by[uid];
      let an = a[uid];
      // giờ bấm sớm hơn lúc mở câu là khai gian (luật đã chặn, đây là lớp chặn thứ hai): không tính
      if (an && an.at < K.s - 1500) an = null;
      const ok = !!(an && K.c.includes(an.a));
      const ms = an ? an.at - K.s - pausedMs(pk(q), an.at) : null;
      let pts = points(ok, untimed(q) ? 0 : ms, limitOf(q), Q.pts), b = 0;
      if (Q.pts) { x.k = ok ? x.k + 1 : 0; if (ok && meta.streak) b = streakBonus(x.k); }
      pts += b; x.s += pts; if (ok) x.ok++;
      x.q[q] = { a: an ? an.a : null, ok, pts, b, ms };
    });
  });
  const list = Object.values(by).sort((a, b) => b.s - a.s || a.name.localeCompare(b.name));
  list.forEach((x, i) => { x.r = i && list[i - 1].s === x.s ? list[i - 1].r : i + 1; });
  return { by, list, n: list.length };
}

function csv() {
  const res = compute(true), qs = quiz.qs;
  const head = ['Hạng', 'Tên', 'Tổng điểm', 'Số câu đúng'];
  qs.forEach((Q, i) => { const c = 'Câu ' + lbl(i); head.push(c + ' chọn', c + ' đúng/sai', c + ' điểm', c + ' thời gian (giây)'); });
  const rows = [head];
  res.list.forEach((x) => {
    const row = [x.r, x.name, x.s, x.ok];
    qs.forEach((Q, i) => { const it = x.q[i] || {}; row.push(it.a == null ? '' : LETTERS[it.a], it.a == null ? 'không trả lời' : it.ok ? 'đúng' : 'sai', it.pts || 0, it.ms == null ? '' : (Math.max(0, it.ms) / 1000).toFixed(2)); });
    rows.push(row);
  });
  const txt = '﻿' + rows.map((r) => r.map((c) => { const s = String(c); const v = /^[=+\-@\t\r]/.test(s) && typeof c !== 'number' ? "'" + s : s; return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  const d = new Date(), pad = (n) => ('0' + n).slice(-2);
  a.download = 'ket-qua-' + (meta.title || 'quiz').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// ---------- điều khiển ----------
// Ẩn / hiện khung câu hỏi ở câu nhóm (bài đọc chiếm cả màn hình) · phím H
let hideQs = false; try { hideQs = localStorage.getItem('mq.hideQs') === '1'; } catch (e) {}
document.body.classList.toggle('hideqs', hideQs);
const qsLbl = () => hideQs ? '📝 Hiện câu hỏi' : '📝 Ẩn câu hỏi';
function qsBtn() { return '<button class="btn" id="bQs" title="Ẩn / hiện câu hỏi (phím H)">' + qsLbl() + '</button>'; }
function toggleQs() {
  hideQs = !hideQs; document.body.classList.toggle('hideqs', hideQs);
  try { localStorage.setItem('mq.hideQs', hideQs ? '1' : '0'); } catch (e) {}
  const b = $('bQs'); if (b) b.textContent = qsLbl();
}
main.addEventListener('click', (e) => { if (e.target.closest('#bQs')) toggleQs(); });
document.addEventListener('keydown', (e) => {
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.getElementById('qzbox')) { if (/^( |Enter|Escape|z|Z)$/.test(e.key)) { e.preventDefault(); zoomClose(); } return; }
  if ((e.key === 'e' || e.key === 'E') && $('bKey')) { e.preventDefault(); $('bKey').click(); return; }
  if ((e.key === 's' || e.key === 'S') && $('bTr')) { e.preventDefault(); $('bTr').click(); return; }
  if ((e.key === 'h' || e.key === 'H') && main.querySelector('.gwrap:not(.rev)')) { e.preventDefault(); toggleQs(); return; }
  if (main.querySelector('.qaud')) {
    if (e.key === 'a' || e.key === 'A' || e.key === 'r' || e.key === 'R') { e.preventDefault(); qToggle(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const a = qEnsure(); if (a) qSeek(a.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)); return; }
  }
  if ((e.key === 'z' || e.key === 'Z') && main && (main.querySelector('.qimg') || $('bZoom'))) { e.preventDefault(); const b = $('bZoom'); zoomOpen(b ? b.dataset.src : curImgSrc()); return; }
  if ((e.key === ' ' || e.key === 'Enter') && PIN && state.phase && state.phase !== 'end') {
    e.preventDefault();
    if (state.phase === 'lobby' && !Object.keys(players).length) return;
    next();
  }
  if ((e.key === 'a' || e.key === 'A') && main.querySelector('.gaud')) { e.preventDefault(); gAudToggle(); return; }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && main.querySelector('.gaud')) { e.preventDefault(); audSeek(aud.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)); return; }
  if ((e.key === 'l' || e.key === 'L') && PIN && state.phase === 'answer' && $('bLC')) { e.preventDefault(); lastCall(); return; }
  if ((e.key === 'n' || e.key === 'N') && PIN && state.phase && state.phase !== 'lobby' && state.phase !== 'end') { e.preventDefault(); pplOpen(); return; }
  if (e.key === 'f' || e.key === 'F') full();
  if (e.key === 't' || e.key === 'T') nextTheme();
  if ((e.key === 'p' || e.key === 'P') && PIN && !busy && revealing === -1) { if (state.phase === 'answer') { if (untimed(state.q)) pause(); else toggleFrz(); } else if (isPaused()) unpause(); }
  if ((e.key === 'q' || e.key === 'Q') && PIN && state.phase === 'reveal') { e.preventDefault(); qvOpen(); return; }
  if ((e.key === 'j' || e.key === 'J') && PIN && state.phase && state.phase !== 'end') { e.preventDefault(); jumpOpen(); return; }
});
function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
$('bFull').onclick = full;
$('bTheme').onclick = nextTheme;
$('bJump').onclick = jumpOpen;
const pref = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v === '1'; } catch (e) { return d; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) {} };
function paintCtl() { $('bMusic').style.opacity = Sound.music && Sound.musicVol > 0 ? 1 : 0.4; $('bSfx').style.opacity = Sound.sfx ? 1 : 0.4; }
Sound.setSfx(pref('qz.sfx', true));
const musicWanted = pref('qz.music', true);
function musicFor() { const p = state.phase, G = quiz && p === 'answer' && gData(state.q), lis = !!(G && (G.au || G.aurl)); Sound.mode(p === 'lobby' && !starting ? 'lobby' : (p === 'answer' && !lis) || p === 'gold' ? 'q' : null); }
function setMusicOn(v) { Sound.setMusic(v); if (v) musicFor(); setPref('qz.music', v); paintCtl(); }
// bảng âm lượng: bấm 🎵 để mở / đóng
const numPref = (k, d) => { try { const v = localStorage.getItem(k); return v == null || isNaN(+v) ? d : +v; } catch (e) { return d; } };
Sound.setMusicVol(numPref('qz.mvol', 70)); Sound.setSfxVol(numPref('qz.svol', 70));
const vp = document.createElement('div'); vp.className = 'volpop'; vp.hidden = true;
vp.innerHTML = '<div class="vh">Âm thanh <small>· mỗi theme có nhạc riêng</small></div>' +
  '<div class="vr"><label><input type="checkbox" id="vMusic"> 🎵 Nhạc nền</label><div class="vs"><input type="range" id="vMVol" min="0" max="100" step="5" aria-label="Âm lượng nhạc nền"><b id="vMN"></b></div></div>' +
  '<div class="vr"><label><input type="checkbox" id="vSfx"> 🔔 Âm báo</label><div class="vs"><input type="range" id="vSVol" min="0" max="100" step="5" aria-label="Âm lượng âm báo"><b id="vSN"></b></div></div>';
document.body.appendChild(vp);
function paintVol() { $('vMusic').checked = Sound.music; $('vSfx').checked = Sound.sfx; $('vMVol').value = Sound.musicVol; $('vSVol').value = Sound.sfxVol; $('vMN').textContent = Sound.musicVol; $('vSN').textContent = Sound.sfxVol; }
$('vMusic').onchange = (e) => setMusicOn(e.target.checked);
$('vSfx').onchange = (e) => { Sound.setSfx(e.target.checked); setPref('qz.sfx', Sound.sfx); paintCtl(); };
$('vMVol').oninput = (e) => { Sound.setMusicVol(e.target.value); $('vMN').textContent = Sound.musicVol; try { localStorage.setItem('qz.mvol', Sound.musicVol); } catch (x) {} if (!Sound.music && Sound.musicVol > 0) setMusicOn(true); paintVol(); };
let pvT = 0;
$('vSVol').oninput = (e) => { Sound.setSfxVol(e.target.value); $('vSN').textContent = Sound.sfxVol; try { localStorage.setItem('qz.svol', Sound.sfxVol); } catch (x) {} clearTimeout(pvT); pvT = setTimeout(() => Sound.preview(), 150); };
$('bMusic').onclick = (e) => { e.stopPropagation(); vp.hidden = !vp.hidden; if (!vp.hidden) paintVol(); };
vp.addEventListener('click', (e) => e.stopPropagation());
document.addEventListener('click', () => { vp.hidden = true; if (vp.contains(document.activeElement)) document.activeElement.blur(); });
['vMVol', 'vSVol', 'vMusic', 'vSfx'].forEach((id) => $(id).addEventListener('change', (e) => e.target.blur()));
$('bSfx').onclick = () => { Sound.setSfx(!Sound.sfx); setPref('qz.sfx', Sound.sfx); paintCtl(); if (!vp.hidden) paintVol(); };
// trình duyệt chỉ cho phát âm thanh sau khi người dùng bấm/chạm
function firstGesture() { document.removeEventListener('pointerdown', firstGesture); document.removeEventListener('keydown', firstGesture); Sound.unlock(); if (musicWanted && !Sound.music) { Sound.setMusic(true); musicFor(); } paintCtl(); }
document.addEventListener('pointerdown', firstGesture);
document.addEventListener('keydown', firstGesture);
paintCtl();
async function keepAwake() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && PIN) keepAwake(); });

// ---------- ⛏️ Đào vàng cả lớp: mỗi bạn tự làm trên điện thoại, máy chiếu hiện bảng vàng ----------
// Lúc bắt đầu, thầy đưa hết câu hỏi (qpub) và đáp án (key) lên phòng; điện thoại tự chấm và ghi gold/$uid = { g vàng, n số câu, c số câu đúng, s chuỗi, at }.
// Số phút lưu trên máy thầy (RTDB không có trường riêng), giờ kết thúc nằm trong state.endAt.
const goldMin = () => { try { return +localStorage.getItem('qz.gmin.' + PIN) || 5; } catch (e) { return 5; } };
function goldMinSet(m) { try { localStorage.setItem('qz.gmin.' + PIN, String(m)); } catch (e) {} }
let gTimer = 0, gRows = {}, gTop = '';
async function goldStart() {
  const up = {}, n = meta.n;
  // nhóm câu nghe (có âm thanh) cần loa lớp: bỏ khỏi Đào vàng; nhóm đoạn văn thì điện thoại hiện đoạn văn phía trên câu hỏi
  const listen = (q) => { const G = gData(q); return !!(G && (G.au || G.aurl)); };
  const use = quiz.qs.slice(0, n).map((Q, q) => q).filter((q) => !listen(q));
  (use.length ? use : quiz.qs.slice(0, n).map((Q, q) => q)).forEach((q) => {
    const Q = quiz.qs[q];
    up['qpub/' + q] = qpubOf(q, true);
    up['key/' + q] = { c: (Q.c || []).slice(0, 4), s: 0, e: 0 };
  });
  const startAt = Math.round(now()) + 500, endAt = startAt + goldMin() * 60000;
  up.state = { phase: 'gold', q: 0, qs: 'g', startAt, endAt };
  try { await D.update(r(), up); } catch (e) { return fail(e); }
  state = up.state;
  goldView();
}
function goldView() {
  clearInterval(gTimer); gRows = {}; gTop = '';
  musicFor();
  main.innerHTML = '<div class="gold-h"><div class="gclock" id="gClock">--:--</div><div class="gsum"><span id="gSum">0</span> 🪙 cả lớp · <span id="gAct">0</span> bạn đang đào</div>' +
    '<button class="btn" id="gStop">Kết thúc sớm</button></div><div class="gbar"><i id="gBar"></i></div><div class="board2 gboard" id="gBoard"></div>';
  $('gStop').onclick = () => { if (confirm('Kết thúc vòng đào vàng ngay bây giờ?')) goldFinish(); };
  goldPaint();
  const tick = () => {
    const left = Math.max(0, state.endAt - now()), tot = Math.max(1, state.endAt - state.startAt), sec = Math.ceil(left / 1000);
    const c = $('gClock'); if (!c) return clearInterval(gTimer);
    c.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    c.classList.toggle('hurry', sec <= 10);
    $('gBar').style.width = (left / tot * 100) + '%';
    if (sec <= 5 && sec > 0 && c.dataset.s !== String(sec)) { c.dataset.s = String(sec); Sound.tick(); }
    if (now() > state.endAt + 2500) { clearInterval(gTimer); goldFinish(); }
  };
  tick(); gTimer = setInterval(tick, 250);
}
function goldList() {
  const L = Object.keys(players).map((uid) => { const g = golds[uid] || {}; return { uid, name: players[uid].name, g: g.g || 0, n: g.n || 0, c: g.c || 0, s: g.s || 0 }; });
  L.sort((a, b) => b.g - a.g || b.c - a.c || a.name.localeCompare(b.name));
  L.forEach((x, i) => { x.r = i && L[i - 1].g === x.g ? L[i - 1].r : i + 1; });
  return L;
}
const ROW_H = 74, SHOW_N = 10;
function goldPaint() {
  const box = $('gBoard'); if (!box) return;
  const L = goldList(), top = L.slice(0, SHOW_N), max = Math.max(1, L.length ? L[0].g : 1);
  $('gSum').textContent = L.reduce((t, x) => t + x.g, 0).toLocaleString('vi-VN');
  $('gAct').textContent = L.filter((x) => x.n).length;
  box.style.height = (Math.max(1, top.length) * ROW_H) + 'px';
  const keep = new Set(top.map((x) => x.uid));
  Object.keys(gRows).forEach((k) => { if (!keep.has(k)) { gRows[k].el.remove(); delete gRows[k]; } });
  top.forEach((x, i) => {
    let R = gRows[x.uid];
    if (!R) { const el = document.createElement('div'); el.className = 'r'; el.style.top = (SHOW_N * ROW_H) + 'px'; el.innerHTML = '<span class="rk"></span><span class="nm"></span><span class="gs"></span><span class="gv"></span><i class="gfill"></i>'; box.appendChild(el); R = gRows[x.uid] = { el, g: 0 }; requestAnimationFrame(() => { el.style.top = (i * ROW_H) + 'px'; }); }
    else R.el.style.top = (i * ROW_H) + 'px';
    const el = R.el;
    el.classList.toggle('first', i === 0 && x.g > 0);
    el.querySelector('.rk').textContent = x.r;
    el.querySelector('.nm').textContent = x.name;
    el.querySelector('.gs').textContent = x.s >= 3 ? '🔥' + x.s : '';
    el.querySelector('.gfill').style.width = (x.g / max * 100) + '%';
    if (x.g !== R.g) { countUp(el.querySelector('.gv'), R.g, x.g, 700); if (R.g) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } R.g = x.g; }
    else el.querySelector('.gv').textContent = x.g.toLocaleString('vi-VN');
  });
  const t1 = top[0] && top[0].g > 0 ? top[0].uid : '';
  if (t1 && gTop && t1 !== gTop) Sound.climb();
  gTop = t1 || gTop;
}
async function goldFinish() {
  clearInterval(gTimer);
  if (state.phase !== 'end') {
    try { await D.set(r('state'), { phase: 'end', q: 0, qs: 'g', startAt: state.startAt || 0, endAt: Math.min(state.endAt || 0, Math.round(now())) }); } catch (e) { return fail(e); }
    state = Object.assign({}, state, { phase: 'end' });
    // đợi các điện thoại gửi nốt câu cuối rồi mới chốt bảng
    await new Promise((ok) => setTimeout(ok, 1200));
    try { golds = (await D.get(r('gold'))).val() || {}; } catch (e) {}
    return goldEnd(true);
  }
  goldEnd();
}
function goldEnd(anim) {
  Sound.mode(null);
  const t = goldList();
  const slot = (x, k) => x ? '<div class="p p' + k + '"><div class="nm">' + esc(x.name) + '</div><div class="blk">' + k + '<small>' + x.g.toLocaleString('vi-VN') + ' 🪙</small></div></div>' : '<div class="p p' + k + '"></div>';
  main.innerHTML = '<h1 style="text-align:center;margin:0">⛏️ ' + esc(meta.title) + '</h1>' +
    '<div class="podium">' + slot(t[1], 2) + slot(t[0], 1) + slot(t[2], 3) + '</div>' +
    (t.length > 3 ? '<div class="rest">' + t.slice(3, 12).map((x) => '<span>' + x.r + '. ' + esc(x.name) + ' · ' + x.g + ' 🪙</span>').join('') + '</div>' : '') +
    '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button class="btn pri" id="bCsv">⬇ Tải kết quả CSV</button><button class="btn" id="bNew">Chơi bộ khác</button><button class="btn danger" id="bClose">Đóng phòng (xoá dữ liệu)</button></div>' +
    '<p class="muted" style="text-align:center" id="saveSt"></p>';
  $('bCsv').onclick = () => goldCsv(t);
  $('bNew').onclick = () => { try { localStorage.removeItem(LS_KEY); } catch (e) {} location.href = 'host.html'; };
  $('bClose').onclick = async () => { if (!confirm('Xoá phòng ' + PIN + '?')) return; unsub.forEach((f) => f()); unsub = []; await D.remove(r()).catch(fail); try { localStorage.removeItem(LS_KEY); } catch (e) {} location.href = 'host.html'; };
  goldSave(t);
  if (anim) { Sound.drum(2.1); setTimeout(() => { Sound.win(); confetti($('fx'), 8000); }, 2300); }
}
async function goldSave(t) {
  if (!t.length) return;
  const el = $('saveSt');
  if (savedPin === PIN) { if (el) el.innerHTML = '✅ Đã lưu vào <a href="ket-qua.html">Lịch sử kết quả</a>'; return; }
  try {
    const x = await window.MACC.fs(), F = x.F;
    await F.setDoc(F.doc(x.db, 'quizResults', resultId()), {
      title: '⛏️ ' + meta.title, qz: meta.qz || '', pin: PIN, at: meta.at || Date.now(), saved: Date.now(), nq: meta.n, streak: false, mode: 'gold', lop: LOP, ...(LOPG ? { lopg: true } : {}), fp: fps(quiz.qs),
      players: t.map((p) => ({ name: String(p.name || '').slice(0, 40), s: p.g, r: p.r, ok: p.c, n: p.n })),
    });
    savedPin = PIN;
    if (el) el.innerHTML = '✅ Đã lưu vào <a href="ket-qua.html">Lịch sử kết quả</a>';
  } catch (e) { console.error(e); if (el) el.textContent = '⚠️ Chưa lưu được vào lịch sử (' + (e.code || e.message || 'lỗi') + ').'; }
}
function goldCsv(t) {
  const rows = [['Hạng', 'Tên', 'Vàng', 'Số câu đã làm', 'Số câu đúng', 'Tỉ lệ đúng']].concat(t.map((x) => [x.r, x.name, x.g, x.n, x.c, x.n ? Math.round(x.c / x.n * 100) + '%' : '']));
  const txt = '﻿' + rows.map((r) => r.map((c) => { const s = String(c); const v = /^[=+\-@\t\r]/.test(s) && typeof c !== 'number' ? "'" + s : s; return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  a.download = 'dao-vang-' + (meta.title || 'quiz').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) + '.csv';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

bgfx(14);
boot();
