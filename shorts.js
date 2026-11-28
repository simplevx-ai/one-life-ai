/* ── 🎬 짧은 영상: 사진 → 세로 영상(9:16) → 인스타 릴스·스레드·틱톡·유튜브 쇼츠 ──
   2026-11-29 사용자 요청. 업로드는 폰 공유 버튼(공식 자동 업로드는 4곳 모두 심사가 필요하고, 심사 전엔 유튜브·틱톡이 '나만 보기'로만 올라감). */
const SH_W = 1080, SH_H = 1920, SH_FPS = 30;
const SH_PLATFORMS = [
  ['reels', '📸 인스타 릴스', 'https://www.instagram.com/'],
  ['threads', '🧵 스레드', 'https://www.threads.net/'],
  ['tiktok', '🎵 틱톡', 'https://www.tiktok.com/upload'],
  ['shorts', '▶️ 유튜브 쇼츠', 'https://www.youtube.com/upload'],
];
let shPhotos = []; // { file, url }
let shVideo = null; // { blob, file, url, ext }

async function viewShorts() {
  setTitle('짧은 영상 (릴스·쇼츠·틱톡·스레드)', '#/');
  const s = await getSetting('shorts', {});
  const tab = sessionStorage.getItem('shTab') || 'make';
  view().innerHTML = `<div class="chips" id="shTabs">${[['make', '🎬 영상 만들기'], ['guide', '📘 올리는 방법·만드는 과정']].map(([k, n]) => `<button class="chip${k === tab ? ' on' : ''}" data-k="${k}">${n}</button>`).join('')}</div><div id="shBody"></div>`;
  $('#shTabs').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; sessionStorage.setItem('shTab', b.dataset.k); viewShorts(); };
  if (tab === 'guide') { shGuide($('#shBody')); return; }
  const body = $('#shBody');
  body.innerHTML = `
    <div class="card"><h2>① 사진 고르기 (3~12장)</h2>
      <input id="shFiles" type="file" accept="image/*" multiple>
      <div class="muted" style="font-size:12px">고른 순서대로 나옵니다. 세로 사진이 가장 잘 맞고, 가로 사진은 가운데를 잘라 씁니다. 얼굴·번지수·차량번호가 보이는 사진은 빼 주세요.</div>
      <div class="photos" id="shThumbs" style="margin-top:8px"></div></div>
    <div class="card"><h2>② 내용</h2>
      <label for="shTopic">주제 (무엇에 대한 영상인지)</label><input id="shTopic" value="${esc(s.topic || '')}" placeholder="예: 겨울철 창문 결로 막는 3가지 방법">
      <label for="shHook">첫 화면 큰 제목 (3초 안에 눈길 끌기)</label><input id="shHook" value="${esc(s.hook || '')}" placeholder="예: 창문 물방울, 이것만 하세요">
      <label for="shCaps">사진별 자막 (한 줄에 하나, 짧게 14자 안팎)</label><textarea id="shCaps" rows="5" placeholder="습도 40~50% 맞추기&#10;하루 2번 10분 환기&#10;창틀 틈새 막기">${esc(s.caps || '')}</textarea>
      <label for="shEnd">마지막 화면 문구</label><input id="shEnd" value="${esc(s.end || '더 자세한 내용은 프로필 링크에서')}">
      <div class="grid2"><div><label for="shSec">사진 한 장 길이</label><select id="shSec">${[2, 2.5, 3, 4].map((n) => `<option value="${n}"${Number(s.sec || 2.5) === n ? ' selected' : ''}>${n}초</option>`).join('')}</select></div>
        <div><label for="shTheme">색</label><select id="shTheme">${[['violet', '보라·코랄'], ['blue', '파랑·초록'], ['dark', '검정·노랑']].map(([k, n]) => `<option value="${k}"${(s.theme || 'violet') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
      <button class="btn block" id="shAi" type="button" style="margin-top:8px">🤖 AI로 제목·자막·설명·해시태그 만들기</button>
      <div class="muted" style="font-size:12px">클라우드플레어 AI(하루 무료 한도 함께 씀)가 주제를 보고 채워 줍니다. 결과는 꼭 읽어 보고 고치세요.</div></div>
    <div class="card"><h2>③ 영상 만들기</h2>
      <button class="btn primary block" id="shMake" type="button" style="font-size:17px;padding:12px">🎬 세로 영상 만들기 (1080×1920)</button>
      <div class="muted" style="font-size:12px">만드는 동안 화면을 켜 두세요(영상 길이만큼 걸립니다). 음악은 올릴 때 각 앱 안의 음원을 고르세요 — 저작권 걱정이 없습니다.</div>
      <div id="shOut"></div></div>
    <div class="card"><h2>④ 올리기 글 (플랫폼별)</h2>
      <label for="shDesc">설명 (본문)</label><textarea id="shDesc" rows="3" placeholder="영상 설명 2~3줄">${esc(s.desc || '')}</textarea>
      <label for="shTags">해시태그 (띄어쓰기로 구분, 3~5개 권장)</label><input id="shTags" value="${esc(s.tags || '')}" placeholder="#생활꿀팁 #결로 #겨울">
      <div id="shPost" class="muted" style="font-size:13px;margin-top:6px">영상을 만든 뒤 플랫폼별 버튼이 나옵니다.</div></div>`;
  const save = () => setSetting('shorts', { topic: $('#shTopic').value.trim(), hook: $('#shHook').value.trim(), caps: $('#shCaps').value, end: $('#shEnd').value.trim(), sec: +$('#shSec').value, theme: $('#shTheme').value, desc: $('#shDesc').value, tags: $('#shTags').value.trim() });
  ['#shTopic', '#shHook', '#shCaps', '#shEnd', '#shSec', '#shTheme', '#shDesc', '#shTags'].forEach((q) => { $(q).onchange = save; });
  const drawThumbs = () => { $('#shThumbs').innerHTML = shPhotos.map((p, i) => `<div class="photo"><img src="${p.url}" alt=""><span>${i + 1}</span></div>`).join(''); };
  drawThumbs();
  $('#shFiles').onchange = (e) => {
    shPhotos.forEach((p) => URL.revokeObjectURL(p.url));
    shPhotos = [...e.target.files].slice(0, 12).map((f) => ({ file: f, url: URL.createObjectURL(f) }));
    drawThumbs(); if (e.target.files.length > 12) toast('12장까지만 씁니다');
  };
  $('#shAi').onclick = async () => {
    const topic = $('#shTopic').value.trim(); if (!topic) { toast('② 주제를 먼저 넣으세요'); return; }
    const b = $('#shAi'); b.disabled = true; b.textContent = '🤖 만드는 중… (20~60초)';
    try {
      const n = Math.max(3, shPhotos.length || 5);
      const prompt = `주제: ${topic}\n사진 수: ${n}장\n세로 짧은 영상(릴스·쇼츠·틱톡·스레드)에 넣을 한국어 글을 아래 형식으로만 써 주세요(설명·인사 없이).\n제목: (첫 화면 큰 글씨, 15자 안팎, 궁금하게, 낚시 금지)\n자막1: (사진1 위 자막, 14자 안팎)\n…\n자막${n}: \n마무리: (마지막 화면 한 줄, 15자 안팎)\n설명: (2~3줄, 핵심 정보, 과장·의학 단정 금지)\n해시태그: (#으로 시작 4~5개, 띄어쓰기 구분)\n규칙: 사실만 쓰고 확실하지 않은 수치는 빼기, 광고 클릭 유도 금지.`;
      const d = await baLongCall('aiText', { prompt, max: 1200 }, 120000);
      const t = String(d.text || '').replace(/\*\*/g, '');
      const g = (re) => (t.match(re) || [])[1]?.trim() || '';
      const caps = [...t.matchAll(/^\s*자막\s*\d+\s*[:：]\s*(.+)$/gm)].map((m) => m[1].trim()).filter(Boolean);
      if (g(/^\s*제목\s*[:：]\s*(.+)$/m)) $('#shHook').value = g(/^\s*제목\s*[:：]\s*(.+)$/m);
      if (caps.length) $('#shCaps').value = caps.join('\n');
      if (g(/^\s*마무리\s*[:：]\s*(.+)$/m)) $('#shEnd').value = g(/^\s*마무리\s*[:：]\s*(.+)$/m);
      const desc = (t.match(/^\s*설명\s*[:：]\s*([\s\S]*?)(?=^\s*해시태그\s*[:：]|$(?![\s\S]))/m) || [])[1]; if (desc) $('#shDesc').value = desc.trim();
      if (g(/^\s*해시태그\s*[:：]\s*(.+)$/m)) $('#shTags').value = g(/^\s*해시태그\s*[:：]\s*(.+)$/m);
      await save(); toast('AI가 채웠습니다 — 읽어 보고 고치세요');
    } catch (e) { alert('AI 만들기 실패: ' + e.message); } finally { b.disabled = false; b.textContent = '🤖 AI로 제목·자막·설명·해시태그 만들기'; }
  };
  $('#shMake').onclick = async () => {
    if (shPhotos.length < 1) { toast('① 사진을 먼저 고르세요'); return; }
    await save();
    const b = $('#shMake'); b.disabled = true;
    const out = $('#shOut'); out.innerHTML = '<div class="muted" style="margin-top:6px">⏳ 사진 준비 중…</div>';
    try {
      const v = await shRender({ photos: shPhotos.map((p) => p.file), hook: $('#shHook').value.trim(), caps: $('#shCaps').value.split('\n').map((x) => x.trim()), end: $('#shEnd').value.trim(), sec: +$('#shSec').value, theme: $('#shTheme').value }, (p) => { out.innerHTML = `<div class="muted" style="margin-top:6px">⏳ 영상 만드는 중… ${Math.round(p * 100)}% (화면을 켜 두세요)</div>`; });
      if (shVideo) URL.revokeObjectURL(shVideo.url);
      shVideo = v;
      out.innerHTML = `<video src="${v.url}" controls playsinline style="width:100%;max-height:70vh;border-radius:12px;margin-top:8px;background:#000"></video>
        <div class="muted" style="font-size:12px">${(v.blob.size / 1048576).toFixed(1)}MB · ${v.secs}초 · ${v.ext.toUpperCase()}${v.ext === 'webm' ? ' (이 폰은 MP4로 못 만들어 WEBM입니다 — 유튜브·틱톡은 되고, 인스타가 안 받으면 갤러리 편집으로 다시 저장해 올리세요)' : ''}</div>
        <a class="btn block" href="${v.url}" download="${v.file.name}" style="margin-top:6px">💾 폰에 저장</a>`;
      shPostButtons();
    } catch (e) { out.innerHTML = `<div class="errbox" style="margin-top:6px">${esc(e.message)}</div>`; } finally { b.disabled = false; }
  };
  if (shVideo) shPostButtons();
}

