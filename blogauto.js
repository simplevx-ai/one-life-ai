/* ✍️ 블로그 자동 작성 (ONE LIFE)
 * 사진(+짧은 메모)만 넣으면 → 어떤 업종에도 맞는 '사람이 쓴 것 같은' 글 요청문을 만들어 내 Claude(claude.ai)로 넘긴다.
 * Claude 답(네이버·티스토리·구글 블로그 3개)을 붙여넣으면 채널별 제목·본문·태그로 나눠 복사·글쓰기 화면 열기,
 * 구글 블로그(Blogger)는 구글 스크립트로 '임시저장' 글까지 바로 올린다(공개는 직접).
 * 티스토리·네이버는 글쓰기 API가 종료돼 앱이 직접 올릴 수 없다(복사·붙여넣기).
 * 사진은 이 폰(photos 저장소, jobId = 'blog-…')에만 저장된다. 고객 이름·전화·동호수는 글에 넣지 않는다.
 */
const BA_CH = [['naver', '🟢 네이버 블로그'], ['tistory', '🟠 티스토리'], ['blogger', '🔵 구글 블로그']];

/* 업종별 글 종류 — ⚙️ 업종 칸에 '방충망' 또는 'TV·티비·벽걸이'가 들어가면 시공 후기 글에 '글 종류 + 기본 지식'을 요청문에 넣는다.
 * 종류 칸: k 키, n 이름, photo 사진 필요, flow 네이버 뼈대 / len·heads·title·first·end·tags 네이버 규칙(없으면 기본) /
 * rules 추가 규칙, know2 추가 지식, titles 제목 후보 3개, check 점검 칸(===점검===), form 메모 양식, noPhone 전화번호 안 넣음 */

/* 🪟 방충망 — 엔오원시스템 방충망 기본 자료 + 대구 방충망 상위 글 7편 분석(2026-12) + 상품 포스팅 프롬프트(드라이브 방충망_블로그) */
const BA_SCR = [
  { k: 'site', n: '① 현장 후기', photo: true, flow: '고객이 처음 한 말(메모에 있을 때만, 들은 그대로) → 가서 본 상태 → 함께 고민한 망과 고른 이유 → 작업 순서(실측→탈거→틀 점검·청소→부속품→새 망→재설치→점검) → 끝난 모습 → 이번 현장 한눈에(목록: 현장·기존 망·교체 자재·작업·소요 시간) → 비슷한 분께 한마디' },
  { k: 'mesh', n: '② 망 고르는 법', photo: false, flow: '망 종류 고민 공감 → 짧은 정리 3줄 → 망 5종 비교 표(종류·특징·맞는 집·미리 확인할 점) → 메쉬 숫자만 보면 안 되는 이유 → 창 위치별로 나눠 고르는 법 → 실제 현장에서 고른 예(메모에 있을 때만) → 자주 묻는 질문 2개' },
  { k: 'gap', n: '③ 틈새·모헤어', photo: false, flow: '새 망인데 벌레가 들어오는 상황 → 틈새 5곳 체크리스트와 집에서 확인하는 법(모헤어·풍지판·물구멍·롤러·프레임) → 샷시 모헤어와 방충망 모헤어 차이 → 교체 때 흔한 실수 → 실제 현장 이야기(메모에 있을 때만) → 정리' },
  { k: 'roll', n: '④ 롤방충망·프로젝트창', photo: true, flow: '현장 소개 → PJ·TT창 설명 → 가서 본 상태 → 설치 전 확인 체크리스트 → 설치 과정 → 실외기실 루버창·입주 전 팁 → 자주 묻는 질문 1개' },
  { k: 'diy', n: '⑤ 셀프 vs 업체', photo: false, flow: '직접 해 볼까 하는 고민 공감 → 직접 해도 되는 경우와 어려운 경우 → 안전(고층, 아이 있는 집) → 업체 고를 때 확인할 5가지 → 교체 후 관리법 → 상담 전 준비 5가지 → 자주 묻는 질문 2개' },
  { k: 'prod', n: '⑥ 상품 소개', photo: false, titles: true,
    flow: '첫 2~3줄(이 상품이 해결하는 고민, 대표 키워드 1번) → 이런 분께 맞아요 / 이런 분께는 권하지 않아요(둘 다 꼭) → 특징 3가지(사진으로 보여 줄 수 있는 것 위주) → 다른 망과 비교 표 1개(대안과 고르는 기준) → 실제 시공 이야기 1문단(메모·사진에 있을 때만, 없으면 [현장 이야기: 확인 필요]) → 규격·가격(메모 값만, 없으면 "견적 문의") → 관리법 2~3줄 → 자주 묻는 질문 1~2개',
    title: "제목: 맨 앞에 '대구(+구) + 상품 키워드'(예: 대구 블랙스텐 방충망), 뒤에는 고르는 기준이나 맞는 집처럼 구체적인 정보. 25~35자. 같은 낱말 두 번 금지('방충망'은 한 번만).",
    first: '대표 키워드는 첫 문단에 한 번, 본문 전체 3~4번까지만',
    end: "[관련 글] 자리 → 문의 안내 1번 + '문자나 카톡으로 ① 지역과 아파트명 ② 원하는 상품 ③ 창 크기 또는 개수 ④ 희망 날짜 ⑤ 창 전체 사진 1장과 방충망 가까이 찍은 사진 1장을 보내 주시면, 방문 전에 대략적인 견적을 알려 드립니다' 안내",
    tags: '7~10개(지역+상품 1개, 상품 이름, 맞는 집 예: 반려동물방충망, 업체명). 본문과 관계없는 태그 금지',
    rules: ['메모의 [상품 정보]에 적힌 상품 하나만 씁니다. 제조사·규격·가격·기간·효과 수치는 메모에 있을 때만, 없으면 (확인 필요).',
      "이 상품이 맞지 않는 경우와 단점도 씁니다('이런 분께는 권하지 않아요' 꼭).",
      "'최고', '완벽', '무조건', '100% 차단', '반영구' 같은 과장·단정 표현을 쓰지 않고, 다른 업체를 깎아내리지 않습니다.",
      "협찬(대가)이 '예'면 모든 채널 본문 첫 줄에 굵게 그 사실을 밝힙니다. 직접 시공·판매하는 상품이면 '제가 직접 시공·판매하는 상품입니다.'",
      "제조사 홍보 사진은 메모에 '허락: 예'가 있을 때만 쓰고 출처를 적습니다. AI 그림을 현장 사진처럼 쓰지 않습니다.",
      '경력 연수·A/S 기간 문구는 쓰지 않습니다.'],
    know2: `- 일반망(알루미늄): 비용 부담이 적은 기본 망. 오래 쓰면 부식·처짐, 간격 넓은 제품은 작은 벌레에 약함. 맞는 곳: 비용 우선, 창고·다용도실, 짧게 사는 집.
- 미세망(미세촘촘망): 일반 망보다 촘촘한 구조. 소재는 제품마다 다르고 실 굵기·간격에 따라 통풍이 다름. 맞는 곳: 날벌레 잦은 주방·작은 창. 조망 중시 큰 창은 스텐 24메쉬와 비교.
- 스텐망(블랙스텐 24/30메쉬): 스테인리스라 잘 늘어나거나 찢어지지 않음. 검은색이라 빛 번짐이 적어 바깥이 또렷함. 24메쉬는 조망·통풍 균형, 30메쉬는 작은 벌레 차단 우선. 코팅 여부는 제품마다 다름. 맞는 곳: 조망 좋은 거실, 반려동물 집, 오래 쓸 집.
- 롤방충망(PJ·TT 프로젝트창): 망을 말아 넣었다 펴는 방식. 여는 방향에 따라 위치·구조가 달라 실측 후 맞춤 제작. 틀과 창틀 사이 실리콘 마감. 확인: 실측, 설치 공간, 롤러 작동, 망 손상, 여닫을 때 간섭.
- 안전방충망: 일반 스텐망보다 굵은 고강도 스테인리스 망, 고정 보강, 중간 보강바, 잠금장치. 시야·바람은 일반 망보다 덜할 수 있음. 안전방충망을 쓰면 '안전방충망도 추락을 막는 안전시설이 아니므로 창문 잠금장치(일정 폭 이상 안 열리게)·추락 방지 보호대를 함께 두세요' 문장을 꼭 넣음.
- 망만 좋아도 모헤어·풍지판·물구멍 틈이 열려 있으면 벌레가 들어옴. 물구멍은 막지 않고 배수되는 패치를 씀.`,
    check: "점검표(제목에 같은 낱말 두 번 없음 / 메모에 없는 규격·가격·수치를 지어내지 않음 / 과장·단정 표현 없음 / '이런 분께는 권하지 않아요' 있음 / 비교 표 1개 / 안전방충망이면 추락 방지 시설 아님 문장 / 지난 글과 첫 문장·소제목이 다름 — 각각 예·아니오, 아니오가 있으면 고쳐서 다시 쓴 뒤 내기), 확인 필요 목록, 네이버 본문 글자 수(공백 포함 / 공백 제외)",
    form: `[상품 정보]
상품(일반망 / 미세망 / 스텐망 24메쉬 / 스텐망 30메쉬 / 롤방충망 / 안전방충망 중 하나):
제조사·제품명:
소재·메쉬·선 굵기·색상:
가격(㎡당 단가 / 크기별 / 최소 시공비 — 쓸 것만):
제작·시공 기간:
권하는 이유(내 말로):
안 맞는 경우(내 말로):
최근 시공 현장(지역·단지명·창 개수·결과):
고객 반응(들은 그대로, 없으면 비움):
협찬 여부(예/아니오):
제조사 사진 사용 허락(예/아니오):
관련 글로 걸 내 글 제목:` },
];
const BA_SCR_KNOW = `- 교체 신호: 하얀 부식 가루, 망 늘어짐·울음, 구멍·찢어짐, 닫아도 벌레 유입, 틀 휨·모서리 벌어짐, 여닫을 때 걸림·뻑뻑함, 모헤어 눌림, 풍지판 빠짐.
- 알루미늄망: 흔하고 비용 부담이 적음. 오래 쓰면 부식·처짐, 간격 넓은 제품은 작은 벌레에 약함.
- 블랙스텐 24메쉬: 스테인리스 망이라 잘 늘어나거나 찢어지지 않음. 검은색이라 빛 번짐이 적어 바깥이 또렷함. 조망·내구성 균형형. 코팅 여부는 제품마다 다름.
- 블랙스텐 30메쉬: 24메쉬보다 촘촘해 작은 벌레 차단에 유리, 대신 통풍·조망이 줄어듦.
- 모노필라멘트: 낚싯줄 같은 한 가닥 섬유 망, 가볍고 유연함, 제품별 내구성 차이.
- 미세촘촘망: 일반 망보다 촘촘한 구조를 부르는 말. 소재는 제품마다 다르고 실 굵기·간격에 따라 통풍이 다름.
- 메쉬: 1인치(약 2.54cm) 안의 망 가닥 수. 같은 메쉬라도 가닥이 굵으면 구멍이 작아지고 바람이 덜 통함. 숫자만으로 성능을 단정하지 않음. 무조건 촘촘한 게 좋은 게 아니라 창 위치마다 나눠 고를 수 있음.
- 반려동물이 있으면 스테인리스 계열이 유리. 같은 촘촘함이면 회색보다 검은색이 바깥이 잘 보임.
- 모헤어: 창문과 방충망 틀 사이 틈을 막는 털. 샷시 모헤어(유리창 창짝)와 방충망 모헤어(방충망 틀)는 다른 작업. 샷시 필름(랩핑) 계획이 있으면 모헤어 먼저를 권함(단정하지 않음).
- 풍지판: 레일 끝 빈 공간을 막는 부품. 물구멍: 샷시 하단 배수구 — 절대 막지 않고 배수되는 전용 패치를 씀.
- 롤러: 닳거나 높이가 안 맞으면 뻑뻑하거나 레일에서 빠짐. 프레임: 휘면 새 망이 쏠리고 울며 밀착이 안 됨 — 망 씌우기 전에 휨부터 확인.
- 시공 순서: 실측 → 탈거 → 프레임 점검·청소(헌 망·고무 가스켓 제거) → 부속품 정비 → 새 망 장착(장력 고르게) → 마감(들뜸·울음·모서리) → 재설치 → 최종 점검(여닫이·밀착·틈새).
- PJ창: 손잡이를 돌려 바깥으로 밀어 여는 창. TT창: 안쪽으로 젖히거나 문처럼 여는 창. 여는 방향에 따라 방충망 위치·구조가 달라 실측 후 맞춤 제작.
- 롤방충망 확인: 창틀 가로·세로 실측, 설치 공간, 롤러 작동, 망 손상, 프레임 고정, 여닫을 때 간섭. 틀과 창틀 사이는 실리콘 마감.
- 실외기실 루버창에 방충망이 없으면 루버를 열 때 벌레 통로가 됨. 입주 전 빈집일 때 작업이 가장 수월하고, 샷시 코팅이 끝난 집은 흠집 안 나게 보양.
- 아이 있는 집 위험 3가지: 망 찢어짐, 망이 틀에서 빠짐, 틀 전체 이탈. 중간 보강바·잠금장치를 쓸 수 있음. 방충망은 추락을 막는 안전시설이 아님(아이·안전 내용을 쓰면 이 문장을 꼭 넣기).
- 셀프 교체: 작은 창 망 교체는 가능하나 고무 가스켓 장력 맞추기가 어렵고, 롤·PJ·TT창은 실측·제작이 필요. 고층에서 큰 창을 떼거나 바깥쪽 작업은 혼자 하지 않기.
- 관리: 부드러운 솔·스펀지로 먼지 털기, 세게 누르거나 밀지 않기, 레일 먼지 치우기, 롤러·모헤어·풍지판·물구멍 패치 점검. 교체 주기는 연수로 단정하지 않고 상태로 판단.`;

