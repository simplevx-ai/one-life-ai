/* 🎨 AI 그림 (ONE LIFE 블로그) — 집 PC FLUX 먼저(구글 스크립트 v35 'FLUX그림' 대기열), 안 되면 클라우드플레어 Workers AI(FLUX.1 schnell)를 내 구글 스크립트가 대신 불러 그림을 받는다(키는 스크립트 속성에만).
 * 실제 현장 사진처럼 보이게 쓰지 않도록 기본으로 그림 구석에 'AI 생성 이미지' 표시를 넣고, 글 요청문에도 참고 그림이라고 알린다. */
// v0.21.0 (2026-12-06): 집 PC FLUX 먼저(무료·한도 없음, Claude가 두 번 확인) → 꺼져 있거나 빠지면 클라우드플레어
async function baFluxWait(jobId, ms = 300000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    await new Promise((r) => setTimeout(r, 6000));
    let g; try { g = await callSheet('fluxGet', { id: jobId }); } catch { continue; }
    if (g.status === '완료' && g.image) return g;
    if (g.status === '실패' || g.status === '취소') return null;
  }
  try { await callSheet('fluxGet', { id: jobId, cancel: true }); } catch { /* 무시 */ }
  return null;
}
async function baAiImage(prompt, label = true, quiet = false) {
  let d = null;
  try {
    const q = await callSheet('aiImage', { prompt, steps: 6, flux: true });
    if (q.pending && q.jobId) { if (!quiet) toast('집 PC FLUX로 그리는 중(1~4분)'); d = await baFluxWait(q.jobId); if (!d && !quiet) toast('FLUX 그림이 확인에서 빠져 클라우드플레어로 다시 그립니다'); }
    else if (q.image) d = q;
  } catch { d = null; }
  if (!d) d = await callSheet('aiImage', { prompt, steps: 6 });
  const bin = Uint8Array.from(atob(d.image), (c) => c.charCodeAt(0));
  let blob = new Blob([bin], { type: d.mime || 'image/jpeg' });
  if (!label) return blob;
  const img = await createImageBitmap(blob), cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height; const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const fs = Math.max(14, Math.round(img.width / 40)), txt = 'AI 생성 이미지';
  g.font = `bold ${fs}px sans-serif`; const w = g.measureText(txt).width + fs;
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(img.width - w - fs / 2, img.height - fs * 2, w, fs * 1.6);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(txt, img.width - w, img.height - fs * 1.2);
  return new Promise((res) => cv.toBlob((b) => res(b || blob), 'image/jpeg', 0.9));
}
/* 📷 사진 기본 = AI 그림 (v0.24.0, 2026-12-08 사장님 "사진은 기본 AI로, 임시저장해 두면 내가 수정")
 * 실제 사진을 안 넣은 글은 Claude가 [사진1]~[사진6] 자리와 ===그림=== 영어 설명을 주고, 앱이 그 자리마다 AI 그림을 만들어
 * 이 글 사진(임시저장)에 순서대로 넣는다. 사장님이 나중에 실제 사진으로 바꾼다. 그림에는 'AI 생성 이미지' 표시가 들어간다. */
