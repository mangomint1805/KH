// 🔢 Chọn tới câu: phòng chờ bắt đầu từ câu 5, chữa xong nhảy tới câu 11, câu đã chơi bị khoá, hết câu 12 là kết thúc.
// Cần server + Emulator như e2e.js.  node test/e2e-jump.js <file-excel-mẫu.xlsx>   (SHOTS=<thư mục> để lưu ảnh)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8000/KH/';
const KEY = 'B A D B C D D C A C B B'.split(' ').map((x) => x.charCodeAt(0) - 65);
const SHOT = (n) => (process.env.SHOTS ? { path: process.env.SHOTS + '/' + n } : {});
let fails = 0;
const check = (ok, m) => { console.log(ok ? '  ✔' : '  ✘', m); if (!ok) fails++; };
(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
  const br = await chromium.launch({ proxy });
  const mk = async (login, vp) => {
    const ctx = await br.newContext({ ignoreHTTPSErrors: true, viewport: vp || { width: 420, height: 800 } });
    await ctx.addInitScript((e) => { if (e) localStorage.setItem('mock.login', e); }, login || '');
    const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('   [pageerror]', p.url(), e.message)); return p;
  };
  const host = await mk('quangkhunpro@gmail.com', { width: 1366, height: 800 });
  await host.goto(BASE + 'admin.html'); await host.waitForSelector('#bNew');
  const news = await host.$('text=Đã hiểu'); if (news) await news.click();
  await host.click('#bNew'); await host.setInputFiles('#file', process.argv[2]);
  await host.waitForSelector('text=Đã đọc 12 câu');
  await host.click('#bPlay'); await host.waitForTimeout(2500); { const dup = await host.$('text=Vẫn dùng · tạo phòng'); if (dup) await dup.click(); } await host.waitForSelector('.pin', { timeout: 15000 }).catch(async (e) => { await host.screenshot({ path: '/home/claude/_fb/shots/nopin.png' }); console.log(await host.evaluate(() => document.body.innerText.slice(0, 400))); throw e; });
  const PIN = (await host.textContent('.pin')).trim();
  const ps = [];
  for (const n of ['An', 'Bình']) { const p = await mk(); await p.goto(BASE + 'play.html?pin=' + PIN); await p.fill('#name', n); await p.click('#go'); await p.waitForSelector('#sWait:not([hidden]), .wait', { timeout: 15000 }).catch(() => {}); ps.push(p); }
  await host.waitForFunction(() => document.querySelectorAll('#names .nm').length === 2);
  // phòng chờ: phím J, chọn câu 5
  await host.keyboard.press('j'); await host.waitForSelector('#jumpbox .jq');
  check(await host.$$eval('#jumpbox .jq', (b) => b.length) === 12, 'hộp chọn câu có đủ 12 câu');
  await host.screenshot(SHOT('jump-lobby.png'));
  await host.click('#jumpbox .jq[data-j="4"]');
  const play = async (q) => {
    await Promise.all(ps.map((p) => p.waitForSelector('#sAns:not([hidden]) .pbtn', { timeout: 20000 })));
    const st = await host.evaluate(() => document.getElementById('main').innerText.replace(/\s+/g, ' ').slice(0, 120));
    check(st.includes('Question number ' + (q + 1) + ':'), 'đang ở câu ' + (q + 1) + ': ' + st.slice(0, 60));
    await ps[0].click('.pbtn.k' + KEY[q]); await ps[1].click('.pbtn.k' + ((KEY[q] + 1) % 4));
    await host.waitForSelector('#bNext', { timeout: 30000 });
  };
  await play(4);
  // đang chữa câu 5: chọn câu 11; câu 5 bị khoá
  await host.keyboard.press('j'); await host.waitForSelector('#jumpbox .jq');
  check(await host.$eval('#jumpbox .jq[data-j="4"]', (b) => b.disabled), 'câu 5 đã chơi: bị khoá');
  await host.screenshot(SHOT('jump-reveal.png'));
  await host.click('#jumpbox .jq[data-j="10"]');
  await play(10);
  await host.keyboard.press('Space'); await host.waitForSelector('.board2', { timeout: 15000 });
  await host.keyboard.press('Space');
  await play(11);
  await host.keyboard.press('Space');
  await host.waitForSelector('#bCsv', { timeout: 30000 });
  const sc = await ps[0].evaluate(() => document.body.innerText);
  check(/3/.test(sc), 'kết thúc sau câu 12');
  const txt = await host.evaluate(() => document.body.innerText);
  check(/An/.test(txt) && /Bình/.test(txt), 'bảng kết quả có An và Bình');
  await host.screenshot(SHOT('jump-end.png'));
  console.log(fails ? '\n✘ ' + fails + ' lỗi' : '\n✔ Tất cả đều qua');
  await br.close(); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