/* 📺 벽걸이TV — 드라이브 벽걸이티비_블로그자료_20261207/자동작성기_요약본(A형 시공 후기·B형 정보 글·상품 글 프롬프트 + TV설치·TV상품 원료 요약) */
const BA_TV_COMMON_RULES = ['아래 [벽걸이TV 기본 지식]은 이번 글에 맞는 2~4개 부분만 골라 쓰고, 문장은 새로 씁니다(그대로 베끼지 않음).',
  '다른 업체 글을 인용하지 않고, 키워드를 도배하지 않고, 같은 어미를 연달아 쓰지 않습니다.',
  '메모에 없는 숫자·고객 반응·경력은 만들지 않습니다. 경력 연수·A/S 기간 문구는 쓰지 않습니다.',
  "경험 문장(제가 직접 보고 한 일) 2개 이상 — 메모에 있는 것만."];
const BA_TV = [
  { k: 'site', n: '① 시공 후기(이전설치)', photo: true, titles: true,
    flow: '고객 고민·현장 → 정보표(이전 위치·TV 모델·무게·VESA·설치 방식) → 철거·운반 → 새집 벽·단자함 확인 → 설치 방식과 고른 이유 → 브라켓(재사용·교체 이유) → 선 정리 → 완료 모습 → 자주 묻는 질문 2개',
    len: '공백 제외 1,000~1,700자, 짧은 문장, 2~3줄마다 줄바꿈',
    heads: '소제목 5~7개(인용구로 넣을 짧은 문장, 질문형 2개 이상), 이모지 1개까지',
    title: "제목: 맨 앞 '대구 (구) 벽걸이티비 이전설치' + 단지명·인치·방식. 30~45자. 같은 낱말 두 번 금지.",
    first: '고객 고민으로 시작, 첫 3줄 안에 대표 키워드, 본문 전체 2~5번',
    end: '문의 안내는 맨 끝 1번 + [지도] 자리',
    tags: '8~12개',
    rules: ['출처 있는 숫자는 1~2개만, 출처와 함께.'],
    check: '점검표(위 규칙별 O/X — X가 있으면 고쳐서 다시 쓴 뒤 내기), 확인 필요 목록',
    form: `[현장]
이전 경로(옛집 → 새집 구·동·단지):
TV(제조사·모델·인치·무게·VESA):
고객 고민:
새집 벽(아트월·단자함 위치):
설치 방식·이유:
브라켓(재사용·교체·이유):
선 정리:
예상과 달랐던 점:` },
  { k: 'info', n: '② 정보·판단 기준', photo: false, titles: true, noPhone: true,
    flow: '결론(첫 1~2문장) → 판단 기준 ①②③ → 판단표 → 직접 확인할 것 / 업체가 볼 것 → 주의점 → 자주 묻는 질문 2~3개 → 요약',
    len: '공백 제외 1,500~2,500자',
    heads: '소제목 4~8개(질문형·번호형), 이모지 쓰지 않음, 표 1개 이상',
    title: "제목: 질문형 대표 키워드 맨 앞 + 쉼표나 ｜ + 부제(조건·기준·비교). 같은 낱말 두 번 금지.",
    first: '첫 1~2문장에 결론, 첫 3줄 안에 대표 키워드, 본문 전체 2~5번. 목표는 검색·AI 브리핑에 인용되는 글',
    end: '전화번호·홍보 문구 없이 마지막 줄에 업체 소개 1줄',
    tags: '6~10개(지역 1~2개)',
    rules: ['가격·작업 시간·시공 건수는 쓰지 않습니다.', '출처 있는 숫자만 (출처, 확인일)을 붙여 1~3개 쓰고, 본문 끝에 참고 자료 목록.', "안전을 단정하지 않습니다(예: '절대 안 떨어집니다' 금지)."],
    check: '점검표(위 규칙별 O/X — X가 있으면 고쳐서 다시 쓴 뒤 내기), 근거 목록, 확인 필요 목록',
    form: `[글 정보]
내 결론(1~2문장):
현장에서 본 것(2개 이상):
판단 기준(표로 넣을 것):
업체 소개 한 줄:` },
  { k: 'prod', n: '③ 상품 소개', photo: false, titles: true, noPhone: true,
    flow: '대가 표시(해당할 때) → 결론 → 고르는 기준 → 상품 정보표 → 써 본 경험·사진 → 좋은 점 → 아쉬운 점 → 맞는 집·안 맞는 집 → 직접 vs 업체 설치 → 링크 → 요약',
    len: '공백 제외 1,500~2,500자',
    heads: '소제목 4~7개(질문형 2개 이상), 이모지 쓰지 않음',
    title: '제목: 대표 키워드 맨 앞 + 부제. 대가가 있으면 [광고]를 붙인 후보를 1개 이상 포함.',
    first: '첫 3줄 안에 대표 키워드와 결론, 본문 전체 2~5번',
    end: '전화번호 없음(내 시공 상품이면 예약 링크 자리 + 보낼 사진 안내) → 마지막 줄 업체 소개 1줄',
    tags: '6~10개, 대가가 있으면 #광고 포함',
    rules: ["대가 표시는 모든 채널 본문 첫 줄에 굵게: 수수료 '이 포스팅은 네이버 쇼핑 커넥트 활동으로, 판매 시 소정의 수수료를 지급받습니다.' / 무료 제공 '○○로부터 상품을 무료로 제공받아 작성했습니다.' / 내 상품 '제가 직접 시공·판매하는 상품입니다.' 애매한 문구 금지, 대가 없음일 때만 생략.",
      "상품 정보표에서 모르는 칸은 '상세페이지 확인'. 숫자를 만들지 않고, 가격에는 (작성일 기준)을 붙입니다.",
      "'써 보니'(내 경험)와 '상세페이지 기준'(판매처 정보)을 구분해 쓰고, 아쉬운 점을 1개 이상 씁니다.",
      "링크 자리는 [링크 n: 상품명]으로 1~3개, 그 위에 '가격·재고는 링크에서 확인해 주세요' 한 줄.",
      "과장(최고·1위·완벽·절대 안 떨어짐)과 안전 단정을 쓰지 않습니다."],
    know2: `- 브라켓: VESA 지원 범위, 허용 하중 > TV 실제 무게(인치 말고 무게), 나사(M6·M8) 구성, 내 벽용 앙카 포함 여부, 제조사 전용 브라켓 여부. 고정형=밀착·각도 조절 없음 / 틸트형=위아래 / 관절형=당김·회전, 벽 고정력 중요 / 천장형=상가.
- 무타공 자재: 단자함 크기·깊이·구조와 맞아야 함, 보통 시공 상품으로 연결.
- TV 스탠드: 이동형·벽밀착형, VESA·하중·높이 조절·받침 넓이. 전월세·단자함 없는 집에 맞음, 아이 있으면 넘어짐 방지.
- 셋톱 거치대: 기기 크기, 열, 꺼내기 쉬움 / IR 리모컨·와이파이 주의.
- 몰딩: 벽 색, 선 굵기·개수에 맞는 폭, 양면테이프형은 벽지에서 떨어질 수 있음.
- HDMI: 4K120·8K는 울트라 하이 스피드 인증 라벨, 길이 여유 조금, 벽걸이는 얇은·ㄱ자 커넥터가 유리.
- 멀티탭: KC 인증, 허용 용량, 개별 스위치. 사운드바 거치대: TV 브라켓 연결형/벽 고정형, 무게·길이·화면 안 가리는 간격.
- 도구: 수평계, 벽 탐지기, 벽별 앙카, 대형은 2명 이상.
- 직접 설치 OK: 작은 TV, 콘크리트, 일반 타공 고정형, TV 뒤 정리만. 업체 권장: 대형·OLED, 석고보드·타일·대리석, 무타공·관절형·매립·천장형, 선매립·하단 커버.
- 대가 표시(공정위 추천·보증 심사지침, 2026-06-01 시행): 제목 또는 글 첫 부분, 본문보다 눈에 띄게. 댓글·더보기·본문 중간은 안 됨. '정보/홍보성 글', '체험 후기', '체험단', 브랜드 해시태그만으로는 표시로 인정 안 됨.
- 노출: 직접 찍은 사진+설명, 장점만 쓰지 않기, 링크 1~3개, 상품 글 몰아 올리지 않기. 외부 링크보다 쇼핑 커넥트·스마트스토어 우선(경험담, 공식 발표 없음).`,
    check: '점검표(위 규칙별 O/X — X가 있으면 고쳐서 다시 쓴 뒤 내기), 발행 전 확인(미리보기에서 대가 문구가 맨 위인지), 확인 필요 목록',
    form: `[상품 정보]
종류(단일 / 비교 / 내 시공 상품):
상품명:
링크(종류·주소):
대가(쇼핑커넥트 수수료 / 무료 제공 / 할인 / 내 상품 / 없음):
상세페이지 규격(VESA·하중·인치·구성품):
가격(작성일 기준):
써 본 경험:
좋은 점:
아쉬운 점:
맞는 집·안 맞는 집:
업체 소개 한 줄:` },
];
const BA_TV_KNOW = `- 이전설치 순서: 상태 확인·사진 → 전원·케이블 분리 → 철거(나사·리모컨·스탠드 다리 한 봉투) → 포장·운반 → 새집 벽·단자함 확인 → 재설치·수평 → 선 정리 → 최종 점검.
- 운반: 원래 포장재 권장, 큰 TV는 2명 이상, 세워서(눕히거나 기울이지 않음), 화면 누르지 않기(출처: LG전자 TV 설명서).
- 일정: 새집 도배·공사·입주청소가 끝난 뒤 설치, 엘리베이터 예약 확인. 옛집에서 무타공이었어도 새집은 처음부터 다시 판단.
- 무타공: 아트월 TV용 단자함 안쪽에 전용 자재 고정 → 거치대 → 브라켓 → TV. 확인: 단자함 위치·높이, 안쪽 구조·흔들림, 크기·깊이, TV 실제 무게, 자재·브라켓 허용 하중, VESA, 원하는 높이. 단자함이 아래쪽이면 장비가 TV 밑으로 보임 → 하단 커버.
- 벽 종류: 콘크리트=전용 앙카, 철근·배관 피함 / 석고보드=보강재 위치 또는 허용 하중 맞는 전용 앙카 / ALC=전용 앙카 / 벽돌=줄눈 말고 벽돌 / 타일·대리석=바탕 벽 확인, 깨짐 주의 / MDF·시트지=겉판 말고 바탕 벽까지. 콘센트·스위치 위아래 줄은 배선 가능성 → 탐지기.
- 브라켓: 고정형(가장 밀착) / 틸트형(위아래) / 관절형(당기고 회전, 벽 고정력 중요, 선 여유) / 천장형(상가). 재사용 판단: VESA, 허용 무게 vs TV 실제 무게, 나사, 휨·체결부·관절 상태, 새집 호환 — 인치만 보고 판단 금지. 일부 모델은 제조사 전용(밀착형) 브라켓만 맞음.
- 높이·거리: 화면 중심 ≈ 앉은 눈높이. 권장 시청 거리 = TV 크기(cm)×1.2 — 55형 1.7m, 65형 2.0m, 75형 2.3m, 85형 2.6m, 98형 3.0m(출처: 삼성전자 TV 구매 가이드).
- 선 정리: 셋톱·공유기·멀티탭은 TV 뒤에 나눠 배치, 열 빠질 틈, 교체 쉽게. 방법: TV 뒤 정리 / 선매립(벽 속 배관 있을 때) / 몰딩. 주의: IR 리모컨 셋톱은 숨기면 안 될 수 있음, 공유기는 금속 브라켓 뒤면 와이파이 약해짐, 4K120·8K는 울트라 하이 스피드 HDMI.
- 대형·OLED: 무게, 허용 하중, 반입 동선(엘리베이터·현관·포장 상자 크기), 2명 이상. OLED는 위쪽이 얇고 아래에 부품이 몰린 모델이 있음 → 화면 누르지 않기, 기기 배치 맞춤.
- 타공 vs 무타공: 무타공은 새 구멍이 없지만 위치는 단자함에 따름 / 타공은 위치가 자유롭지만 벽에 맞는 고정이 필요. 무조건 좋은 쪽은 없음.
- 옛집 복구: 브라켓·앙카 제거, 타일·대리석은 완전 복구가 어려움, 전월세는 원상복구를 미리 상의.
- 상가 천장형: 천장 지지 구조 확인, 기름 증기가 닿는 곳에는 설치 금지(출처: LG전자 설명서).
- 완료 점검: 수평, 고정, 화면·연결 기기, 선 당김, 관절 움직임, 완료 사진. 안내: 관절형은 양손으로 천천히, 매달리지 않기.
- 상담 준비: TV 모델명, 지금 설치 사진, 브라켓 사진, 새집 아트월 전체, 단자함 근접 사진, 이사 날짜·지역, 엘리베이터·공사 일정, 추가 기기, 원하는 높이.`;