const BA_AI_SLOTS = 6;
const baAiOn = (cfg) => cfg.aiPhotos !== false; // 기본 켜짐
const baAiPhotoRule = (n = BA_AI_SLOTS) => `사진 자리 [사진1]~[사진${n}]을 글 흐름에 맞는 문단 바로 아래에 하나씩 넣습니다(한곳에 몰아 넣지 않기). 이 자리는 앱이 AI 그림으로 먼저 채우고 사장님이 나중에 실제 사진으로 바꿉니다. 사진 바로 아래 설명 1문장은 그 자리에 들어갈 장면을 쓰고 끝에 '(AI 생성 이미지)'를 붙입니다. '직접 찍은 사진'·'현장 사진'이라고 쓰지 않습니다.`;
const baAiPicBlock = () => `맨 끝에 '===그림===' 구분선을 넣고, 그 아래에 본문에 쓴 사진 번호마다 '사진n: 영어 그림 설명 한 문장'을 한 줄씩 씁니다. 그 문단 내용과 맞게, 한국 아파트·현장 느낌의 자연스러운 사진처럼, 끝에 'no text, no logo, no watermark, no people faces'. (앱이 이 줄로 그림을 그리고 글에는 넣지 않음)`;
// ===그림=== 아래 '사진3: …' 줄 → {3: '…'}
function baPicList(body) {
  const out = {};
  String(body || '').split('\n').forEach((l) => { const m = l.replace(/\*\*/g, '').match(/^\s*[-*•]?\s*\[?\s*사진\s*(\d+)\s*\]?\s*[:：]\s*(.+)$/); if (m && +m[1] >= 1 && +m[1] <= 12) out[+m[1]] = m[2].trim(); });
  return out;
}
// 그림을 못 만든 자리 — 번호가 밀리지 않게 회색 자리 그림을 넣는다
function baSlotPlaceholder(n) {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 800; const g = cv.getContext('2d');
  g.fillStyle = '#E9ECEF'; g.fillRect(0, 0, 1200, 800); g.fillStyle = '#868E96'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`사진${n} 자리 — 실제 사진 넣기`, 600, 400);
  return new Promise((res) => cv.toBlob((b) => res(b), 'image/jpeg', 0.85));
}
// 사진 자리마다 AI 그림 만들기(집 PC FLUX 먼저, 안 되면 클라우드플레어). onEach(n, blob, ok)로 하나씩 알려 준다.
async function baAiFill(pics, onEach) {
  const ns = Object.keys(pics).map(Number).sort((a, b) => a - b);
  await Promise.all(ns.map(async (n) => {
    let blob = null;
    try { blob = await baAiImage(pics[n], true, true); } catch { blob = null; }
    await onEach(n, blob || await baSlotPlaceholder(n), !!blob);
  }));
  return ns.length;
}
// 업종으로 만드는 영문 예시(FLUX는 영어 문장을 더 잘 알아듣는다)
function baAiExample(cfg) {
  const t = (cfg.type || '').replace(/\s+/g, ' ');
  return `A clean, bright photo-style illustration about "${t || 'home repair service'}" in a modern Korean apartment, natural daylight, realistic materials and tools, tidy composition, no people's faces, no text, no logos`;
}
function baAiUI(box, cfg, onSaved) {
  box.innerHTML = `<div class="muted" style="font-size:13px">정보형 글(고르는 법·주의할 점)의 대표 그림이나 설명 그림용입니다. <b>시공 후기에는 실제 사진</b>을 쓰세요. 그림 구석에 'AI 생성 이미지' 표시가 들어가고, 글 요청문에도 참고 그림이라고 알립니다. 영어로 쓰면 더 잘 그립니다.</div>
    <textarea id="aiP" rows="3" placeholder="예: A close-up of a new fine-mesh insect screen on an apartment window, bright daylight, no text"></textarea>
    <div class="grid2" style="margin-top:6px"><button class="btn small" id="aiEx" type="button">예시 넣기</button><label class="row" style="gap:6px;font-size:13px"><input type="checkbox" id="aiLb" checked style="width:auto"> 'AI 생성 이미지' 표시</label></div>
    <button class="btn primary block" id="aiGo" type="button" style="margin-top:6px">🎨 그림 만들기 (집 PC FLUX 1~4분, 꺼져 있으면 10~30초)</button><div id="aiOut"></div>`;
  box.querySelector('#aiEx').onclick = () => { box.querySelector('#aiP').value = baAiExample(cfg); };
  box.querySelector('#aiGo').onclick = async () => {
    const p = box.querySelector('#aiP').value.trim(), out = box.querySelector('#aiOut'), btn = box.querySelector('#aiGo');
    if (!p) { toast('그릴 내용을 넣으세요'); return; }
    btn.disabled = true; out.innerHTML = '<div class="muted" style="margin-top:6px">그리는 중…</div>';
    try {
      const blob = await baAiImage(p, box.querySelector('#aiLb').checked), url = URL.createObjectURL(blob);
      out.innerHTML = `<img src="${url}" alt="AI 그림" style="width:100%;border-radius:8px;margin-top:8px"><div class="grid2" style="margin-top:6px"><button class="btn primary" id="aiAdd" type="button">➕ 이 글 사진에 넣기</button><button class="btn" id="aiRe" type="button">다시 그리기</button></div>`;
      out.querySelector('#aiAdd').onclick = async () => { await onSaved(blob, p); };
      out.querySelector('#aiRe').onclick = () => box.querySelector('#aiGo').click();
    } catch (e) {
      out.innerHTML = `<div class="errbox" style="margin-top:6px">${esc(e.message)}${/CF_ACCOUNT_ID|unknown action/.test(e.message) ? '<br>구글 스크립트 속성에 CF_ACCOUNT_ID·CF_API_TOKEN을 넣고, 스크립트가 v8 이상인지 확인하세요.' : ''}</div>`;
    } finally { btn.disabled = false; }
  };
}