// 플랫폼별 글 만들기 + 공유 버튼
function shPostText(k) {
  const hook = ($('#shHook') || {}).value || '', desc = (($('#shDesc') || {}).value || '').trim(), tags = (($('#shTags') || {}).value || '').trim().split(/\s+/).filter((x) => x.startsWith('#'));
  if (k === 'shorts') return `${(hook || desc.split('\n')[0] || '').slice(0, 90)} #Shorts\n\n${desc}\n\n${tags.slice(0, 3).join(' ')}`.trim();
  if (k === 'threads') return `${desc.split('\n').slice(0, 2).join('\n')}\n${tags.slice(0, 2).join(' ')}`.trim();
  return `${hook}\n\n${desc}\n\n${tags.slice(0, 5).join(' ')}`.trim(); // 릴스·틱톡
}
function shPostButtons() {
  const box = $('#shPost'); if (!box || !shVideo) return;
  const canFile = !!(navigator.canShare && navigator.canShare({ files: [shVideo.file] }));
  box.innerHTML = `<div class="muted" style="font-size:12px;margin-bottom:6px">버튼을 누르면 그 플랫폼용 글이 <b>복사</b>되고 공유 창이 열립니다 → 해당 앱 선택 → 설명 칸에 <b>붙여넣기</b> → 게시.${canFile ? '' : ' (이 기기는 영상 파일 공유가 안 돼서, 💾 저장 후 앱에서 직접 올리고 글은 복사해 붙이세요.)'}</div>
    ${SH_PLATFORMS.map(([k, n]) => `<button class="btn block" data-sh="${k}" type="button" style="margin-top:6px;font-size:16px">${n} 올리기</button>`).join('')}`;
  box.onclick = async (e) => {
    const b = e.target.closest('[data-sh]'); if (!b) return;
    const k = b.dataset.sh, text = shPostText(k), pf = SH_PLATFORMS.find((x) => x[0] === k);
    try { await navigator.clipboard.writeText(text); toast('글을 복사했습니다 — 앱 설명 칸에 붙여넣으세요'); } catch { /* 공유 창 text로 대신 */ }
    if (canFile) {
      try { await navigator.share({ files: [shVideo.file], text }); } catch (err) { if (err && err.name !== 'AbortError') alert('공유 실패: ' + err.message); }
    } else { window.open(pf[2], '_blank', 'noopener'); }
    const log = await getSetting('shortsLog', []); log.unshift({ at: new Date().toISOString(), k, title: ($('#shHook') || {}).value || '' }); await setSetting('shortsLog', log.slice(0, 50));
  };
}