const BA_PRESETS = [
  { id: 'screen', test: /방충망/, icon: '🪟', name: '방충망', types: BA_SCR, know: BA_SCR_KNOW,
    len: '공백 제외 900~1,500자(방충망 상위 글 기준 — 길이보다 과정·구체 내용)',
    common: ['함께 고민한 다른 방법(대안)과 최종 선택 이유를 씁니다(메모에 없으면 \'(확인 필요)\').',
      "제목 맨 앞은 지역+작업 키워드, 뒤에는 단지명·망 소재·창 종류처럼 그 현장만의 정보. 제목에 같은 낱말 두 번 금지('방충망'은 한 번만).",
      '실제로 들은 고객 말이 메모에 없으면 따옴표 인용을 쓰지 않습니다.',
      '아래 [방충망 기본 지식] 범위 안에서만 설명하고, 제품명·가격·시간은 메모에 있을 때만 씁니다.'],
    help: '고른 종류의 글 뼈대와 방충망 기본 지식(망 종류·메쉬·모헤어·롤방충망·안전)이 요청문에 들어갑니다. 사진 없이 쓰면 사진 자리를 AI 그림으로 채워 임시저장해요(나중에 실제 사진으로 교체). ⑥ 상품 소개는 📋 양식을 넣고 채우세요. 지난 글 제목도 같이 넘겨 같은 틀이 반복되지 않게 합니다.' },
  { id: 'tv', test: /tv|티비|티브이|벽걸이/i, icon: '📺', name: '벽걸이TV', types: BA_TV, know: BA_TV_KNOW,
    common: BA_TV_COMMON_RULES,
    help: '고른 종류의 글 뼈대와 벽걸이TV 기본 지식(이전설치·무타공·벽 종류·브라켓·선 정리)이 요청문에 들어갑니다. 사진 없이 쓰면 사진 자리를 AI 그림으로 채워 임시저장해요(나중에 실제 사진으로 교체). 📋 양식을 넣고 채우면 그 값만 사실로 씁니다. 제목 후보 3개와 점검표도 같이 받습니다.' },
];
/* 사장님 필수 규칙(12-08): 글 중간이나 끝에 고객 후기 1~2줄, 마지막에 Q&A 2개 — 모든 시공 블로그 글(정보·조회수형 제외) */
const BA_MUST = `[꼭 넣을 것 — 모든 글]
- 고객 후기(필수): 글 중간이나 끝에 고객 후기 1~2줄. 메모의 '고객 반응·고객이 한 말'에 있는 말만 그대로 씁니다(말을 바꾸거나 지어내지 않음). 메모에 없으면 그 자리에 '[고객 후기: 들은 말 1~2줄 넣기]'를 그대로 남깁니다(사장님이 채움).
- Q&A(필수): 글 마지막 부분에 '## 자주 묻는 질문' 소제목을 두고 'Q. 질문' 줄과 'A. 답' 줄로 2개. 고객이 실제로 물을 만한 질문으로, 답은 이 글과 기본 지식 범위 안에서만. 그 뒤에는 관련 글·문의 안내·업체 소개 한 줄만 둡니다.
`;
const baFlow = (f) => f.replace(/\s*→\s*자주 묻는 질문\s*[0-9~]+개/g, '');
const baPreset = (cfg) => BA_PRESETS.find((p) => p.test.test(cfg.type || '')) || null;
const baType = (pre, sk) => (pre ? pre.types.find((x) => x.k === sk) || pre.types[0] : null);
function baPresetBlock(pre, t, d) {
  const lines = [...pre.common, ...(t.rules || [])];
  if (t.form) lines.push("메모의 [양식] 칸에 적힌 값만 사실로 씁니다. 빈 칸은 지어내지 말고 '(확인 필요)'로 둡니다.");
  if (t.noPhone) lines.push('이 글 종류는 전화번호를 넣지 않습니다([기본 정보]의 문의 안내 문구도 쓰지 않음).');
  return `
[${pre.icon} ${pre.name} 글 — 이번 글 종류: ${t.n}]
- 뼈대(네이버 글 흐름): ${baFlow(t.flow)} → 고객 후기 1~2줄(중간이나 끝) → Q&A 2개
- 위 순서는 뼈대일 뿐입니다. 소제목 문구·첫 문장·문단 순서는 이번 사진과 메모에 맞게 바꿉니다.${d.past && d.past.length ? `\n- 지난 글 제목: ${d.past.join(' / ')} — 이 글들과 같은 첫 문장·같은 소제목을 쓰지 않습니다(같은 틀에 지역명만 바꾼 글은 네이버가 저품질로 봄).` : ''}
${lines.map((x) => '- ' + x).join('\n')}

[${pre.name} 기본 지식]
${pre.know}
${t.know2 ? `\n[${t.n} 참고 지식]\n${t.know2}\n` : ''}`;
}

async function baCfg() {
  const c = await getSetting('blogAuto', {});
  return { biz: '', type: '', region: '', cat: '', goal: '홈판·검색·AI브리핑 노출 → 문의 전화', tone: '친근', contact: '', avoid: '', bloggerId: '', chans: ['naver', 'tistory', 'blogger'], ...c };
}