/* 📈 정보·조회수형 글(애드센스·애드포스트 수익용) 요청문 — 시공 후기와 달리 경험을 지어내지 않고, 검색 의도·정확한 정보·광고 정책을 지킨다 */
function baPromptInfo(cfg, d, rules) {
  const chans = BA_CH.filter(([k]) => d.chans.includes(k));
  const aiNote = d.ai && d.ai.length ? `\n- [사진${d.ai.join('], [사진')}]은 AI로 만든 참고 그림입니다. 실제 사진처럼 쓰지 말고 설명 끝에 '(AI 생성 이미지)'를 붙입니다.` : '';
  const one = (k) => ({
    naver: `===네이버===
- 1,800~2,800자. 소제목 4~6개('## '). 첫 2~3줄에 검색한 사람이 궁금한 답을 바로 씁니다(결론 먼저).
- 제목: 대표 키워드를 앞쪽에, 내용과 정확히 맞게 25~35자. 낚시·과장 제목 금지.
- 줄바꿈: 한 줄에 한 문장, 2~3문장마다 빈 줄. 핵심 문장은 소제목마다 1개만 **굵게**, 꼭 알아둘 것은 '💡 '나 '⚠️ '로 시작하는 한 줄.
- 표 1개(비교·정리), 체크리스트 1개, 끝에 자주 묻는 질문 3개.${d.n ? ` 사진 자리 [사진1]~[사진${d.n}]을 알맞은 곳에.` : d.aiAuto ? ' ' + baAiPhotoRule() : ' 사진이 없으면 [사진: 넣으면 좋은 사진 설명] 자리를 2~3개 제안.'}
- 마지막 줄 '태그:' 뒤에 # 태그 8~12개.`,
    tistory: `===티스토리===
- 구글 검색용 2,500~3,500자. 첫 문단 2~3줄에 답(결론). 소제목 '## ' 5~7개, 표 1개, 자주 묻는 질문 4~5개.
- 제목 바로 다음 줄에 '검색 설명: …'(120자 이내), '주소: …'(영문 슬러그), '대표 그림(영문): …'(사람 얼굴·글자 없는 그림 한 문장).
- 마지막 줄 '태그:' 뒤에 쉼표로 5~8개.`,
    blogger: `===구글===
- 2,000~3,000자, 티스토리와 겹치지 않는 각도(예: 체크리스트·비교 중심). 소제목 '## ' 4~6개.
- 제목 다음 줄에 '검색 설명: …', '주소: …', '대표 그림(영문): …'.
- 마지막 줄 '태그:' 뒤에 쉼표로 5개 안팎.`,
  }[k]);
  return `당신은 검색으로 들어온 사람에게 진짜 도움이 되는 정보 글을 쓰는 블로그 에디터입니다. 목표는 조회수와 광고 수익(구글 애드센스·네이버 애드포스트)이지만, 광고 정책을 지키면서 '읽을 가치가 있는 글'로 조회수를 얻습니다.

[기본 정보]
- 블로그 주제: ${cfg.infoTopic || '(확인 필요)'} (한 블로그·카테고리는 한 주제로 꾸준히)
- 이번 글 주제·대표 키워드: ${d.kw || '(메모를 보고 검색량이 있을 만한 구체적인 키워드 하나를 정해 첫 줄에 알려 주세요)'}
- 참고할 사실·메모: ${d.memo || '(없음)'}
- 첨부 그림·사진: ${d.n ? d.n + '장' : d.aiAuto ? `없음 → [사진1]~[사진${BA_AI_SLOTS}]은 AI 그림으로 채움(아래 ===그림===)` : '0장'}${aiNote}
- 말투: 친절하고 정확한 존댓말, 과장 없이

[정보 글 — 꼭 지킬 것]
1. 검색 의도(방법·비교·뜻·가격·신청 등)를 먼저 정하고, 첫 2~3줄에 그 답을 씁니다.
2. 사실만 씁니다. 날짜·금액·제도·수치는 확실한 것만, 공식 기관명을 함께 적고 '(YYYY년 MM월 기준)'을 붙입니다. 확실하지 않으면 '(확인 필요)'로 둡니다. 직접 해 보지 않은 경험을 지어내지 않습니다.
3. 단순 요약이 아니라 더 쓸모 있게: 비교표·체크리스트·단계별 방법·흔한 실수 중 2가지 이상.
4. 의학·법률·투자·세금은 일반 정보로만 쓰고 단정하지 않으며 전문가 확인을 권합니다.
5. 다른 글·뉴스를 베끼거나 문장만 바꿔 쓰지 않습니다. 글자 수만 늘리는 반복 문장을 쓰지 않습니다.
6. 쓰지 않을 표현: "~에 대해 알아보겠습니다", "결론적으로", "다양한", "효과적인", "완벽 정리", 느낌표 남발.

[광고 수익 정책 — 반드시 지킬 것]
7. 광고 클릭을 부탁하거나 유도하는 말("광고 눌러 주세요", "아래를 클릭" 등)을 쓰지 않습니다. 광고처럼 보이는 버튼·링크 문구도 쓰지 않습니다.
8. 제목과 본문이 다른 낚시성 글, 자극적·선정적·불법·도박·성인 내용, 저작권 있는 글·사진 무단 사용을 하지 않습니다.
9. 광고 자리가 자연스럽게 들어가도록 소제목 단위로 내용을 나누되, 광고 위치를 글에 적지 않습니다.
${baRuleText(rules, d.chans)}${rules && rules.monetize ? `\n[광고 수익 정책 검토 반영 (${rules.monetize.updated || rules.updated || ''})]\n${[...(rules.monetize.do || []).map((x) => '할 것: ' + x), ...(rules.monetize.dont || []).map((x) => '하지 말 것: ' + x)].map((x, i) => `${i + 1}. ${x}`).join('\n')}\n` : ''}
[채널별 형식 — 아래 구분선 그대로, 이 순서로만 답하세요]
${chans.map(([k]) => one(k)).join('\n\n')}

각 구분선 다음 줄은 '제목: …'으로 시작하고, 그다음 줄부터 본문입니다. 설명이나 인사말은 쓰지 마세요.${d.aiAuto ? '\n' + baAiPicBlock() : ''}`;
}