// 사진 → 세로 영상(캔버스 그리기 + MediaRecorder 녹화)
async function shRender(o, onProg) {
  const themes = { violet: ['#7C5CFF', '#FF6B8B'], blue: ['#1C7ED6', '#12B886'], dark: ['#111111', '#FFD43B'] };
  const [c1, c2] = themes[o.theme] || themes.violet;
  const imgs = []; for (const f of o.photos) imgs.push(await createImageBitmap(f));
  const cv = document.createElement('canvas'); cv.width = SH_W; cv.height = SH_H; const g = cv.getContext('2d');
  const types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const mime = types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!mime) throw new Error('이 브라우저는 영상 녹화(MediaRecorder)를 지원하지 않습니다. 크롬 최신 버전에서 열어 주세요.');
  const ext = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
  const per = (o.sec || 2.5) * 1000, fade = 450, endMs = 2200, hookMs = 1800;
  const total = imgs.length * per + endMs;
  const font = (px, w = 800) => `${w} ${px}px Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
  const wrap = (text, maxW) => { // 띄어쓰기 기준으로 줄바꿈, 한 낱말이 너무 길 때만 글자 단위
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
      const t = line ? line + ' ' + word : word;
      if (g.measureText(t).width <= maxW) { line = t; continue; }
      if (line) out.push(line);
      if (g.measureText(word).width <= maxW) { line = word; continue; }
      line = ''; for (const ch of word) { if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; } else line += ch; }
    }
    if (line) out.push(line); return out.slice(0, 3);
  };
  const cover = (img, t, i) => { // 천천히 확대·이동(켄 번스)
    const z = 1.06 + 0.10 * t, s = Math.max(SH_W / img.width, SH_H / img.height) * z, w = img.width * s, h = img.height * s;
    const dx = (i % 2 ? -1 : 1) * 40 * (t - 0.5), dy = (i % 3 === 0 ? -1 : 1) * 30 * (t - 0.5);
    g.drawImage(img, (SH_W - w) / 2 + dx, (SH_H - h) / 2 + dy, w, h);
  };
  const box = (y, h, a = 0.55) => { g.fillStyle = `rgba(0,0,0,${a})`; const x = 60, w = SH_W - 120, r = 36; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); };
  const caption = (txt) => { if (!txt) return; g.font = font(64); const lines = wrap(txt, SH_W - 200); const h = lines.length * 84 + 60, y = SH_H - 360 - h; box(y, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, k) => g.fillText(l, SH_W / 2, y + 30 + 42 + k * 84)); };
  const hook = (txt, a) => { if (!txt || a <= 0) return; g.save(); g.globalAlpha = Math.min(1, a); g.font = font(92, 900); const lines = wrap(txt, SH_W - 180); const h = lines.length * 116 + 70, y = 260; const grd = g.createLinearGradient(60, y, SH_W - 60, y + h); grd.addColorStop(0, c1); grd.addColorStop(1, c2); g.fillStyle = grd; g.beginPath(); g.roundRect ? g.roundRect(60, y, SH_W - 120, h, 40) : g.rect(60, y, SH_W - 120, h); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((l, k) => g.fillText(l, SH_W / 2, y + 35 + 58 + k * 116)); g.restore(); };
  const endCard = (t) => { const grd = g.createLinearGradient(0, 0, SH_W, SH_H); grd.addColorStop(0, c1); grd.addColorStop(1, c2); g.fillStyle = grd; g.fillRect(0, 0, SH_W, SH_H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(78, 900); const lines = wrap(o.end || '', SH_W - 200); lines.forEach((l, k) => g.fillText(l, SH_W / 2, SH_H / 2 - (lines.length - 1) * 50 + k * 100)); g.font = font(44, 700); g.globalAlpha = 0.85; g.fillText('저장·공유하고 나중에 다시 보기', SH_W / 2, SH_H / 2 + 260); g.globalAlpha = 1; void t; };
  const frame = (ms) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, SH_W, SH_H);
    if (ms >= imgs.length * per) { endCard((ms - imgs.length * per) / endMs); return; }
    const i = Math.min(imgs.length - 1, Math.floor(ms / per)), local = ms - i * per;
    cover(imgs[i], local / per, i);
    if (i > 0 && local < fade) { g.save(); g.globalAlpha = 1 - local / fade; cover(imgs[i - 1], 1, i - 1); g.restore(); }
    caption(o.caps[i] || '');
    if (ms < hookMs + 400) hook(o.hook, ms < hookMs ? 1 : 1 - (ms - hookMs) / 400);
  };
  frame(0);
  const stream = cv.captureStream(SH_FPS);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise((res) => { rec.onstop = res; });
  rec.start(500);
  const t0 = performance.now();
  await new Promise((res) => {
    const tick = () => { const ms = performance.now() - t0; if (ms >= total) { frame(total - 1); res(); return; } frame(ms); onProg && onProg(ms / total); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await new Promise((r) => setTimeout(r, 300)); rec.stop(); await done;
  stream.getTracks().forEach((t) => t.stop()); imgs.forEach((im) => im.close && im.close());
  const blob = new Blob(chunks, { type: mime.split(';')[0] });
  const name = `shorts-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.${ext}`;
  return { blob, file: new File([blob], name, { type: blob.type }), url: URL.createObjectURL(blob), ext, secs: Math.round(total / 1000) };
}

// 📘 올리는 방법·만드는 과정
function shGuide(el) {
  el.innerHTML = `
    <div class="card"><h2>🎬 사진으로 짧은 영상 만드는 과정</h2><ol style="margin:0 0 0 18px;padding:0;line-height:1.8">
      <li><b>주제 하나</b>를 정합니다(질문형이 좋음: "창문 물방울 왜 생길까?").</li>
      <li><b>사진 5~8장</b>을 고릅니다 — 세로, 밝고 선명한 것, 전→후 순서. 얼굴·번지수·차량번호는 빼기.</li>
      <li><b>🤖 AI로 만들기</b>를 누르면 첫 화면 제목·사진별 자막·설명·해시태그가 채워집니다. 사실과 다른 내용은 고칩니다.</li>
      <li>사진 한 장 <b>2~3초</b>(전체 15~30초가 가장 잘 봄), 색을 고르고 <b>🎬 세로 영상 만들기</b>.</li>
      <li>미리보기로 자막 위치·오타를 확인하고 <b>💾 저장</b>.</li>
      <li>④에서 플랫폼 버튼을 눌러 올립니다(아래 방법).</li></ol></div>
    <div class="card"><h2>📤 플랫폼별 올리는 방법</h2>
      <p><b>📸 인스타 릴스</b> — 버튼 → 공유 창에서 <b>Instagram</b> → <b>릴스</b> 선택 → (음악은 인스타 안 '오디오'에서) → 다음 → 설명 칸 <b>붙여넣기</b> → 공유. 커버는 첫 화면 제목 장면으로.</p>
      <p><b>🧵 스레드</b> — 버튼 → <b>Threads</b> → 글 칸에 <b>붙여넣기</b>(짧게 1~2줄) → 게시. 인스타 계정으로 로그인되어 있어야 함.</p>
      <p><b>🎵 틱톡</b> — 버튼 → <b>TikTok</b> → 편집 화면에서 <b>사운드</b> 추가(권장) → 다음 → 설명 <b>붙여넣기</b> → 게시.</p>
      <p><b>▶️ 유튜브 쇼츠</b> — 버튼 → <b>YouTube</b> → '쇼츠로 만들기' → 다음 → 제목 칸에 첫 줄(#Shorts 포함), 설명에 나머지 <b>붙여넣기</b> → 업로드. 세로·60초 이하면 쇼츠로 분류됩니다.</p>
      <p class="muted" style="font-size:12px">공유 창에 앱이 안 보이면: 💾 저장 → 각 앱에서 + 버튼 → 갤러리에서 영상 선택 → 글은 복사해 둔 것을 붙여넣기.</p></div>
    <div class="card"><h2>✅ 잘 되는 요령</h2><ul style="margin:0 0 0 18px;padding:0;line-height:1.8">
      <li><b>첫 3초</b>에 결론이나 질문(첫 화면 큰 제목)이 보이게.</li>
      <li>자막은 <b>크게·짧게</b>(한 줄 14자 안팎) — 소리 없이 보는 사람이 많음.</li>
      <li>해시태그는 <b>3~5개</b>, 주제와 맞는 것만. 같은 영상을 4곳에 올려도 되지만 설명은 플랫폼에 맞게(버튼이 자동으로 바꿔 줌).</li>
      <li>꾸준히: 하루 1개 또는 주 3~4개, 비슷한 시간대.</li>
      <li>블로그 글과 연결: 설명 끝에 "자세한 내용은 프로필 링크" → 프로필에 블로그 주소.</li></ul></div>
    <div class="card"><h2>⚠️ 지켜야 할 것</h2><ul style="margin:0 0 0 18px;padding:0;line-height:1.8">
      <li>음악은 <b>각 앱 안의 음원</b>만(외부 음악 넣으면 저작권으로 막힘).</li>
      <li>AI로 만든 그림을 쓰면 설명에 'AI 생성 이미지'를 밝히기(유튜브·틱톡·메타 정책).</li>
      <li>고객 집·얼굴·주소가 보이는 사진은 쓰지 않기(초상권·개인정보).</li>
      <li>과장·의학 효능 단정·클릭 유도는 금지.</li>
      <li>자동 업로드(공식 API)는 4곳 모두 심사가 필요하고, 심사 전엔 유튜브·틱톡이 '나만 보기'로만 올라가서 지금은 <b>공유 버튼 방식</b>을 씁니다.</li></ul></div>`;
}