/* 사람이 쓴 것 같은 글 요청문 — 업종이 무엇이든 [업종]·[지역]만 바뀐다 */
function baPrompt(cfg, d, rules) {
  if (d.kind === 'info') return baPromptInfo(cfg, d, rules); // 정보·조회수형(애드센스·애드포스트)
  const chans = BA_CH.filter(([k]) => d.chans.includes(k));
  const pre = baPreset(cfg), scr = baType(pre, d.sk);
  const photoRule = d.n ? `사진 자리 [사진1]~[사진${d.n}]을 모두 쓰고, 사진마다 바로 아래 1~2문장으로 사진에 실제로 보이는 것만 설명.` : d.aiAuto ? baAiPhotoRule() : `첨부 사진이 없으니 사장님이 찍어 넣을 자리를 [사진 제안: 찍을 장면] 형식으로 5~8개 넣기.`;
  const subPhoto = !d.n && d.aiAuto ? ` 사진 번호는 네이버와 같은 [사진1]~[사진${BA_AI_SLOTS}] 중에서 골라 씁니다(같은 AI 그림을 씀).` : '';
  const one = (k) => ({
    naver: `===네이버===
- ${scr?.len || pre?.len || '1,500~2,500자'}. ${scr?.heads || '소제목 3~5개(짧은 문장형)'}. ${photoRule}
- ${scr?.title || '제목: 맨 앞에 대표 키워드 → 지역 → 구체 상황(무엇을·왜). 25~35자. 과장(최고·완벽·무조건) 금지.'}${scr?.titles ? `\n- '제목:'에는 가장 좋은 제목 하나를 쓰고, 바로 다음 줄에 '제목 후보: 후보1 / 후보2 / 후보3'(위 제목 포함 3개, 후보 사이는 ' / ', 한 줄)을 씁니다.` : ''}
- ${scr?.first ? scr.first + '.' : '첫 2~3줄은 검색 결과 미리보기에 보일 수 있으니, 무엇을 어떻게 해결했는지 한눈에 알 수 있게 쓰고 그 안에 대표 키워드를 한 번. 본문 전체에는 2~5번만(억지로 반복하지 않기).'}
- 흐름: ${scr ? `위 [${pre.icon} ${pre.name} 글]의 뼈대(${scr.n})` : '이런 문제로 연락받음 → 현장에서 본 것 → 이렇게 해결함(순서대로, 왜 그렇게 했는지) → 끝난 모습 → 비슷한 상황인 분께 한마디'} → 고객 후기 1~2줄(중간이나 끝) → Q&A 2개 → ${scr?.end || '[관련 글] 자리 → 문의 안내 1번'}.
- 줄바꿈(모바일 가독성): 한 줄에 한 문장, 2~3문장마다 빈 줄 하나. 소제목은 '## '로 시작.
- 강조: 소제목 하나에 핵심 문장 1개만 **굵게**. 꼭 알아둘 팁·주의 한두 곳은 줄 맨 앞에 '💡 ' 또는 '⚠️ '를 붙인 한 줄로(앱이 색 상자로 바꿈).
- 마지막 줄에 '태그:' 뒤에 # 태그 ${scr?.tags || '8~12개(대표 키워드 1개 + 세부·지역·질문형 키워드)'}.`,
    tistory: `===티스토리===
- 구글 검색용 정보형 글. 2,000~3,000자. 첫 문단 2~3줄에 결론(무엇이 문제였고 어떻게 해결했는지).
- 소제목은 '## '로 4~6개. 비교나 정리가 필요한 곳에 표 1개(마크다운 표). 고객 후기 1~2줄(아래 [꼭 넣을 것])과 끝에 Q&A 2개.
- 사진 자리 [사진n]은 필요한 곳에만 4~8개.${subPhoto}
- 제목 바로 다음 줄에 '검색 설명: …'(대표 키워드가 들어간 120자 이내, 무엇을 알 수 있는지), 그다음 줄에 '주소: …'(영문 소문자·숫자·하이픈 3~6단어, 예: window-screen-replacement-suseong).
- 마지막 줄 '태그:' 뒤에 쉼표로 5~8개.`,
    blogger: `===구글===
- 티스토리와 같은 정보형이지만 1,500~2,500자로 짧게, 내용은 겹치지 않게 다른 각도(예: 고르는 법·주의할 점 중심)로.
- 소제목은 '## '로 3~5개. 사진 자리 [사진n] 3~6개.${subPhoto} 고객 후기 1~2줄과 끝에 Q&A 2개.
- 제목 바로 다음 줄에 '검색 설명: …'(120자 이내), 그다음 줄에 '주소: …'(영문 슬러그).
- 마지막 줄 '태그:' 뒤에 쉼표로 5개 안팎.`,
  }[k]);
  return `당신은 [${cfg.type || '업종'}] 일을 직접 하는 사장님의 블로그 글을 대신 써 주는 사람입니다. 네이버 블로그 상위노출 구조를 알지만, 글은 광고 문구가 아니라 현장에서 일한 사람이 쓴 일지처럼 써야 합니다.

[기본 정보]
- 업종: ${cfg.type || '(확인 필요)'} (블로그 1개 = 이 주제 1개)
- 업체명: ${cfg.biz || '(넣지 않음)'} / 지역: ${d.region || cfg.region || '(확인 필요)'}
- 네이버 카테고리: ${cfg.cat || '(확인 필요)'} / 목표: ${cfg.goal}
- 대표 키워드: ${d.kw || '(사진과 메모를 보고 [지역]+[작업] 모양으로 하나 정해 첫 줄에 알려 주세요)'}
- 오늘 작업 메모: ${d.memo || '(없음 — 사진만 보고 쓰기)'}
- 첨부한 사진: ${d.n ? `${d.n}장 (찍은 순서 = [사진1]~[사진${d.n}])` : d.aiAuto ? `없음 → [사진1]~[사진${BA_AI_SLOTS}]은 앱이 AI 그림으로 채워 임시저장하고, 사장님이 나중에 실제 사진으로 바꿉니다. 사진 대신 메모와 기본 지식으로 쓰고, 그림을 보고 현장 사실을 지어내지 않습니다.` : '0장'}${d.ai && d.ai.length ? `\n- [사진${d.ai.join('], [사진')}]은 AI로 만든 참고 그림입니다. 현장 사진처럼 쓰지 말고 설명 끝에 '(AI 생성 이미지)'를 붙입니다.` : ''}
- 말투: ${cfg.tone === '전문' ? '차분하고 믿음 가는 전문가 말투(존댓말)' : '옆집 사장님처럼 편안한 존댓말, 가끔 짧은 혼잣말'}
${cfg.contact ? `- 문의 안내 문구: ${cfg.contact}\n` : ''}${cfg.avoid ? `- 쓰지 말 것: ${cfg.avoid}\n` : ''}${scr ? baPresetBlock(pre, scr, d) : ''}
${BA_MUST}
[사람이 쓴 글처럼 — 꼭 지킬 것]
1. 사진을 먼저 하나씩 자세히 보고, 사진에 보이는 것(자재·상태·전후 차이·현장 모습)만 사실로 씁니다. 보이지 않는 치수·가격·시간·고객 반응은 지어내지 말고 꼭 필요하면 '(확인 필요)'로 둡니다.
2. 1인칭 사장님 시점. "제가 가서 보니", "솔직히 이 부분은" 처럼 실제로 일한 사람의 판단과 이유를 넣습니다.
3. 문장 길이를 섞습니다(짧은 문장·긴 문장). 같은 말로 시작하는 문장을 연달아 쓰지 않습니다.
4. 쓰지 않을 표현: "~에 대해 알아보겠습니다", "결론적으로", "다양한", "효과적인", "완벽한", "최고의", "~하는 것이 중요합니다", 느낌표 남발, 이모지 2개 넘게, 모든 문단 끝 요약.
5. 목록·번호는 꼭 필요한 곳(순서·체크리스트)에만. 대부분은 말하듯 이어지는 문단으로.
6. 고객 이름·전화·동·호수·차량 번호 등 개인정보는 쓰지 않습니다(사진에 보여도).
7. 업종이 달라도 같은 원칙: 문제 → 원인 → 해결 과정 → 결과 → 비슷한 분께 조언.

[검색에 유리하게 — 내용이 먼저, 형식은 그다음]
8. 독자의 고민을 해결하는 글: 이 글을 읽은 사람이 '그래서 나는 뭘 하면 되는지'를 알 수 있게 씁니다(점검 순서·고르는 기준·주의할 점 중 하나 이상).
9. 비슷한 글보다 한 가지는 더 구체적으로: 현장에서 일한 사람만 아는 디테일(왜 이 자재·방법을 골랐는지, 하기 전에 확인할 것, 흔한 실수)을 1개 이상 넣습니다. 단, 사진·메모에 근거가 없는 수치는 쓰지 않습니다.
10. 시각 자료: 비교·순서·체크가 있는 곳에 표나 체크리스트 1개, 전후 비교는 [사진n] 두 장을 나란히 이어서.
11. 모바일에서 읽기 쉽게: 한 문단 2~4줄, 소제목 사이 문단 2~3개.
12. 키워드는 넓은 말 대신 구체적인 말로: '방충망'보다 '[지역] [작업] [상황]'처럼 고객이 실제로 검색할 문장에 가깝게.
13. 관련 글 연결: 문의 안내 바로 앞에 '[관련 글: 주제]'를 1~2개 넣습니다(사장님이 내 블로그 이전 글 링크로 바꿈). 없는 글 주소를 지어내지 않습니다.

${baRuleText(rules, d.chans)}
[채널별 형식 — 아래 구분선 그대로, 이 순서로만 답하세요]
${chans.map(([k]) => one(k)).join('\n\n')}

각 구분선 다음 줄은 '제목: …'으로 시작하고, 그다음 줄부터 본문입니다. 설명이나 인사말은 쓰지 마세요.${!d.n && d.aiAuto ? '\n' + baAiPicBlock() : ''}${scr?.check ? `
맨 마지막에 '===점검===' 구분선을 넣고 그 아래에 ${scr.check}를 씁니다(앱이 따로 보여 주고 글에는 넣지 않음).` : ''}`;
}