/* ⚡ 정보형 완전 자동: 주제만 넣으면 구글 스크립트가 클라우드플레어 AI로 글(1,500자 이상)·그림(5~10장)을 만들어 구글 블로그에 올린다.
 * 글·그림 만들기에 1~4분 걸려서 시트 연결을 6분까지 기다린다(보통 연결은 40초). */
// 보낸 뒤 답을 못 받은 일을 이 기기에 적어 둔다 — 느린 인터넷에서 다시 눌러 같은 글이 두 번 올라가지 않게 먼저 묻는다. 확실한 답(성공·거절)을 받으면 지운다
const baSent = {
  set(act, k) { try { localStorage.setItem('onelife-sent-' + act, JSON.stringify({ k, at: Date.now() })); } catch { /* 무시 */ } },
  clear(act) { try { localStorage.removeItem('onelife-sent-' + act); } catch { /* 무시 */ } },
  ok(act, k, where) { // 보내도 되면 true
    let s = null; try { s = JSON.parse(localStorage.getItem('onelife-sent-' + act) || 'null'); } catch { /* 무시 */ }
    const min = s && s.k === k ? Math.round((Date.now() - s.at) / 60000) : 999;
    return min > 180 || confirm(`같은 내용을 ${min ? min + '분 전에' : '방금'} 보냈는데 끝났다는 답을 아직 못 받았습니다. 이미 올라갔을 수 있습니다.\n\n먼저 확인할 곳: ${where}\n\n그래도 한 번 더 보낼까요?`);
  },
};
async function baLongCall(action, extra, ms = 360000) {
  const cfg = await getSetting('sheet', {});
  if (!cfg.url || !cfg.key) throw new Error('설정에서 시트 웹 앱 주소와 비밀 키를 먼저 넣어 주세요');
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(cfg.url, { method: 'POST', body: JSON.stringify({ key: cfg.key, kind: '연결 테스트', action, ...extra }), signal: ac.signal });
    const t = await r.text();
    if (!t.trim().startsWith('{')) throw Object.assign(new Error(/Authorization needed/i.test(t) ? '구글 스크립트 권한 허용이 필요합니다(편집기에서 setupBlogAuto 실행 → 허용)' : r.ok ? '시트 응답을 읽지 못했습니다' : `구글 서버가 잠깐 답을 못 했습니다(${r.status}). 이미 올라갔을 수 있으니 발행 현황을 먼저 확인하세요`), { sent: !/Authorization needed/i.test(t) });
    const d = JSON.parse(t); if (!d.ok) throw new Error(d.error || '실패'); return d;
  } catch (e) {
    if (e.name === 'AbortError') throw Object.assign(new Error('6분이 지나도 끝나지 않았습니다. 잠시 뒤 발행 현황(시트 발행대기)을 확인하세요 — 서버에서는 계속 만들고 있을 수 있습니다'), { sent: true });
    if (e.name === 'TypeError') throw navigator.onLine === false ? new Error('인터넷이 끊겨 있습니다. 연결한 뒤 다시 눌러 주세요') : Object.assign(new Error('인터넷이 끊겨 결과를 받지 못했습니다. 서버에서는 계속 만들고 있을 수 있으니, 다시 누르기 전에 발행 현황(시트 발행대기)을 먼저 확인하세요'), { sent: true });
    throw e;
  } finally { clearTimeout(timer); }
}
function baAutoUI(box, cfg, getKw) {
  const st = { n: 6, min: 1500, mode: cfg.autoMode === 'draft' ? 'draft' : 'publish' }; // 기본: 바로 공개(2026-11-28 사용자 지정)
  // 여러 블로그(다른 계정 블로그에 관리자로 초대받아 수락한 것 포함)
  let blogs = Array.isArray(cfg.blogs) && cfg.blogs.length ? cfg.blogs : (cfg.bloggerId ? [{ id: cfg.bloggerId, name: '기본 블로그', url: '', topic: cfg.infoTopic || '생활 꿀팁', category: '생활꿀팁' }] : []);
  // 티스토리: 오픈 API 종료(2024-02) → 앱이 글·그림을 만들고, 서식 복사 + 글쓰기 화면 열기(반자동)
  const ts = { id: 'tistory', name: '📝 티스토리 (반자동)', url: '', topic: cfg.tsTopic || cfg.infoTopic || '', category: cfg.tsCat || '', addr: cfg.tsAddr || '' };
  let selId = cfg.autoBlog === 'tistory' ? 'tistory' : (cfg.autoBlog && blogs.some((b) => b.id === cfg.autoBlog) ? cfg.autoBlog : (blogs[0] || {}).id || 'tistory');
  const cur = () => (selId === 'tistory' ? ts : blogs.find((b) => b.id === selId) || null);
  const keep = async () => { const c = await getSetting('blogAuto', {}); await setSetting('blogAuto', { ...c, blogs, autoBlog: selId, tsTopic: ts.topic, tsCat: ts.category, tsAddr: ts.addr }); };
  const tsUrl = async () => { let a = ts.addr || (await getSetting('mkt', {})).tistory || ''; a = String(a).replace(/^https?:\/\//, '').replace(/\.tistory\.com.*$/, '').replace(/\/.*$/, '').trim(); return a ? `https://${a}.tistory.com/manage/newpost` : 'https://www.tistory.com/'; };
  box.innerHTML = `<div class="muted" style="font-size:13px">사진 없이 <b>주제(대표 키워드)만</b> 넣으면 클라우드플레어 AI가 글(최소 1,500자)과 그림(5~10장, 'AI 생성 이미지' 표시)을 만들어 <b>구글 블로그</b>에 올립니다. 1~4분 걸립니다. 그림은 구글 드라이브 'ONE LIFE 블로그 그림' 폴더에 저장됩니다.</div>
    <label>올릴 블로그</label><div style="display:flex;gap:6px"><select id="auBlog" style="flex:1"></select><button class="btn" id="auLoad" type="button">🔄 불러오기</button></div>
    <div class="grid2"><div><label>이 블로그 주제</label><input id="auBTopic" placeholder="예: 생활 꿀팁·집 관리"></div><div><label>카테고리(라벨)</label><input id="auBCat" placeholder="예: 생활꿀팁"></div></div>
    <div id="auTsBox" style="display:none"><label>티스토리 주소</label><input id="auTsAddr" placeholder="예: myblog (myblog.tistory.com)"><div class="muted" style="font-size:12px">티스토리는 자동 발행 통로(오픈 API)가 2024년 2월에 닫혀서, 앱이 글·그림을 만든 뒤 <b>📋 서식 복사 + 글쓰기 열기</b> → 본문에 붙여넣기 → 제목·태그 넣고 발행(약 1분) 순서로 합니다.</div></div>
    <div class="muted" style="font-size:12px">다른 계정 블로그는 그 블로그 설정 → 권한 → '블로그 관리자 및 작성자' → 초대에 이 계정을 <b>관리자</b>로 넣고, 받은 초대 메일에서 수락한 뒤 🔄 불러오기를 누르세요.</div>
    <div class="grid2" style="margin-top:6px"><div><label>그림 수</label><select id="auN">${[5, 6, 7, 8, 9, 10].map((n) => `<option${n === 6 ? ' selected' : ''}>${n}</option>`).join('')}</select></div><div><label>최소 글자 수</label><input id="auMin" type="number" inputmode="numeric" value="1500" min="1500" step="100"></div></div>
    <label id="auModeL">올리는 방식</label><div class="chips" id="auMode"><button class="chip${st.mode === 'publish' ? ' on' : ''}" data-m="publish">🚀 바로 공개</button><button class="chip${st.mode === 'draft' ? ' on' : ''}" data-m="draft">📝 임시저장(확인 후 공개)</button></div>
    <button class="btn primary block" id="auGo" type="button" style="margin-top:8px;font-size:17px;padding:12px">⚡ 자동으로 글·그림 만들고 올리기</button><div id="auOut"></div>
    <details style="margin-top:10px"><summary><b>📅 여러 주제 예약 (30분마다 1편씩 바로 공개)</b></summary>
      <div class="muted" style="font-size:12px;margin-top:4px">한 줄에 주제 하나. 고른 블로그로 예약되고, 블로그가 여럿이면 번갈아 올립니다. 클라우드플레어 하루 무료 한도(오전 9시 초기화)에 걸리면 다음 차례에 이어서 합니다.</div>
      <textarea id="auQ" rows="5" placeholder="수도 계량기 동파 예방법&#10;가습기 세척 방법"></textarea>
      <div class="grid2" style="margin-top:6px"><button class="btn primary" id="auQGo" type="button">예약 추가</button><button class="btn" id="auQSt" type="button">진행 현황</button></div>
      <div id="auQOut"></div></details>`;
  const fillBlogs = () => {
    box.querySelector('#auBlog').innerHTML = (blogs.length ? '' : '<option value="" disabled>(구글 블로그 없음 — 🔄 불러오기)</option>') + [...blogs, ts].map((b) => `<option value="${esc(b.id)}"${b.id === selId ? ' selected' : ''}>${esc(b.name || b.id)}${b.url ? ' · ' + esc(b.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) : ''}</option>`).join('');
    const c = cur(), isTs = selId === 'tistory';
    box.querySelector('#auBTopic').value = c ? c.topic || '' : ''; box.querySelector('#auBCat').value = c ? c.category || '' : '';
    box.querySelector('#auTsBox').style.display = isTs ? '' : 'none'; box.querySelector('#auTsAddr').value = ts.addr;
    box.querySelector('#auMode').style.display = box.querySelector('#auModeL').style.display = isTs ? 'none' : '';
    box.querySelector('#auGo').textContent = isTs ? '⚡ 티스토리용 글·그림 만들기' : '⚡ 자동으로 글·그림 만들고 올리기';
  };
  fillBlogs();
  getSetting('mkt', {}).then((m) => { if (!ts.addr && m.tistory) { ts.addr = String(m.tistory).replace(/^https?:\/\//, '').replace(/\.tistory\.com.*$/, ''); if (selId === 'tistory') box.querySelector('#auTsAddr').value = ts.addr; } });
  box.querySelector('#auBlog').onchange = async (e) => { selId = e.target.value; fillBlogs(); await keep(); };
  ['#auBTopic', '#auBCat'].forEach((s) => { box.querySelector(s).onchange = async () => { const c = cur(); if (!c) return; c.topic = box.querySelector('#auBTopic').value.trim(); c.category = box.querySelector('#auBCat').value.trim(); await keep(); }; });
  box.querySelector('#auTsAddr').onchange = async (e) => { ts.addr = e.target.value.trim().replace(/^https?:\/\//, '').replace(/\.tistory\.com.*$/, ''); await keep(); };
  box.querySelector('#auLoad').onclick = async () => {
    const b = box.querySelector('#auLoad'); b.disabled = true;
    try {
      const d = await callSheet('listBlogs', {}); if (!d.ok) throw new Error(d.error || '실패');
      const old = Object.fromEntries(blogs.map((x) => [x.id, x]));
      blogs = (d.blogs || []).map((x) => ({ id: x.id, name: x.name, url: x.url, topic: (old[x.id] || {}).topic || (x.id === cfg.bloggerId ? cfg.infoTopic || '생활 꿀팁' : ''), category: (old[x.id] || {}).category || (x.id === cfg.bloggerId ? '생활꿀팁' : '') }));
      if (selId !== 'tistory' && !blogs.some((x) => x.id === selId)) selId = (blogs[0] || {}).id || 'tistory';
      fillBlogs(); await keep(); toast(`블로그 ${blogs.length}개를 불러왔습니다`);
    } catch (e) { alert('블로그 목록을 못 불러왔습니다: ' + e.message); } finally { b.disabled = false; }
  };
  const showQ = (d) => { const names = Object.fromEntries(blogs.map((x) => [x.id, x.name || x.id])); box.querySelector('#auQOut').innerHTML = `<div class="okbox" style="font-weight:400;margin-top:6px">남은 글 ${d.left}편${d.left ? ' (' + Object.entries(d.perBlog || {}).map(([k, v]) => esc(names[k] || k) + ' ' + v).join(', ') + ')' : ''}${d.next ? '<br>다음: ' + esc(d.next) : ''}${d.last ? '<br>최근: ' + esc(d.last) : ''}${(d.done || []).length ? '<br>올린 글: ' + d.done.slice(-5).reverse().map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ') : ''}</div>`; };
  box.querySelector('#auQGo').onclick = async () => {
    const c = cur(), lines = box.querySelector('#auQ').value.split('\n').map((x) => x.trim()).filter(Boolean);
    if (!c) { alert('올릴 블로그를 먼저 고르세요(🔄 불러오기).'); return; }
    if (c.id === 'tistory') { alert('티스토리는 자동 발행이 막혀 있어 예약은 구글 블로그만 됩니다. 티스토리는 ⚡ 버튼으로 하나씩 만들어 붙여넣어 주세요.'); return; }
    if (!lines.length) { toast('주제를 한 줄에 하나씩 넣으세요'); return; }
    const go = box.querySelector('#auQGo'), key = c.id + '|' + lines.join('\n');
    if (!baSent.ok('queue', key, '아래 [진행 현황] 단추')) return;
    go.disabled = true; baSent.set('queue', key);
    try {
      const d = await callSheet('queueInfoPosts', { append: true, items: lines.map((t) => ({ topic: t, blogId: c.id, blogTopic: c.topic || '생활 꿀팁', category: c.category || '생활꿀팁', photos: 5, min: 1500, contact: cfg.contact })) });
      if (!d.ok) throw new Error(d.error || '실패');
      baSent.clear('queue');
      box.querySelector('#auQ').value = ''; toast(`${d.queued}편 예약 · 전체 남은 ${d.left}편`);
      try { showQ(await callSheet('infoQueueStatus', {})); } catch { /* 예약은 됐음 — 현황만 못 받음 */ }
    } catch (e) { if (!e.sent) baSent.clear('queue'); alert(e.sent ? '예약됐는지 답을 받지 못했습니다. [진행 현황]을 먼저 눌러 확인하고, 없을 때만 다시 누르세요.\n\n(' + e.message + ')' : '예약 실패: ' + e.message); }
    finally { go.disabled = false; }
  };
  box.querySelector('#auQSt').onclick = async () => { try { showQ(await callSheet('infoQueueStatus', {})); } catch (e) { alert(e.message); } };
  box.querySelector('#auMode').onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; st.mode = b.dataset.m; box.querySelectorAll('#auMode .chip').forEach((x) => x.classList.toggle('on', x === b)); getSetting('blogAuto', {}).then((c) => setSetting('blogAuto', { ...c, autoMode: st.mode })); };
  box.querySelector('#auGo').onclick = async () => {
    const topic = getKw(), btn = box.querySelector('#auGo'); let out = box.querySelector('#auOut');
    const live = () => (out.isConnected ? out : $('#auOut') || out); // 기다리는 동안 화면이 다시 그려졌으면 새 칸에 보여 준다
    if (!topic) { toast('① 칸의 대표 키워드에 글 주제를 넣으세요'); return; }
    const blog = cur(); if (!blog) { alert('올릴 블로그를 먼저 고르세요(🔄 불러오기 또는 ⚙️ 기본 정보의 구글 블로그 ID).'); return; }
    const isTs = blog.id === 'tistory', key = blog.id + '|' + topic;
    if (!isTs) { if (!baSent.ok('auto', key, "맨 위 '📅 오늘 발행' → 발행 현황 [새로고침]")) return; baSent.set('auto', key); }
    btn.disabled = true; const t0 = Date.now();
    const tick = setInterval(() => { live().innerHTML = `<div class="muted" style="margin-top:6px">⏳ 만드는 중… ${Math.round((Date.now() - t0) / 1000)}초 (글 → 그림 ${box.querySelector('#auN').value}장 → ${isTs ? '티스토리용 정리' : '구글 블로그'})</div>`; }, 1000);
    try {
      const d = await baLongCall('autoInfoPost', { topic, blogId: isTs ? ((blogs[0] || {}).id || cfg.bloggerId || '1') : blog.id, blogTopic: blog.topic || cfg.infoTopic, category: blog.category || '생활꿀팁', contact: cfg.contact, photos: +box.querySelector('#auN').value, min: Math.max(1500, +box.querySelector('#auMin').value || 1500), mode: isTs ? 'make' : st.mode, flux: !isTs });
      clearInterval(tick); out = live(); if (!isTs && !d.pending) baSent.clear('auto');
      if (!out.isConnected) toast('자동 글을 만들었습니다: ' + d.title);
      if (d.pending) { // v0.21.0: 그림은 집 PC FLUX가 그리는 중 → 서버가 다 되면(최대 25분) 자동으로 올림
        out.innerHTML = `<div class="okbox" style="font-weight:400;margin-top:8px">✅ 글 완성 (${d.secs}초)<br><b>${esc(d.title)}</b><br>본문 ${Number(d.chars || 0).toLocaleString()}자(공백 빼고) · 그림 ${d.wanted}장은 <b>집 PC FLUX</b>가 그리고 두 번 확인하는 중이에요.<br>보통 10~25분 뒤 자동으로 ${d.publish ? '공개 발행' : '임시저장'}됩니다. 빠진 그림은 클라우드플레어로 채워요.<br><span class="muted">결과: 시트 '발행대기' 탭</span></div>`;
        return;
      }
      if (isTs) { // 티스토리 반자동: 복사 → 글쓰기 열기
        const tags = String(d.tags || '').split(/[,#]/).map((x) => x.trim()).filter(Boolean).slice(0, 10);
        out.innerHTML = `<div class="okbox" style="font-weight:400;margin-top:8px">✅ 티스토리용 글 완성 (${d.secs}초)<br><b>${esc(d.title)}</b><br>본문 ${d.chars.toLocaleString()}자(공백 빼고) · 그림 ${d.images}/${d.wanted}장
          <ol style="margin:8px 0 0 18px;padding:0;font-size:13px"><li>아래 <b>📋 본문 복사 + 글쓰기 열기</b></li><li>티스토리 본문 칸을 길게 눌러 <b>붙여넣기</b></li><li>제목·태그도 복사 버튼으로 넣고 카테고리 고르기</li><li>발행(공개) 누르기</li></ol></div>
          <button class="btn primary block" id="tsCopy" type="button" style="margin-top:6px;font-size:16px;padding:12px">📋 본문 복사 + 티스토리 글쓰기 열기</button>
          <div class="grid2" style="margin-top:6px"><button class="btn" id="tsTitle" type="button">제목 복사</button><button class="btn" id="tsTags" type="button">태그 복사</button></div>
          ${d.desc ? `<button class="btn block" id="tsDesc" type="button" style="margin-top:6px">검색 설명(요약) 복사</button>` : ''}`;
        const copyText = async (t, msg) => { try { await navigator.clipboard.writeText(t); toast(msg); } catch { prompt('복사해서 쓰세요', t); } };
        const tsLink = await tsUrl();
        out.insertAdjacentHTML('beforeend', `<a class="btn block" href="${esc(tsLink)}" target="_blank" rel="noopener" style="margin-top:6px">↗ 티스토리 글쓰기 화면만 열기</a>`);
        out.querySelector('#tsCopy').onclick = async () => {
          let ok = false; try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([d.html], { type: 'text/html' }), 'text/plain': new Blob([d.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')], { type: 'text/plain' }) })]); ok = true; } catch { /* 아래 */ }
          toast(ok ? '본문을 서식째 복사했습니다 — 티스토리 본문에 붙여넣으세요' : '복사가 막혀 있습니다. 다시 눌러 주세요');
          if (ok) window.open(tsLink, '_blank', 'noopener');
        };
        out.querySelector('#tsTitle').onclick = () => copyText(d.title, '제목을 복사했습니다');
        out.querySelector('#tsTags').onclick = () => copyText(tags.join(','), '태그를 복사했습니다');
        if (d.desc) out.querySelector('#tsDesc').onclick = () => copyText(d.desc, '검색 설명을 복사했습니다');
        return;
      }
      out.innerHTML = `<div class="okbox" style="font-weight:400;margin-top:8px">✅ ${d.publish ? '공개 발행' : '임시저장'} 완료 (${d.secs}초)<br><b>${esc(d.title)}</b><br>본문 ${d.chars.toLocaleString()}자(공백 빼고) · 그림 ${d.images}/${d.wanted}장${d.images < d.wanted ? ' (일부 그림 실패)' : ''}<br><a href="${esc(d.url)}" target="_blank" rel="noopener">${d.publish ? '글 보기' : 'Blogger에서 확인·공개하기'}</a></div>`;
    } catch (e) { clearInterval(tick); out = live(); if (!isTs && !e.sent) baSent.clear('auto'); if (!out.isConnected) toast('자동 글: ' + e.message); out.innerHTML = `<div class="errbox" style="margin-top:6px">${esc(e.message)}</div>`; }
    finally { btn.disabled = false; }
  };
}

/* 🤖 집 PC 클로드로 바로 쓰기 (v0.25.0, 2026-12-08 사장님: "기본 내용만 적고 클릭만 하면 프롬프트로 글을 작성. 클로드는 내 계정으로")
 * 요청문(+사진)을 시트 스크립트(v39 claudeAsk)에 맡기면 집 PC 처리기(클로드글처리기/claude_queue.py)가 사장님 계정 Claude Code로 쓰고,
 * 앱은 claudeGet으로 6초마다 확인해 답 글을 받는다. 집 PC가 꺼져 있으면 바로 오류 → 예전 방식(요청문 복사 → claude.ai)으로. */
// 클로드 연결: 이 기기에 시트 설정(주소·비밀 키)이 있으면 그것으로, 없으면 다른 기기에서 만든 연결 링크(localStorage 'claudeLink', 글쓰기 전용 코드)로(v0.26.0)
async function clCall(action, extra, ms = 40000) {
  const cfg = await getSetting('sheet', {});
  if (cfg.url && cfg.key) return callSheet(action, extra, ms);
  let l = null; try { l = JSON.parse(localStorage.getItem('claudeLink') || 'null'); } catch { /* 무시 */ }
  if (!l || !l.u || !l.t) throw new Error('클로드 연결이 없습니다. ⚙️ 설정에 시트 주소·비밀 키를 넣거나, 다른 기기 ONE LIFE ⚙️ 설정에서 만든 연결 링크를 이 기기에서 한 번 여세요');
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), ms);
  let t; try { t = await (await fetch(l.u, { method: 'POST', body: JSON.stringify({ ct: l.t, action, ...extra }), signal: ac.signal })).text(); } catch (e) { throw new Error(e && e.name === 'AbortError' ? `인터넷이 느려 답을 받지 못했습니다(${ms / 1000}초)` : '인터넷 연결을 확인하세요'); } finally { clearTimeout(timer); }
  let d; try { d = JSON.parse(t); } catch { throw new Error(t.trim() === 'denied' ? '연결 코드가 맞지 않습니다. 새 연결 링크를 여세요' : '시트 응답을 읽지 못했습니다'); }
  if (!d.ok) throw new Error(d.error || '시트 오류');
  return d;
}
async function claudePc(prompt, blobs, app, onStatus, ms = 20 * 60000, px = 1280) { // px = 사진 긴 변(명세서는 글자가 작아 더 크게)
  const photos = [];
  for (const b of (blobs || []).slice(0, 10)) {
    try { const s = await shrink(b, px, 0.82); photos.push({ b64: String(await blobToDataURL(s)).split(',')[1], mime: 'image/jpeg' }); } catch { /* 못 여는 사진은 건너뜀 */ }
  }
  if (onStatus) onStatus(`집 PC 클로드에 맡기는 중…${photos.length ? ` (사진 ${photos.length}장)` : ''}`);
  const a = await clCall('claudeAsk', { prompt, photos, app }, 120000);
  const t0 = Date.now();
  claudePc.cancel = async () => { claudePc.stop = true; try { await clCall('claudeGet', { id: a.id, cancel: true }); } catch { /* 무시 */ } };
  claudePc.stop = false;
  while (Date.now() - t0 < ms) {
    await new Promise((r) => setTimeout(r, 6000));
    if (claudePc.stop) throw new Error('멈췄습니다');
    let g; try { g = await clCall('claudeGet', { id: a.id }); } catch { continue; }
    const sec = Math.round((Date.now() - t0) / 1000);
    if (g.status === '완료' && g.text) return g.text;
    if (g.status === '실패') throw new Error('집 PC 클로드가 못 썼습니다: ' + (g.why || '이유 모름'));
    if (g.status === '취소') throw new Error('멈췄습니다');
    if (onStatus) onStatus(g.status === '대기' ? `집 PC가 가져가길 기다리는 중… ${sec}초` : `집 PC 클로드가 글 쓰는 중… ${sec}초 (보통 1~3분)`);
  }
  await claudePc.cancel();
  throw new Error(`${Math.round(ms / 60000)}분 안에 답이 안 와서 멈췄습니다`);
}