/* Claude 답 → 채널별 {title, body, tags} */
function baParse(text) {
  const out = {}, t = String(text || '').replace(/\r/g, '');
  const re = /===\s*(네이버|티스토리|구글|점검|그림)\s*===/g; const marks = []; let m;
  while ((m = re.exec(t))) marks.push({ k: { 네이버: 'naver', 티스토리: 'tistory', 구글: 'blogger', 점검: 'check', 그림: 'pics' }[m[1]], at: m.index, end: re.lastIndex });
  if (!marks.length || marks.every((x) => x.k === 'check' || x.k === 'pics')) marks.unshift({ k: 'naver', at: 0, end: 0 });
  marks.forEach((mk, i) => {
    let s = t.slice(mk.end, i + 1 < marks.length ? marks[i + 1].at : t.length).trim();
    if (mk.k === 'check') { out.check = { body: s }; return; } // 점검표·확인 필요 — 글에는 안 넣고 따로 보여 줌
    if (mk.k === 'pics') { out.pics = { body: s, list: baPicList(s) }; return; } // 사진 자리별 AI 그림 영어 설명 — 글에는 안 넣음
    let title = ''; const tm = s.match(/^\s*(?:\*\*)?제목\s*[:：]\s*(.+)$/m);
    if (tm) { title = tm[1].replace(/\*\*/g, '').trim(); s = s.replace(tm[0], '').trim(); }
    let alts = []; const am = s.match(/^\s*(?:\*\*)?제목\s*후보\s*[:：]\s*(.+)$/m);
    if (am) { alts = am[1].replace(/\*\*/g, '').split(/\s+\/\s+/).map((x) => x.replace(/^\s*\d+[.)]\s*/, '').replace(/\s*\(\s*\d+\s*자[^)]*\)\s*$/, '').trim()).filter(Boolean); s = s.replace(am[0], '').trim(); if (!title) title = alts[0] || ''; }
    let tags = ''; const gm = s.match(/^\s*(?:\*\*)?태그\s*[:：]\s*(.+)$/m);
    if (gm) { tags = gm[1].replace(/\*\*/g, '').trim(); s = s.replace(gm[0], '').trim(); }
    let desc = ''; const dm = s.match(/^\s*(?:\*\*)?검색\s*설명\s*[:：]\s*(.+)$/m);
    if (dm) { desc = dm[1].replace(/\*\*/g, '').trim(); s = s.replace(dm[0], '').trim(); }
    let slug = ''; const um = s.match(/^\s*(?:\*\*)?주소\s*[:：]\s*(.+)$/m);
    if (um) { slug = um[1].replace(/\*\*|`/g, '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, ''); s = s.replace(um[0], '').trim(); }
    let img = ''; const im = s.match(/^\s*(?:\*\*)?대표\s*그림(?:\s*\(영문\))?\s*[:：]\s*(.+)$/m);
    if (im) { img = im[1].replace(/\*\*/g, '').trim(); s = s.replace(im[0], '').trim(); }
    out[mk.k] = { title, alts, body: s.replace(/^본문\s*[:：]\s*/m, ''), tags, desc, slug, img };
  });
  return out;
}
// 마크다운 본문 → 간단한 HTML(구글 블로그용). 사진 자리는 눈에 띄게 남긴다
function baHtml(body) {
  const e = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const lines = body.split('\n'); let h = '', inTbl = false;
  for (const l of lines) {
    if (/^\|/.test(l)) { if (/^\|\s*-/.test(l)) continue; const cells = l.split('|').slice(1, -1).map((x) => `<td>${e(x.trim())}</td>`).join(''); if (!inTbl) { h += '<table border="1" style="border-collapse:collapse">'; inTbl = true; } h += `<tr>${cells}</tr>`; continue; }
    if (inTbl) { h += '</table>'; inTbl = false; }
    if (/^##\s+/.test(l)) h += `<h2>${e(l.replace(/^##\s+/, ''))}</h2>`;
    else if (/^\[사진\s*\d+\]/.test(l.trim())) h += `<p style="color:#888">${e(l.trim())} (사진은 구글 블로그 편집 화면에서 넣어 주세요)</p>`;
    else if (l.trim()) h += `<p>${e(l)}</p>`;
  }
  if (inTbl) h += '</table>';
  return h;
}

async function viewBlogAuto() {
  setTitle('블로그 자동 작성', '#/');
  if (!$('#baAns')) view().innerHTML = '<div class="card muted">불러오는 중…</div>';
  const cfg = await baCfg(), mc = await mktCfg(), rules = await baRules();
  const drafts = await getSetting('blogDrafts', []);
  const cur = drafts.find((x) => x.id === sessionStorage.getItem('baCur')) || null;
  const photos = cur ? (await DB.by('photos', 'jobId', cur.id)).sort((a, b) => (a.order || 0) - (b.order || 0)) : [];
  if (!/^#\/blogauto/.test(location.hash)) return; // 느려서 기다리는 동안 다른 화면으로 갔으면 덮지 않는다
  const urls = photos.map((p) => URL.createObjectURL(p.blob));
  const needSet = !cfg.type, pre = baPreset(cfg);
  view().innerHTML = `
    <style>
      #baKind .chip, #baCh .chip, #baScr .chip, #plPer .chip, #plList .chip, #bcTone .chip, #auMode .chip { border-width: 2px; }
      #baCh .chip.on, #baScr .chip.on, #plPer .chip.on, #plList .chip.on, #bcTone .chip.on, #auMode .chip.on { background: #FFC83D !important; color: #1A1300 !important; border-color: #C98A00 !important; font-weight: 800; box-shadow: 0 2px 8px rgba(201,138,0,.35); }
      #baKind .chip.on[data-k="case"] { background: #2F9E44 !important; border-color: #2B8A3E !important; color: #fff !important; font-weight: 800; box-shadow: 0 2px 8px rgba(47,158,68,.4); }
      #baKind .chip.on[data-k="info"] { background: #1C7ED6 !important; border-color: #1864AB !important; color: #fff !important; font-weight: 800; box-shadow: 0 2px 8px rgba(28,126,214,.4); }
      #baKind .chip.on::before, #baCh .chip.on::before, #baScr .chip.on::before, #plPer .chip.on::before, #plList .chip.on::before, #bcTone .chip.on::before, #auMode .chip.on::before { content: '✓ '; }
    </style>
    <details class="card" id="baPlanCard"${sessionStorage.getItem('baPlanOpen') ? ' open' : ''}><summary><b>📅 오늘 발행 (편수·방식 고르기)</b></summary><div id="baPlan" style="margin-top:6px"></div></details>
    ${needSet ? '<div class="card warnbox">먼저 아래 ⚙️ 기본 정보(업종·지역)를 넣고 저장하세요. 어떤 업종이든 이 칸만 바꾸면 됩니다.</div>' : ''}
    <div class="card"><label style="margin-top:0">글 종류</label><div class="chips" id="baKind">${[['case', '🛠 시공 후기(실제 사진)'], ['info', '📈 정보·조회수형(애드센스·애드포스트)']].map(([k, n]) => `<button class="chip${(cur?.kind || cfg.kind || 'case') === k ? ' on' : ''}" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="muted" style="font-size:12px">정보·조회수형은 경험을 지어내지 않는 정보 글 규칙과 광고 정책(클릭 유도 금지 등)이 요청문에 들어갑니다. 시공 블로그와 다른 주제면 블로그(또는 카테고리)를 따로 쓰는 게 좋습니다.</div></div>
    <div class="card" id="baAutoCard" style="border:2px solid #1C7ED6;${(cur?.kind || cfg.kind) === 'info' ? '' : 'display:none'}"><h2>⚡ 정보형 완전 자동 (사진 없이 → 구글 블로그)</h2><div id="baAuto"></div></div>
    ${pre ? `<div class="card" id="baScrCard" style="${(cur?.kind || cfg.kind) === 'info' ? 'display:none' : ''}"><label style="margin-top:0">${pre.icon} ${pre.name} 글 종류</label><div class="chips" id="baScr">${pre.types.map((t) => `<button class="chip${baType(pre, cur?.sk).k === t.k ? ' on' : ''}" data-k="${t.k}">${t.n}</button>`).join('')}</div>
      <div class="muted" style="font-size:12px">${pre.help}</div>
      <button class="btn small" id="baForm" type="button" style="margin-top:6px;display:none">📋 이 글 종류 메모 양식 넣기</button></div>` : ''}
    <div class="card"><h2>① 사진 넣기</h2>
      <div class="muted" style="font-size:13px">찍은 순서대로 넣으세요(=[사진1], [사진2] …). 사진만 넣어도 됩니다.</div>
      ${!photos.length && baAiOn(cfg) ? '<div class="okbox" style="font-weight:400;font-size:13px;margin-top:6px">📷 사진 기본: AI 그림 — 사진을 안 넣으면 글을 받은 뒤 사진 자리마다 AI 그림이 자동으로 들어가 이 글에 임시저장됩니다. 나중에 사진마다 [바꾸기]로 실제 사진을 넣으세요. (⚙️ 기본 정보에서 끌 수 있음)</div>' : ''}
      <input id="baFiles" type="file" accept="image/*" multiple style="margin-top:6px">
      <input id="baRep" type="file" accept="image/*" style="display:none">
      ${photos.length ? `<div class="photos" style="margin-top:8px">${photos.map((p, i) => `<div class="photo"><img src="${urls[i]}" alt=""><span>사진${i + 1}${p.kind === 'AI 생성' ? ' · AI' : ''}</span><button class="btn small" type="button" data-rep="${p.id}" style="position:absolute;left:4px;right:4px;bottom:4px;width:auto;font-size:11px;padding:4px 2px;min-height:0;opacity:.93">${p.kind === 'AI 생성' ? '📷 실제 사진으로' : '바꾸기'}</button></div>`).join('')}</div>
        ${photos.some((p) => p.kind === 'AI 생성') ? `<div class="muted" style="font-size:12px;margin-top:4px">AI 그림 ${photos.filter((p) => p.kind === 'AI 생성').length}장 — 실제 사진으로 바꾸면 번호([사진n])는 그대로입니다. 바꾼 뒤 본문의 '(AI 생성 이미지)' 설명도 실제 내용으로 고치세요.</div>` : ''}` : ''}
      <details style="margin-top:8px"><summary><b>🎨 AI 그림 만들기 (클라우드플레어)</b></summary><div id="baAi"></div></details>
      <label for="baMemo">짧은 메모 (선택)</label><textarea id="baMemo" rows="3" placeholder="${esc(pre?.id === 'tv' ? '예: 범어동 아파트로 이사, 65인치 무타공, 단자함이 아래쪽이라 하단 커버' : '예: 20년 된 아파트, 방충망 삭아서 교체, 미세방충망으로')}">${esc(cur?.memo || '')}</textarea>
      <div class="grid2"><div><label for="baKw">대표 키워드 (선택)</label><input id="baKw" value="${esc(cur?.kw || '')}" placeholder="${pre?.id === 'tv' ? '예: 수성구 벽걸이티비 이전설치' : '예: 수성구 방충망 교체'}"></div><div><label for="baReg">지역 (이번 글)</label><input id="baReg" value="${esc(cur?.region || cfg.region)}"></div></div>
      <label>올릴 곳</label><div class="chips" id="baCh">${BA_CH.map(([k, n]) => `<button class="chip${(cur?.chans || cfg.chans).includes(k) ? ' on' : ''}" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="grid2" style="margin-top:8px"><button class="btn" id="baNew" type="button">🆕 새 글</button><button class="btn" id="baShare" type="button" ${photos.length ? '' : 'disabled'}>📤 사진 보내기</button></div>
      ${photos.length ? `<button class="btn block" id="baGif" type="button" style="margin-top:6px">🎞 움짤(GIF) 만들기 (사진 ${photos.length}장)</button><div id="baGifOut"></div>` : ''}</div>
    <div class="card"><h2>② 내 Claude로 글 쓰기</h2>
      <div class="muted" style="font-size:13px"><b>🤖 바로 쓰기</b>를 누르면 끝입니다(사진도 같이 보냄). 집 PC가 꺼져 있을 때만 예전 방식: 요청문을 복사해 claude.ai에 사진과 함께 보내고, 받은 답을 ③에 붙여넣기.</div>
      <button class="btn primary block" id="baClaude" type="button" style="margin-top:8px">🤖 클로드로 바로 쓰기 (집 PC · 내 계정)</button>
      <div id="baClaudeSt" class="muted" style="font-size:13px;margin-top:4px">위 내용만 채우고 누르면 요청문과 사진을 집 PC 클로드가 받아 글을 써서 ③에 넣고 채널별로 나눠 줍니다.</div>
      <button class="btn block" id="baGo" type="button" style="margin-top:8px">🟠 (예전 방식) 요청문 복사하고 claude.ai 열기</button>
      <details style="margin-top:6px"><summary class="muted">요청문 보기</summary><pre id="baPv" style="white-space:pre-wrap;font-size:12px;max-height:240px;overflow:auto"></pre></details></div>
    <div class="card"><h2>③ Claude 답 붙여넣기</h2>
      <textarea id="baAns" rows="6" placeholder="===네이버=== 로 시작하는 답 전체">${esc(cur?.answer || '')}</textarea>
      <button class="btn block" id="baParse" type="button" style="margin-top:6px">채널별로 나누기</button></div>
    <div id="baOut"></div>
    ${cur ? '<div class="card"><h2>📈 발행 기록·조회수</h2><div id="baPub"></div></div>' : ''}
    <div class="muted" style="font-size:12px;margin:4px 2px">📋 검색 정책 규칙: ${esc(rules ? rules.updated : '불러오지 못함')} 기준${rules && rules.status ? ' · ' + esc(rules.status.slice(0, 40)) : ''} (매주 월요일 검토 후 자동 반영)</div>
    <details class="card"${needSet ? ' open' : ''}><summary><b>⚙️ 기본 정보 (모든 글에 공통)</b></summary>
      <div class="grid2" style="margin-top:6px"><div><label for="bcType">업종 (블로그 주제 1개)</label><input id="bcType" value="${esc(cfg.type)}" placeholder="예: 방충망 시공"></div><div><label for="bcRegion">기본 지역</label><input id="bcRegion" value="${esc(cfg.region)}" placeholder="예: 대구 수성구"></div>
        <div><label for="bcBiz">업체명</label><input id="bcBiz" value="${esc(cfg.biz)}"></div><div><label for="bcCat">네이버 카테고리</label><input id="bcCat" value="${esc(cfg.cat)}" placeholder="예: 홈케어(생활·인테리어)"></div></div>
      <label for="bcInfo">정보·조회수형 블로그 주제 (선택)</label><input id="bcInfo" value="${esc(cfg.infoTopic || '')}" placeholder="예: 생활 꿀팁·집 관리, 정부 지원금">
      <label for="bcGoal">목표</label><input id="bcGoal" value="${esc(cfg.goal)}">
      <label for="bcContact">문의 안내 문구</label><input id="bcContact" value="${esc(cfg.contact)}" placeholder="예: 견적 문의는 010-0000-0000 문자로 사진과 지역을 보내 주세요">
      <label for="bcAvoid">쓰지 말 것 (선택)</label><input id="bcAvoid" value="${esc(cfg.avoid)}" placeholder="예: 경쟁 업체 이름, 할인 약속">
      <label>말투</label><div class="chips" id="bcTone">${['친근', '전문'].map((t) => `<button class="chip${cfg.tone === t ? ' on' : ''}" data-t="${t}">${t}</button>`).join('')}</div>
      <label class="row" style="gap:6px;margin-top:10px;font-size:14px"><input type="checkbox" id="bcAiPh" ${baAiOn(cfg) ? 'checked' : ''}> 📷 사진 기본: AI 그림 <span class="muted" style="font-size:12px">— 사진 없이 쓰면 사진 자리를 AI 그림으로 채워 임시저장(나중에 실제 사진으로 교체)</span></label>
      <label for="bcBid">구글 블로그 ID (바로 올리기용, 선택)</label><input id="bcBid" value="${esc(cfg.bloggerId)}" placeholder="Blogger 대시보드 주소의 blogID= 뒤 숫자">
      <div class="muted" style="font-size:12px">네이버 아이디·티스토리 주소는 📣 마케팅 설정 값을 같이 씁니다${mc.naverId || mc.tistory ? '' : '(아직 비어 있음)'}.</div>
      <button class="btn block" id="bcSave" type="button" style="margin-top:8px">💾 기본 정보 저장</button></details>
    <details class="card"><summary><b>🪪 블로그 소개글 만들기</b></summary><div id="baIntro"></div></details>
    <details class="card"><summary><b>🔐 블로그 계정 메모</b></summary><div id="baVault"></div></details>
    ${drafts.length ? `<div class="card"><h2>지난 글</h2>${drafts.slice(0, 15).map((x) => `<a class="item" href="#" data-open="${x.id}"><div class="t">${esc(x.title || x.kw || '(제목 없음)')}</div><div class="muted">${esc(x.at.slice(0, 10))} · 사진 ${x.n || 0}장</div></a>`).join('')}</div>` : ''}`;

  const chans = () => [...$('#baCh').querySelectorAll('.chip.on')].map((b) => b.dataset.k);
  const kind = () => ($('#baKind .chip.on') || {}).dataset?.k || 'case';
  const past = drafts.filter((x) => !cur || x.id !== cur.id).map((x) => x.title || x.kw).filter(Boolean).slice(0, 5);
  const sk = () => ($('#baScr .chip.on') || {}).dataset?.k || (pre ? pre.types[0].k : 'site');
  const updForm = () => { const f = $('#baForm'); if (f) f.style.display = baType(pre, sk()).form ? '' : 'none'; };
  const data = () => ({ sk: sk(), past, memo: $('#baMemo').value.trim(), kw: $('#baKw').value.trim(), region: $('#baReg').value.trim(), chans: chans(), n: photos.length, kind: kind(), ai: photos.map((p, i) => (p.kind === 'AI 생성' ? i + 1 : 0)).filter(Boolean), aiAuto: baAiOn(cfg) && !photos.length });
  const pv = () => { $('#baPv').textContent = baPrompt(cfg, data(), rules); };
  const saveDraft = async (extra = {}) => {
    const list = await getSetting('blogDrafts', []);
    const id = (cur && cur.id) || sessionStorage.getItem('baCur') || 'blog-' + uid();
    const old = list.find((x) => x.id === id) || { id, at: nowISO() };
    const d = { ...old, ...data(), answer: $('#baAns').value, ...extra };
    await setSetting('blogDrafts', [d, ...list.filter((x) => x.id !== id)].slice(0, 30));
    sessionStorage.setItem('baCur', id); return d;
  };
  // 오래 걸리는 일(클로드 글·AI 그림·올리기)을 기다리는 동안 다른 화면·다른 글로 옮겼을 때: 그 글(id)에 값만 더해 둔다
  const onDraft = (id) => !!$('#baMemo') && sessionStorage.getItem('baCur') === id;
  const patchDraft = async (id, x) => { const list = await getSetting('blogDrafts', []); await setSetting('blogDrafts', list.map((d) => (d.id === id ? { ...d, ...x } : d))); };
  // 다시 그려도 아래 채널별 제목·본문에 고쳐 둔 글은 그대로 둔다
  const redraw = async () => {
    const kept = [...document.querySelectorAll('#baOut [data-f]')].filter((x) => x.value !== x.defaultValue).map((x) => [`#baOut [data-k="${x.dataset.k}"][data-f="${x.dataset.f}"]`, x.value, x.defaultValue]);
    await viewBlogAuto(); kept.forEach(([s, v, was]) => { const x = $(s); if (x && x.defaultValue === was) x.value = v; });
  };
  $('#baKind').onclick = async (e) => { const b = e.target.closest('[data-k]'); if (!b) return; $('#baKind').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); $('#baAutoCard').style.display = b.dataset.k === 'info' ? '' : 'none'; if ($('#baScrCard')) $('#baScrCard').style.display = b.dataset.k === 'info' ? 'none' : ''; await setSetting('blogAuto', { ...cfg, kind: b.dataset.k }); pv(); if (cur) await saveDraft(); };
  baAutoUI($('#baAuto'), cfg, () => $('#baKw').value.trim());
  if ($('#baScr')) $('#baScr').onclick = async (e) => { const b = e.target.closest('[data-k]'); if (!b) return; $('#baScr').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); updForm(); pv(); if (cur) await saveDraft(); };
  if ($('#baForm')) $('#baForm').onclick = () => { // 📋 메모 양식 — 비었으면 넣고, 이미 있으면 아래에 붙인다
    const f = baType(pre, sk()).form, m = $('#baMemo'); if (!f) return;
    if (m.value.includes(f.split('\n')[0])) { toast('양식이 이미 들어 있습니다'); m.focus(); return; }
    m.value = m.value.trim() ? m.value.trim() + '\n\n' + f : f; m.rows = Math.max(m.rows, 12); m.focus(); pv(); toast('양식을 넣었습니다. 아는 칸만 채우세요(빈 칸은 지어내지 않음)');
  };
  updForm();
  $('#baCh').onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b) return; b.classList.toggle('on'); pv(); };
  ['baMemo', 'baKw', 'baReg'].forEach((id) => $('#' + id).addEventListener('input', pv));
  $('#bcTone').onclick = (e) => { const b = e.target.closest('[data-t]'); if (!b) return; $('#bcTone').querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === b)); };
  $('#bcSave').onclick = async () => {
    await setSetting('blogAuto', { ...cfg, type: $('#bcType').value.trim(), region: $('#bcRegion').value.trim(), biz: $('#bcBiz').value.trim(), cat: $('#bcCat').value.trim(), goal: $('#bcGoal').value.trim() || cfg.goal,
      contact: $('#bcContact').value.trim(), infoTopic: $('#bcInfo').value.trim(), avoid: $('#bcAvoid').value.trim(), tone: ($('#bcTone .chip.on') || {}).dataset?.t || '친근', bloggerId: digits($('#bcBid').value), aiPhotos: $('#bcAiPh').checked });
    toast('기본 정보를 저장했습니다'); viewBlogAuto();
  };
  $('#baNew').onclick = () => { sessionStorage.removeItem('baCur'); viewBlogAuto(); };
  $('#baFiles').onchange = async (e) => {
    const files = [...e.target.files]; if (!files.length) return;
    const d = await saveDraft(); const start = photos.length;
    for (let i = 0; i < files.length; i++) {
      let blob; try { blob = await shrink(files[i], 2000, 0.86); } catch { blob = files[i]; } // 블로그용은 조금 크게(긴 변 2000px)
      await DB.put('photos', { id: uid(), jobId: d.id, kind: '블로그', order: start + i, blob, createdAt: nowISO() });
    }
    await saveDraft({ n: start + files.length });
    toast(`사진 ${files.length}장을 넣었습니다`); redraw();
  };
  // 사진 하나 바꾸기(AI 그림 → 실제 사진) — 순서(=[사진n] 번호)는 그대로
  let repId = '';
  view().querySelectorAll('[data-rep]').forEach((b) => { b.onclick = () => { repId = b.dataset.rep; $('#baRep').value = ''; $('#baRep').click(); }; });
  $('#baRep').onchange = async (e) => {
    const f = e.target.files[0], old = photos.find((p) => p.id === repId); if (!f || !old) return;
    let blob; try { blob = await shrink(f, 2000, 0.86); } catch { blob = f; }
    await DB.put('photos', { ...old, kind: '블로그', blob, createdAt: nowISO() });
    toast(`사진${photos.indexOf(old) + 1}을 바꿨습니다`); redraw();
  };
  $('#baShare').onclick = async () => {
    const files = photos.map((p, i) => new File([p.blob], `사진${String(i + 1).padStart(2, '0')}.jpg`, { type: p.blob.type || 'image/jpeg' }));
    if (navigator.canShare && navigator.canShare({ files })) { try { await navigator.share({ files }); } catch { /* 취소 */ } }
    else files.forEach((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); });
  };
  // 🎞 움짤(GIF)
  if ($('#baGif')) $('#baGif').onclick = async () => {
    const out = $('#baGifOut'), btn = $('#baGif'); btn.disabled = true; out.innerHTML = '<div class="muted" style="margin-top:6px">만드는 중… (사진 수에 따라 10~30초)</div>';
    try {
      const blob = await baMakeGif(photos.map((p) => p.blob), { w: 600, hold: 900 });
      const url = URL.createObjectURL(blob), mb = (blob.size / 1048576).toFixed(1);
      out.innerHTML = `<img src="${url}" alt="움짤 미리보기" style="width:100%;border-radius:8px;margin-top:8px"><div class="muted" style="font-size:12px">${mb}MB · 600px · 사진 ${photos.length}장${blob.size > 10 * 1048576 ? ' — 10MB가 넘어 올리기 어려울 수 있습니다(사진 수를 줄여 보세요)' : ''}</div>
        <div class="grid2" style="margin-top:6px"><button class="btn primary" id="gifSave" type="button">⬇ 저장·공유</button><button class="btn" id="gifRe" type="button">다시 만들기</button></div>
        <div class="muted" style="font-size:12px;margin-top:4px">블로그 글쓰기에서 사진 넣기로 이 GIF 파일을 고르면 움직이는 사진으로 올라갑니다. 보통 글 맨 위나 '끝난 모습' 자리에 넣습니다.</div>`;
      const file = new File([blob], `움짤-${(data().kw || cfg.type || 'blog').replace(/\s+/g, '')}.gif`, { type: 'image/gif' });
      $('#gifSave').onclick = async () => {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch { /* 취소 */ } }
        const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      };
      $('#gifRe').onclick = () => $('#baGif').click();
    } catch (err) { out.innerHTML = `<div class="errbox" style="margin-top:6px">움짤을 만들지 못했습니다: ${esc(err.message)}</div>`; }
    finally { btn.disabled = false; }
  };
  // 📈 발행 기록·조회수
  if (cur && $('#baPub')) baPubUI($('#baPub'), cur, saveDraft);
  // 🪪 블로그 소개글
  { const it = baIntro(cfg), box = $('#baIntro');
    box.innerHTML = `<div class="muted" style="font-size:13px;margin-top:6px">⚙️ 기본 정보(업종·지역·업체명·문의 문구)로 만듭니다. 고쳐서 쓰세요.</div>
      <label>블로그 이름 후보</label>${it.names.map((n) => `<div class="row spread" style="margin:4px 0"><span>${esc(n)}</span><button class="btn small" data-ic="${esc(n)}" type="button">복사</button></div>`).join('')}
      <label>별명</label><div class="row spread"><span>${esc(it.nick)}</span><button class="btn small" data-ic="${esc(it.nick)}" type="button">복사</button></div>
      <label>소개글 (200자 이내, 네이버 블로그 정보 → 소개글)</label><textarea id="ibShort" rows="3">${esc(it.short)}</textarea><button class="btn small" data-icf="ibShort" type="button">복사</button>
      <label>프롤로그·고정 글 첫 화면</label><textarea id="ibPro" rows="9">${esc(it.prologue)}</textarea><button class="btn small" data-icf="ibPro" type="button">복사</button>
      <div class="muted" style="font-size:12px;margin-top:6px">함께 하면 좋은 것: 카테고리를 업종 하나로 정리(예: 시공 후기 / 고르는 법 / 자주 묻는 질문), 프로필 사진은 작업복 차림이나 로고, 대표 이미지는 시공 후 사진.</div>`;
    box.onclick = async (e) => { const t = e.target; const v = t.dataset.ic || (t.dataset.icf && $('#' + t.dataset.icf).value); if (!v) return; try { await navigator.clipboard.writeText(v); toast('복사했습니다'); } catch { prompt('복사해서 쓰세요', v); } };
  }
  // 🎨 AI 그림 → 이 글 사진에 넣기
  const addAiPhoto = async (blob, was = '') => { // was = 그리기 시작한 글
    const here = !was || onDraft(was), id = here ? (await saveDraft()).id : was, n = here ? photos.length : (await DB.by('photos', 'jobId', id)).length;
    await DB.put('photos', { id: uid(), jobId: id, kind: 'AI 생성', order: n, blob, createdAt: nowISO() });
    if (!here) { await patchDraft(id, { n: n + 1 }); toast('AI 그림을 그 글 사진에 넣었습니다'); return; }
    await saveDraft({ n: n + 1 }); toast('AI 그림을 이 글 사진에 넣었습니다'); redraw();
  };
  baAiUI($('#baAi'), cfg, (blob) => addAiPhoto(blob));
  // 🔐 계정 메모
  baVaultUI($('#baVault'));
  // 📅 오늘 발행
  $('#baPlanCard').addEventListener('toggle', (e) => { if (e.target.open) { sessionStorage.setItem('baPlanOpen', '1'); baPlanUI($('#baPlan'), cfg); } else sessionStorage.removeItem('baPlanOpen'); });
  if ($('#baPlanCard').open) baPlanUI($('#baPlan'), cfg);
  // 🤖 집 PC 클로드로 바로 쓰기 — 요청문 복사·붙여넣기 없이 ③ 칸까지 자동(v0.25.0)
  // claudePc.job = 쓰는 중인 글. 다른 화면에 갔다 와도 '쓰는 중'이 이어져 두 번 맡기지 않는다
  const clBusy = (on) => { const b = $('#baClaude'); if (!b) return; if (on) b.dataset.busy = '1'; else delete b.dataset.busy; b.textContent = on ? '⏹ 멈추기 (클로드가 쓰는 중)' : '🤖 클로드로 바로 쓰기 (집 PC · 내 계정)'; };
  const clSay = (m) => { const s = $('#baClaudeSt'); if (s) s.textContent = m; };
  if (claudePc.job && claudePc.job !== 'mat') { clBusy(true); clSay('앞에 맡긴 글을 집 PC 클로드가 쓰는 중…'); }
  $('#baClaude').onclick = async () => {
    const btn = $('#baClaude');
    if (btn.dataset.busy) { if (claudePc.cancel) await claudePc.cancel(); return; }
    if (claudePc.job) { toast('집 PC 클로드가 명세서를 읽는 중입니다. 끝난 뒤 다시 눌러 주세요'); return; }
    if (!cfg.type) { toast('⚙️ 기본 정보에 업종을 먼저 넣으세요'); return; }
    if (!chans().length) { toast('올릴 곳을 하나 이상 고르세요'); return; }
    const scrNoPhoto = !!pre && kind() === 'case' && !baType(pre, sk()).photo;
    if (!photos.length && !data().memo && !scrNoPhoto && !(baAiOn(cfg) && data().kw)) { toast('사진이나 메모(또는 대표 키워드)를 넣으세요'); return; }
    btn.dataset.busy = '1'; // 저장하는 사이 한 번 더 눌러 두 번 맡기지 않게
    const id = (await saveDraft()).id;
    const p = baPrompt(cfg, data(), rules);
    claudePc.job = id; clBusy(true);
    try {
      const text = await claudePc(p, photos.map((x) => x.blob), 'ONE LIFE 블로그', clSay);
      await patchDraft(id, { answer: text }); // 화면이 어디에 있든 글부터 저장
      if (!onDraft(id)) { toast("클로드가 글을 다 썼습니다 — 블로그 자동 작성 '지난 글'에 있습니다"); return; }
      $('#baAns').value = text; if (btn.isConnected) await saveDraft();
      clSay(`✅ 다 썼습니다 (${text.length.toLocaleString()}자). 아래에서 채널별로 확인하세요.`);
      $('#baParse').click();
      $('#baAns').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      clSay('⚠️ ' + e.message + ' — 아래 (예전 방식) 버튼으로 쓸 수 있습니다.');
      toast(e.message);
    } finally { claudePc.job = ''; clBusy(false); }
  };
  $('#baGo').onclick = async () => {
    if (!cfg.type) { toast('⚙️ 기본 정보에 업종을 먼저 넣으세요'); return; }
    if (!chans().length) { toast('올릴 곳을 하나 이상 고르세요'); return; }
    const scrNoPhoto = !!pre && kind() === 'case' && !baType(pre, sk()).photo;
    if (!photos.length && !data().memo && !scrNoPhoto && !(baAiOn(cfg) && data().kw)) { toast('사진이나 메모(또는 대표 키워드)를 넣으세요'); return; }
    await saveDraft();
    const p = baPrompt(cfg, data(), rules);
    try { await navigator.clipboard.writeText(p); } catch { /* 무시 */ }
    // 요청문이 길면(글 종류·기본 지식 포함) 주소에 다 안 들어가 뒷부분(채널 형식)이 잘리므로, 그때는 빈 대화창을 열고 붙여넣게 한다
    const fit = p.length <= 6000;
    toast(fit ? '요청문을 복사했습니다. claude.ai에서 사진을 첨부하고 붙여넣어 보내세요' : '요청문이 길어 복사만 했습니다. claude.ai 입력칸을 길게 눌러 붙여넣고, 사진을 첨부해 보내세요');
    window.open(fit ? 'https://claude.ai/new?q=' + encodeURIComponent(p) : 'https://claude.ai/new', '_blank', 'noopener');
  };
  // 📷 사진 자리 AI 그림 채우기 — 사진이 없는 글: ===그림=== 설명으로 그려서 이 글 사진(임시저장)에 [사진n] 순서대로 넣는다
  const fillAi = async (pics, box) => {
    const ns = Object.keys(pics).map(Number).sort((a, b) => a - b); if (!ns.length || photos.length) return;
    const d = await saveDraft(), run = baAiFill.run || (baAiFill.run = new Set()); let done = 0, made = 0;
    if (run.has(d.id)) { box.innerHTML = '<div class="muted" style="font-size:13px">🎨 앞에서 시작한 AI 그림을 아직 만드는 중입니다. 다 되면 이 글 사진에 들어갑니다.</div>'; return; } // 다른 화면에 갔다 와서 두 번 만들지 않게
    run.add(d.id);
    try {
    box.innerHTML = `<div class="muted" style="font-size:13px">🎨 사진 자리 ${ns.length}곳 AI 그림 만드는 중… 0/${ns.length} (집 PC FLUX 1~4분씩, 꺼져 있으면 클라우드플레어). 이 화면을 닫아도 이미 만든 그림은 저장됩니다.</div>`;
    await baAiFill(pics, async (n, blob, ok) => {
      await DB.put('photos', { id: uid(), jobId: d.id, kind: 'AI 생성', order: n - 1, blob, prompt: pics[n], createdAt: nowISO() });
      done++; if (ok) made++;
      box.innerHTML = `<div class="muted" style="font-size:13px">🎨 AI 그림 ${done}/${ns.length}…</div>`;
    });
    const here = onDraft(d.id);
    if (here) await saveDraft({ n: ns.length, aiFilled: true }); else await patchDraft(d.id, { n: ns.length, aiFilled: true });
    toast(made === ns.length ? `사진 자리 ${made}곳에 AI 그림을 넣어 임시저장했습니다` : `AI 그림 ${made}/${ns.length}장 — 못 만든 자리는 회색 그림으로 남겼습니다`);
    if (here) redraw();
    } finally { run.delete(d.id); }
  };
  const drawOut = (parsed) => {
    const keys = Object.keys(parsed).filter((k) => k !== 'check' && k !== 'pics');
    const picN = parsed.pics ? Object.keys(parsed.pics.list).length : 0;
    $('#baOut').innerHTML = (picN && !photos.length ? `<div class="card" style="border:2px solid #2F9E44"><h2>📷 사진 자리 AI 그림 (${picN}곳)</h2><div id="baAiFill"><button class="btn primary block" id="baAiGo" type="button">🎨 AI 그림 만들어 사진 자리에 넣기</button></div></div>` : '') + keys.map((k) => { const x = parsed[k], n = (BA_CH.find((c) => c[0] === k) || [k, k])[1];
      const qa = (x.body.match(/^\s*(?:\*\*)?Q\s*\d*\s*[.:：)]/gim) || []).length, hole = /\[고객\s*후기\s*[:：]/.test(x.body);
      return `<div class="card"><h2>${n}</h2>${hole || qa < 2 ? `<div class="warnbox" style="font-size:13px;margin-bottom:6px">${hole ? '⚠️ 본문의 [고객 후기: …] 자리를 실제로 들은 말 1~2줄로 바꾸세요(지어내지 않기).<br>' : ''}${qa < 2 ? `⚠️ 마지막 Q&A가 ${qa}개예요. 2개를 넣으세요.` : ''}</div>` : ''}<label>제목</label><input data-f="title" data-k="${k}" value="${esc(x.title)}">
        ${x.alts && x.alts.length > 1 ? `<div class="chips" style="margin-top:4px">${x.alts.map((a) => `<button class="chip" type="button" data-alt="${esc(a)}" data-k="${k}">${esc(a)}</button>`).join('')}</div><div class="muted" style="font-size:12px">제목 후보 — 누르면 위 제목 칸에 들어갑니다</div>` : ''}
        <label>본문 <span class="muted">(${x.body.length.toLocaleString()}자 · 사진 자리 ${(x.body.match(/\[사진\s*\d+\]/g) || []).length}개)</span></label><textarea data-f="body" data-k="${k}" rows="8">${esc(x.body)}</textarea>
        <label>태그</label><input data-f="tags" data-k="${k}" value="${esc(x.tags)}">
        ${k !== 'naver' ? `<label>검색 설명 <span class="muted">(${(x.desc || '').length}/120자 · 티스토리 '글 설명'·Blogger '검색 설명' 칸)</span></label><input data-f="desc" data-k="${k}" value="${esc(x.desc || '')}">
        <label>주소(영문) <span class="muted">(티스토리 'URL 설정'·Blogger '맞춤 링크' 칸)</span></label><input data-f="slug" data-k="${k}" value="${esc(x.slug || '')}">
        <div class="grid2" style="margin-top:6px"><button class="btn small" data-copy="desc" data-k="${k}" type="button">검색 설명 복사</button><button class="btn small" data-copy="slug" data-k="${k}" type="button">주소 복사</button></div>` : ''}
        <div class="grid2" style="margin-top:8px"><button class="btn" data-copy="title" data-k="${k}" type="button">제목 복사</button><button class="btn" data-copy="body" data-k="${k}" type="button">본문 복사</button>
          <button class="btn" data-copy="tags" data-k="${k}" type="button">태그 복사</button><button class="btn primary" data-write="${k}" type="button">✏️ 글쓰기 화면 열기</button></div>
        ${x.img ? `<div class="muted" style="font-size:12px;margin-top:6px">대표 그림 제안: ${esc(x.img)}</div><button class="btn block" data-aiimg="${k}" type="button" style="margin-top:4px">🎨 이 대표 그림 만들어 사진에 넣기</button>` : ''}
        ${k !== 'blogger' ? `<button class="btn primary block" data-rich="${k}" type="button" style="margin-top:6px">🎨 본문 서식 복사 (글꼴·색·줄바꿈 그대로)</button>` : ''}
        ${k === 'blogger' ? `<button class="btn primary block" data-post="${k}" type="button" style="margin-top:6px">🔵 구글 블로그에 임시저장으로 올리기${photos.length ? ` (사진 ${photos.length}장 포함)` : ''}</button><div class="muted" style="font-size:12px">${photos.length ? '[사진n] 자리에 이 글 사진(AI 그림 포함)이 같이 올라갑니다. Blogger 편집 화면에서 실제 사진으로 바꾸고 \'게시\'를 눌러 공개하세요.' : '사진이 없어 [사진n] 자리만 남습니다. Blogger 편집 화면에서 사진을 넣고 \'게시\'를 눌러 공개하세요.'}</div>` : ''}
        ${k === 'naver' ? '<div class="muted" style="font-size:12px;margin-top:4px">네이버 글쓰기에서 [사진n] 자리마다 같은 번호 사진을 넣으세요. 태그는 본문 아래 태그 칸에.</div>' : ''}</div>`; }).join('')
      + (parsed.check && parsed.check.body ? `<div class="card" style="border:2px solid #C98A00"><h2>🔎 점검표·확인 필요</h2><div class="muted" style="font-size:12px">글에는 들어가지 않습니다. X·아니오·확인 필요가 있으면 고친 뒤 발행하세요.</div><pre style="white-space:pre-wrap;font-size:13px;margin-top:6px">${esc(parsed.check.body)}</pre></div>` : '');
    const val = (k, f) => $(`#baOut [data-k="${k}"][data-f="${f}"]`).value;
    if ($('#baAiGo')) $('#baAiGo').onclick = () => fillAi(parsed.pics.list, $('#baAiFill'));
    $('#baOut').onclick = async (e) => {
      const c = e.target.closest('[data-copy]'), w = e.target.closest('[data-write]'), p = e.target.closest('[data-post]'), rc = e.target.closest('[data-rich]');
      const ai = e.target.closest('[data-aiimg]'), alt = e.target.closest('[data-alt]');
      if (alt) { $(`#baOut input[data-k="${alt.dataset.k}"][data-f="title"]`).value = alt.dataset.alt; alt.parentNode.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === alt)); return; }
      if (ai) { const pr = (parsed[ai.dataset.k] || {}).img; if (!pr) return; ai.disabled = true; ai.textContent = '그리는 중…'; try { const was = sessionStorage.getItem('baCur') || ''; await addAiPhoto(await baAiImage(pr, true), was); } catch (err) { ai.disabled = false; ai.textContent = '🎨 다시 시도'; alert(err.message); } }
      if (rc) { const ok = await baCopyRich(val(rc.dataset.k, 'body'), rc.dataset.k); toast(ok ? '서식째 복사했습니다. 글쓰기 본문에 붙여넣으세요' : '이 브라우저는 서식 복사가 안 돼 글만 복사했습니다'); }
      if (c) { try { await navigator.clipboard.writeText(val(c.dataset.k, c.dataset.copy)); toast('복사했습니다'); } catch { prompt('복사해서 쓰세요', val(c.dataset.k, c.dataset.copy)); } }
      if (w) {
        const k = w.dataset.k;
        const url = { naver: 'https://blog.naver.com/GoBlogWrite.naver', tistory: mc.tistory ? `https://${mc.tistory.replace(/^https?:\/\//, '').replace(/\.tistory\.com.*$/, '')}.tistory.com/manage/newpost` : 'https://www.tistory.com/', blogger: cfg.bloggerId ? `https://www.blogger.com/blog/post/edit/${cfg.bloggerId}` : 'https://www.blogger.com/' }[k];
        try { await navigator.clipboard.writeText(val(k, 'title')); toast('제목을 복사했습니다. 붙여넣은 뒤 돌아와 본문 복사를 누르세요'); } catch { /* 무시 */ }
        window.open(url, '_blank', 'noopener');
      }
      if (p) {
        if (!cfg.bloggerId) { alert('⚙️ 기본 정보에 구글 블로그 ID를 넣어 주세요(Blogger 대시보드 주소의 숫자).'); return; }
        const id = sessionStorage.getItem('baCur') || '', title = val('blogger', 'title');
        if (!baSent.ok('blogger', id, 'Blogger 글 목록의 임시글')) return;
        p.disabled = true; p.textContent = '올리는 중…';
        try {
          const tags = val('blogger', 'tags').split(/[,#]/).map((x) => x.trim()).filter(Boolean).slice(0, 10);
          // v0.24.0: 이 글 사진(AI 그림 포함)을 [사진n] 자리에 같이 올림 — 스크립트가 blogImgs(12-08 배포 버전 33)일 때만(옛 스크립트면 자리 글자만)
          let body = val('blogger', 'body'), imgs = [];
          const used = [...new Set((body.match(/\[사진\s*(\d+)\]/g) || []).map((x) => +x.replace(/\D/g, '')))].filter((n) => photos[n - 1]);
          if (used.length) {
            let can = false; try { can = !!(await callSheet('ping')).blogImgs; } catch (x) { throw x.sent ? new Error('인터넷이 느려 올리지 못했습니다. 아직 올라가지 않았으니 잠시 뒤 다시 눌러 주세요') : x; } // 연결이 안 되면 사진을 빼고 올리지 말고 멈춘다
            if (can) {
              p.textContent = `사진 ${used.length}장 준비 중…`;
              for (const n of used.slice(0, 10)) {
                const ph = photos[n - 1]; let b; try { b = await shrink(ph.blob, 1200, 0.82); } catch { b = ph.blob; }
                const b64 = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.readAsDataURL(b); });
                imgs.push({ n, b64, alt: ph.kind === 'AI 생성' ? 'AI 생성 이미지' : (title + ' 사진' + n) });
              }
              body = body.split('\n').map((l) => { const m = l.trim().match(/^\[사진\s*(\d+)\]\s*(.*)$/); return m && imgs.some((x) => x.n === +m[1]) ? `@@IMG${m[1]}@@${m[2] ? '\n' + m[2] : ''}` : l; }).join('\n');
              p.textContent = '올리는 중…';
            } else toast('시트 스크립트가 옛 버전이라 사진은 빼고 올립니다');
          }
          baSent.set('blogger', id);
          const d = await callSheet('blogger', { blogId: cfg.bloggerId, title, html: baRich(body, 'blogger'), labels: tags, imgs }, 180000); // 사진까지 올리면 오래 걸려 3분까지 기다림
          baSent.clear('blogger');
          p.textContent = `✅ 임시저장 완료${d.imgs ? ` (사진 ${d.imgs}장)` : ''} — Blogger에서 확인`; if (d.url) window.open(d.url, '_blank', 'noopener');
          if (onDraft(id)) await saveDraft({ bloggerDraft: d.id || true }); else { await patchDraft(id, { bloggerDraft: d.id || true }); toast('구글 블로그에 임시저장했습니다'); }
        } catch (err) {
          if (!err.sent) baSent.clear('blogger');
          p.disabled = false; p.textContent = '🔵 다시 시도';
          alert(err.sent ? '올라갔는지 답을 받지 못했습니다. Blogger 글 목록(임시글)에 이 글이 있는지 먼저 보고, 없을 때만 다시 눌러 주세요.\n\n(' + err.message + ')' : /unknown action/.test(err.message) ? '구글 스크립트를 새 버전(v6)으로 배포해야 합니다.' : /권한|auth|permission|403/i.test(err.message) ? '구글 블로그 권한이 없습니다. 구글 스크립트 편집기에서 authBlogger를 한 번 실행해 허용해 주세요.\n\n' + err.message : err.message);
        }
      }
    };
  };
  $('#baParse').onclick = async () => {
    const parsed = baParse($('#baAns').value);
    if (!Object.values(parsed).some((x) => x.body)) { toast('붙여넣은 답이 비어 있습니다'); return; }
    await saveDraft({ title: (parsed.naver || parsed.tistory || parsed.blogger || {}).title || '' });
    drawOut(parsed);
    // 📷 사진 기본 = AI 그림: 사진 없이 쓴 글이면 붙여넣자마자 사진 자리 그림을 만들기 시작
    if (!photos.length && baAiOn(cfg) && parsed.pics && $('#baAiFill')) fillAi(parsed.pics.list, $('#baAiFill'));
  };
  view().querySelectorAll('[data-open]').forEach((a) => { a.onclick = (e) => { e.preventDefault(); sessionStorage.setItem('baCur', a.dataset.open); viewBlogAuto(); }; });
  pv();
  if (cur && cur.answer) drawOut(baParse(cur.answer));
}
