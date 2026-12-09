# 디자인 B안 PR10 — 정보·정적(T9) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** T9 라우트 9개(`about`·`contact`·`data-source`·`faq`·`privacy`·`terms`·`sitemap`·`not-found`·`error`)를 B안 구조로 바꾼다. 머리는 전폭 흰 띠(`PageHeader`), 본문은 회색 바탕 위 흰 블록이다. `/faq`에는 시안의 주제 목차를 붙인다. 데스크톱은 왼쪽 220px 목차 블록이고, 모바일은 sticky 칩 줄이다. 둘 다 섹션 앵커로 이동만 한다. 문구, 섹션 순서, 데이터, JSON-LD, `metadata`, `revalidate`는 그대로 둔다.

**Architecture:** 정적 페이지 6개는 지금 `article.max-w-2xl` + `h1 font-black` + `h2` + 문단 구조를 각자 복사해 쓴다. 이것을 `app/(public)/_components/info-page.tsx` 하나로 모은다. 여기에는 세 가지가 있다. `InfoHeader`는 `PageHeader` 띠에 메타 줄(시행일·기준일)을 더한 것이다. `InfoPage`는 머리 띠와 1180 컨테이너 안의 760 본문 열이다. `InfoSection`은 `Section`(블록 바깥 제목)과 흰 `Block`이다. `/faq`는 `InfoHeader` + 목차 + 본문 열로 직접 조립하고, 섹션은 `FaqList variant="block"`을 쓴다. `FaqList`의 고정 제목 id `faq-h`는 14번 겹치므로 opt-in `id`·`className` prop을 더한다. 넘기지 않으면 출력이 지금과 같다. 404·500은 `components/error-state.tsx`의 가운데 카드를 유지하고 토큰만 B로 바꾼다.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind v4 `@theme` 유틸리티, `cn`(clsx + tailwind-merge **v2**), lucide-react, vitest `renderToStaticMarkup` SSR 테스트(node 환경, `globalThis.React` shim + `createElement`, testing-library 없음, 모듈 대체는 `vi.mock` + `vi.hoisted`), vitest 스냅샷, Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-08-design-system-b-rollout.md`. 관련 절은 §1 범위(기능 추가 없음), §2 토큰·타이포, §3 `PageHeader`·`Section`·`Block`·`Chip`·`Button`·`Card`, 레이아웃 공통(모바일 섹션 꽉 채움), §4 T9 행("FAQ (D/M) — 나머지 정적 페이지는 같은 구조"), §5 PR5–PR10, §6 검증이다.

**시안(레이아웃 기준):** `/private/tmp/claude-501/-Users-jiyeonjeong-project-imjang-on/81c23a34-d97f-409c-ba63-e6a7c718bf67/scratchpad/canvas/project/B-T9-Info-Desktop.dc.html`(1280)과 `B-T9-Info-Mobile.dc.html`(390)이다. 둘 다 FAQ다. 시안 캡션색 `#6b7684`·`#646f7c`는 `text-muted`(#646F7C)로 쓴다. **시안 문구가 운영과 다르면 운영 문구를 유지한다.** 차이는 문서 끝 표에 있다. 다른 정적 페이지는 시안의 말("같은 머리 띠 + 흰 블록 본문 구조")을 따른다.

**Branch:** `feat/design-b-info`. 구현 시점의 가장 최신 스택 머리(PR9 가이드 브랜치, 없으면 그 앞 PR 브랜치)에서 만든다. PR base는 그 브랜치이고, 앞 PR이 머지되면 main으로 rebase한다.

## Global Constraints

- 범위는 레이아웃과 표현만이다(스펙 §1). 문구, 섹션과 **섹션 순서**, 표의 행·열, 링크 대상, `metadata`, `revalidate`(`/faq` 86_400), JSON-LD(`faqSchema`·`breadcrumbSchema`), 조건부 렌더(`isAmenityPublic()`, `isBoardPublic()`, `stats &&`, `item.live` 필터)는 바꾸지 않는다. 깨지면 구현이 틀린 것이다.
- `/about`의 갱신 주기 표는 `updateCycles(isAmenityPublic())`를 그대로 렌더한다. `lib/data-update-cycles.ts`의 값과 `HISTORY` 상수를 바꾸지 않는다. `tests/lib/data-update-cycles.test.ts`가 이 값을 `deploy/systemd/install-timers.sh`에 묶어 둔다.
- **운영 문구가 이긴다.** Task 1 Step 1에서 9개 화면의 보이는 글자와 `href` 순서를 **base에서** 스냅샷으로 만들어 먼저 커밋한다. 이후 태스크는 `-u` 없이 이 스냅샷을 통과해야 한다. 스냅샷을 갱신해야 할 것 같으면 구현이 문구를 바꾼 것이다. FAQ 목차(`<nav aria-label="주제">`)만 스냅샷 비교에서 빼고, 별도 테스트로 고정한다.
- 새 컨트롤은 FAQ 목차 하나다(아래 "목차 판단"). 목차는 섹션 앵커로 가는 `<a href="#faq-…">`일 뿐이다. 스크롤 스파이, 활성 표시, 부드러운 스크롤, 클라이언트 JS는 넣지 않는다. 목차 라벨은 `FAQ_CATEGORY_LABEL`을 그대로 쓴다.
- 색은 PR1 유틸리티만 쓴다(`bg`·`surface`·`fill`·`fill-subtle`·`line`·`ink`·`ink-sub`·`muted`·`brand`·`brand-strong`·`brand-soft`). 바꾼 파일에서 `var(--color-*)`, `bg-white`, `font-black`을 없앤다. 바꾼 파일의 렌더 결과에 `var(--color-`가 없어야 테스트가 `var()`를 걷어낼 필요가 없다. 옛 이름의 대응은 다음과 같다. `--color-blue-dark`(제목·강조)는 `text-ink`, `--color-text`는 `text-ink`, `--color-muted`는 `text-muted`, `--color-blue`(버튼 면)는 `bg-brand`, `--color-sky-soft`는 `bg-brand-soft`, `--color-soft`(hover)는 `bg-fill`이다. `--color-line`은 블록 안 행 구분선이면 `border-fill`, 표 머리선이면 `border-line`이다.
- **twMerge v2 함정:** `cn`은 커스텀 radius 이름(`rounded-card`·`rounded-section`)을 병합하지 못해 둘 다 남긴다. 그래서 `Card`·`Block`의 radius를 className으로 덮지 않는다. 호출자가 `bg-*`를 넘기면 톤이 있는 `Badge`/`Chip`의 bg가 지워진다. 이 PR은 `Badge`/`Chip`을 쓰지 않는다. 목차 칩은 `<a>`라 `Chip`(button, `aria-pressed`)을 쓰지 않고 같은 비활성 클래스를 직접 쓴다.
- 활성 표시는 검정 면을 쓰지 않는다. 이 PR에는 활성 상태가 없다. 표면(블록·카드)에는 그림자 없이 1px `border-line`을 쓰고, 블록 안 구분선은 `border-fill`이다. 그림자 유틸리티(`shadow-*`)는 쓰지 않는다.
- radius: 블록 `md:rounded-section`(20, `Block` 기본), 에러 카드 `rounded-card`(14, `Card` 기본), 버튼·바로가기 `rounded-field`(10), 목차 링크·칩 `rounded-chip`(8)이다. 에러 아이콘 원은 `rounded-full`을 유지한다.
- 모바일(md 미만): `InfoSection`/`FaqList block`은 `Section` 기본 모양을 따른다. 좌우 꽉 찬 흰 띠(`border-y`, `px-4 py-5`)이고, 띠 사이는 10px(`mt-2.5`)이며, 제목은 띠 안에 있다. 블록 밖 글자(꼬리 안내 문단)는 `px-4`로 들인다. md부터 제목이 블록 밖으로 나가고, 블록은 둥근 흰 블록이 된다. FAQ 목차는 **lg(1024)부터** 왼쪽 220px이다. 그 아래(390·768)는 sticky 칩 줄이다. 768에서 220 목차를 두면 본문 열이 472px로 좁아지기 때문이다.
- 한글 본문은 14px 이상이다. 읽는 문단은 `text-[15px] leading-relaxed text-ink`(body 15/1.6)로 쓴다. 표·목록 행은 `text-sm`(14)이다. 13px(`text-[13px]`)은 메타(시행일·기준일), 라벨, 오류 코드에만 쓴다. 지금의 `text-xs`(12, `/faq` 기준일·404 코드)와 `text-[11px]`(오류 코드)는 13px로 올린다.
- 긴 글자는 `min-w-0` + `break-keep`으로 감싼다. 넓은 표(개인정보 국외 이전 `min-w-[34rem]`)는 지금처럼 `overflow-x-auto` 상자 안에서만 스크롤한다. 390에서 `document.scrollingElement.scrollWidth === 390`이어야 한다.
- 이모지 교체는 PR11 몫이다. 이 PR이 새로 쓰는 아이콘은 사이트맵 행 끝의 lucide `ChevronRight`(aria-hidden) 하나다.
- 공용 변경은 opt-in이다. `FaqList`는 `id`가 없으면 출력이 바이트 단위로 같아야 한다. T2 허브 3개, T3 상세 3개, T4 목록 5개가 `variant="block"`을 쓴다. `ErrorState`는 `app/global-error.tsx`도 쓰므로, 그 화면도 같이 B 토큰이 된다. 이것은 의도한 결과다. `global-error.tsx` 파일 자체는 수정하지 않는다.
- 문서 갱신은 하지 않는다. `DESIGN.md`·`globals.css`·`lib/*`는 이 PR에서 건드리지 않는다. 병렬 PR과 충돌하지 않게 하기 위해서다.
- 커밋은 태스크마다 한다. `git add`에는 파일 이름을 지정한다. 미추적 `.claude/agents/`, `.github/agents/`, `.github/hooks/`, `docs/adsense/audit-2026-10/`, `docs/superpowers/specs/2026-11-03-…`, 다른 PR 계획 파일이 섞이면 안 된다. 커밋 메시지 끝에 빈 줄을 두고 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`를 붙인다.
- 유닛 실행 명령은 `pnpm exec dotenv -e .env.test -- vitest run <파일>`이다. 완료 전에 `pnpm lint`를 반드시 돌린다. typecheck는 미사용 import를 잡지 못한다. 페이지마다 `Link`를 쓰는 곳이 바뀌니 특히 주의한다.
- 테스트는 시각에 기대지 않는다. FAQ 기준일은 `getFaqStats` 모의값 `asOf: '2026-12-08'`로 고정한다. `Date.now()`가 필요하면 `vi.useFakeTimers()` + `vi.setSystemTime`을 쓴다.

### 목차 판단(스펙 §1 대조)

스펙 §1은 기능 추가를 막는다. 시안의 목차는 두 부분으로 나뉜다.
- **넣는다: 앵커 링크 목록.** 데이터는 이미 있는 `FAQ_PAGE_ORDER`·`FAQ_CATEGORY_LABEL`이다. 동작은 브라우저 기본 앵커 이동뿐이고, 서버에서 렌더하며 JS가 없다. 앞으로 갈 곳으로 지금 섹션에 `id`를 붙이는데, 이것은 마크업이지 동작이 아니다.
- **넣지 않는다: 활성 표시.** 시안의 `아파트 실거래가` brand-soft 활성 항목과 모바일 `아파트` 활성 칩은 지금 보는 섹션을 따라가야 의미가 있다. 그러려면 스크롤 스파이(IntersectionObserver)라는 새 동작이 필요하다. PR4도 사이드바 스크롤 스파이를 같은 이유로 뺐다. 그래서 모든 항목을 비활성 모양으로 둔다.
- 새로 보이는 글자는 데스크톱 목차 머리의 `주제` 한 단어뿐이다(시안 문구). 접근 이름도 `aria-label="주제"`로 같게 둔다.

## Review Focus

1. **390 가로 넘침:** 넘침 후보는 개인정보 국외 이전 표(`min-w-[34rem]`), 문의 유형 표(`th w-40`), 긴 이메일, 데이터 출처의 긴 데이터셋 이름, FAQ 칩 줄(14개)이다. 표는 블록 안 `overflow-x-auto` 상자에서만 스크롤하고, 칩 줄은 줄 안에서 가로 스크롤해야 한다. Task 4의 새 e2e가 7개 경로에서 `scrollWidth === 390`을 잰다. Task 2·3 테스트는 `overflow-x-auto`·`min-w-0`을 단언한다.
2. **앵커 이동 후 제목이 가려짐:** 모바일에서는 sticky 헤더(72px)와 sticky 칩 줄(약 57px)이 겹친다. 그래서 섹션에 `scroll-mt-[140px] lg:scroll-mt-24`가 있어야 제목이 보인다. Task 4 유닛이 클래스를 단언한다. Task 4 e2e는 390에서 `청약` 칩을 누른 뒤 h2의 `top`이 칩 줄의 `bottom` 이상인지 잰다.
3. **`/faq`의 중복 id:** 지금 `FaqList block`은 `titleId="faq-h"` 고정이다. 14개 섹션에 그대로 쓰면 `aria-labelledby`가 모두 첫 제목을 가리킨다. Task 4 테스트가 `id="faq-h"`가 없는지, 섹션 id 14개가 모두 다른지, 각 `aria-labelledby`가 자기 h2를 가리키는지 단언한다.
4. **문구 회귀:** 마크업을 옮기다가 문장 일부(예: 약관 조문, `{' '}` 사이 링크 문구, `isAmenityPublic()` 조건부 구절)가 빠지거나 바뀔 수 있다. Task 1의 base 스냅샷(글자 + href 순서)이 9개 화면 전부를 잡는다.
5. **다른 템플릿으로 번지는 변경과 stats 실패:** `FaqList` 기본 출력이 바뀌면 T2·T3·T4의 FAQ가 달라진다. `getFaqStats()`가 `null`이면(DB 실패) 기준일 줄은 사라지고, 섹션과 목차는 그대로 나와야 한다. 또 `resolveFaq`가 빈 배열이면 `FaqList`가 `null`을 내므로, 목차가 없는 앵커를 가리키면 안 된다. Task 4 테스트가 세 경우를 모두 단언한다(기본 출력 정확 일치, `null` stats, 빈 카테고리 목차 제외).

---

## 화면 매핑표 (현재 → B안)

| 라우트 | 파일 | 머리 띠(`InfoHeader`) | 본문 | Task |
|---|---|---|---|---|
| `/about` | `app/(public)/about/page.tsx` | h1 `임장ON 소개` | 첫 문단은 제목 없는 흰 블록(`Block standalone`). 이어서 `InfoSection` 8개(제공하는 정보 → 운영 주체 → 데이터 수집·검증 방법 → 글은 어떻게 만들어지나 → 데이터 갱신 주기 → 운영 연혁 → 오류를 발견하셨다면 → 운영 재원). 끝의 면책 문단은 블록 밖 muted | 2 |
| `/contact` | `app/(public)/contact/page.tsx` | h1 `문의` | 첫 문장 + 이메일은 제목 없는 흰 블록. `InfoSection` 3개(문의 유형별 안내 → 처리 절차 → 운영 주체)는 각 섹션의 muted 꼬리 문단을 블록 안에 둔다. 끝 문단은 블록 밖 muted | 2 |
| `/data-source` | `app/(public)/data-source/page.tsx` | h1 `데이터 출처 및 면책`, 설명 = 지금 첫 문장 | 분류마다 `InfoSection`(제목 = `group.category`), 블록 안 행 목록. 면책 두 문단은 `Block standalone tone="subtle"`(fill-subtle, 스펙 §2.1 "출처 안내 같은 보조 블록") | 2 |
| `/privacy` | `app/(public)/privacy/page.tsx` | h1, 메타 `시행일: 2026년 8월 7일 (제정: 2026년 6월 7일)` | 조문 15개를 흰 블록 하나에 넣는다. 조문 사이는 `border-fill` 구분선이고, 조문 제목은 블록 안 h2 17px이다 | 3 |
| `/terms` | `app/(public)/terms/page.tsx` | h1, 메타 `시행일: 2026년 8월 9일 (제정: 2026년 6월 7일)` | 조문 블록 하나 → `InfoSection` `개정 이력`(지금처럼 별도 섹션) → 블록 밖 `문의:` 줄 | 3 |
| `/sitemap` | `app/(public)/sitemap/page.tsx` | h1 `사이트맵` | `PRIMARY` 그룹마다 `InfoSection`, 링크는 블록 안 행(끝에 `ChevronRight`). `생활편의`는 `InfoSection` 하나에 그룹 행(그룹 링크 + 하위 링크 줄바꿈 목록) | 3 |
| `/faq` | `app/(public)/faq/page.tsx`, 신규 `app/(public)/faq/_components/faq-toc.tsx` | h1 `자주 묻는 질문`, 설명 = 지금 문장, 메타 = `답 속 숫자는 매일 새로 계산합니다 · {asOf} 기준`(`stats`가 있을 때만) | lg 미만에서는 sticky 칩 줄, lg부터는 왼쪽 220 목차 블록. 본문 열(최대 760)에 `FaqList variant="block"` 14개 | 4 |
| 404 | `app/not-found.tsx`, `components/error-state.tsx` | (띠 없음) | 가운데 흰 카드. 토큰만 B | 5 |
| 500 | `app/error.tsx`, `components/error-state.tsx` | (띠 없음) | 같음 | 5 |

404·500에 머리 띠를 두지 않는 이유: `app/not-found.tsx`와 `app/error.tsx`는 루트에 있어 `(public)` 레이아웃(네비·푸터) 밖에서 렌더된다. 위 네비가 없는 화면에 전폭 띠만 놓이면 빈 머리처럼 보인다. 지금의 가운데 카드는 B의 "회색 바탕 위 흰 블록"과 이미 같은 구조다.

---

### Task 1: base 문구 스냅샷 + `InfoHeader`·`InfoPage`·`InfoSection`

**Files:**
- Create: `tests/components/info-pages-copy.test.ts` (+ 생성되는 `tests/components/__snapshots__/info-pages-copy.test.ts.snap`)
- Create: `app/(public)/_components/info-page.tsx`
- Test: `tests/components/info-page-ssr.test.ts`(신규)

**Interfaces:**
- Produces:
  ```ts
  // app/(public)/_components/info-page.tsx — 서버 컴포넌트, 훅 없음
  export const infoText = 'text-[15px] leading-relaxed text-ink';   // 읽는 문단·목록 공통
  export interface InfoHeaderProps { title: string; description?: React.ReactNode; meta?: React.ReactNode }
  export function InfoHeader(p: InfoHeaderProps): JSX.Element
  //  <PageHeader title={title} description={…} />. 설명이나 메타가 있을 때만 description을 넘긴다:
  //  <>{description}{meta ? <span className={cn('block text-[13px] font-medium text-muted', description && 'mt-1.5')}>{meta}</span> : null}</>
  //  (PageHeader에는 메타 슬롯이 없고, 공용 컴포넌트를 바꾸지 않으려고 설명 <p> 안의 block span으로 둔다)
  export interface InfoPageProps extends InfoHeaderProps { children: React.ReactNode }
  export function InfoPage(p: InfoPageProps): JSX.Element
  //  <><InfoHeader …/><article className="mx-auto max-w-[1180px] pb-16 md:px-6"><div className="min-w-0 md:max-w-[760px]">{children}</div></article></>
  export function InfoSection({ id, title, children }: { id: string; title: React.ReactNode; children: React.ReactNode }): JSX.Element
  //  <Section id={id} titleId={`${id}-h`} title={title} className="md:mt-8"><Block className="md:px-6 md:py-5">{children}</Block></Section>
  ```
  - 본문 열은 왼쪽 정렬이다(머리 띠 글자와 같은 1180 안쪽 선에서 시작한다). 1280에서는 오른쪽이 비는데, 읽기 폭을 760으로 묶기 위한 것이다.
  - 제목 없는 첫 블록과 보조 블록은 페이지에서 `<Block standalone className="md:mt-8 md:px-6 md:py-5">`(보조는 `tone="subtle"` 추가)로 쓴다. 별도 컴포넌트로 만들지 않는다.

- [ ] **Step 1: base 문구 스냅샷을 만들고 먼저 커밋한다** — **페이지 코드를 고치기 전에** `info-pages-copy.test.ts`를 쓴다.
  ```ts
  // shim, vi.hoisted로 statsMock, vi.mock('@/lib/faq/stats', () => ({ getFaqStats: () => statsMock() }))
  const STATS = { apt: 12345, officetel: 2345, villa: 3456, maintenanceComplexes: 1111, subscriptionNotices: 222, subscriptionResults: 111, remnantNotices: 33, arbitraryNotices: 22, loanProducts: 85, jeonseProducts: 12, hospitals: 78901, pharmacies: 24567, schools: 12000, childcare: 28000, childcarePublic: 6000, parks: 23000, publicParkings: 17000, evStations: 60000, asOf: '2026-12-08' };
  const stripToc = (h: string) => h.replace(/<nav aria-label="주제"[\s\S]*?<\/nav>/g, '');
  const text = (h: string) => stripToc(h).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const hrefs = (h: string) => [...stripToc(h).matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  const PAGES: [string, () => Promise<React.ReactElement> | React.ReactElement][] = [
    ['about', () => createElement(AboutPage)], ['contact', …], ['data-source', …], ['privacy', …], ['terms', …], ['sitemap', …],
    ['faq', async () => { statsMock.mockResolvedValue(STATS); return (await FaqPage()) as React.ReactElement; }],
    ['not-found', () => createElement(NotFound)],
    ['error', () => createElement(ErrorPage, { error: Object.assign(new Error('x'), { digest: 'd1' }), reset: () => {} })],
  ];
  it.each(PAGES)('%s: 보이는 글자와 링크 순서가 base와 같다', async (_, el) => {
    const h = renderToStaticMarkup(await el());
    expect({ text: text(h), hrefs: hrefs(h) }).toMatchSnapshot();
  });
  ```
  태그를 공백이 아니라 빈 문자열로 지운다. 그래야 감싸는 요소를 더해도 글자가 달라지지 않는다. JSON-LD `<script>` 내용도 글자로 남아 함께 고정된다.
- [ ] **Step 2: 스냅샷 생성 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/info-pages-copy.test.ts` → PASS, `9 written`이다. `.snap`을 열어 `/about`의 갱신 주기 행, `/privacy` 조문 15개, `/faq`의 `2026-12-08 기준`이 들어 있는지 눈으로 확인한다.
- [ ] **Step 3: 커밋** — `git add tests/components/info-pages-copy.test.ts tests/components/__snapshots__/info-pages-copy.test.ts.snap && git commit -m "test(info): T9 화면 9개 문구·링크 base 스냅샷"`(+ Co-Authored-By). 이후 태스크는 이 파일에 `-u`를 쓰지 않는다.
- [ ] **Step 4: 실패하는 테스트 작성** — `info-page-ssr.test.ts`:
  ```ts
  it('InfoHeader: 흰 띠 + h1 + 설명 + 13px 메타', () => {
    const h = r(createElement(InfoHeader, { title: '이용약관', description: '설명', meta: '시행일: X' }));
    expect(h).toContain('border-b border-line bg-surface');
    expect(h).toMatch(/<h1[^>]*>이용약관<\/h1>/);
    expect(h).toContain('<span class="mt-1.5 block text-[13px] font-medium text-muted">시행일: X</span>');
  });
  it('InfoHeader: 메타만 있으면 mt 없음, 둘 다 없으면 설명 p 없음', () => {
    expect(r(createElement(InfoHeader, { title: 'T', meta: 'M' }))).toContain('<span class="block text-[13px] font-medium text-muted">M</span>');
    expect(r(createElement(InfoHeader, { title: 'T' }))).not.toContain('text-ink-sub');
  });
  it('InfoPage: 1180 컨테이너 안 760 본문 열', () => {
    const h = r(createElement(InfoPage, { title: 'T' }, createElement('p', null, 'B')));
    expect(h).toContain('<article class="mx-auto max-w-[1180px] pb-16 md:px-6"><div class="min-w-0 md:max-w-[760px]"><p>B</p>');
  });
  it('InfoSection: 앵커 id·제목 id, 블록 바깥 제목, md 흰 블록', () => {
    const h = r(createElement(InfoSection, { id: 'ops', title: '운영 주체' }, 'C'));
    expect(h).toMatch(/<section id="ops" aria-labelledby="ops-h" class="[^"]*scroll-mt-24[^"]*md:mt-8/);
    expect(h).toContain('<h2 id="ops-h"'); expect(h).not.toContain('md:mt-12');
    for (const c of ['md:rounded-section', 'md:border-line', 'md:bg-surface', 'md:px-6', 'md:py-5']) expect(h).toContain(c);
    expect(h).not.toContain('var(--color-');
  });
  ```
- [ ] **Step 5: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/info-page-ssr.test.ts` → FAIL(모듈 없음)
- [ ] **Step 6: `info-page.tsx` 구현**(Interfaces 그대로)
- [ ] **Step 7: 통과 확인** — 같은 명령 → PASS. `info-pages-copy`도 PASS(페이지는 아직 그대로다).
- [ ] **Step 8: 커밋** — `git add 'app/(public)/_components/info-page.tsx' tests/components/info-page-ssr.test.ts && git commit -m "feat(info): 정보 페이지 셸(InfoHeader·InfoPage·InfoSection)"`

---

### Task 2: 소개·문의·데이터 출처

**Files:**
- Modify: `app/(public)/about/page.tsx`, `app/(public)/contact/page.tsx`, `app/(public)/data-source/page.tsx`
- Test: `tests/components/info-pages-structure.test.ts`(신규, SSR 렌더 단언. Task 3·4에서 같은 파일에 `describe`를 더한다)

**Interfaces:**
- Consumes: Task 1 `InfoPage`·`InfoSection`·`infoText`, `Block`(`standalone`, `tone`).
- 공통 치환 규칙(세 페이지 모두):
  - 문단: `<p className={infoText}>`. 블록 안 둘째 문단부터는 `mt-3`을 더한다.
  - 목록: `cn('list-disc space-y-2 pl-5', infoText)`.
  - 표 상자: `<div className="overflow-x-auto">`(블록 안이라 위 여백 없음, 섹션 첫 문단 뒤에 오면 `mt-3`). 행은 `border-b border-fill last:border-b-0`, thead 행은 `border-b border-line`이다. 라벨 th는 `py-2.5 pr-4 text-left align-top font-normal text-muted`이고, 강조 th/td(`font-semibold text-[var(--color-blue-dark)]`)는 `font-semibold text-ink`, 일반 td는 `text-ink`다. 폭 클래스(`w-24`·`w-28`·`w-40`)와 `text-sm`은 유지한다.
  - 블록 안 muted 꼬리 문단: `mt-4 text-sm text-muted`. 블록 밖 꼬리 문단: `mt-6 px-4 text-sm text-muted md:px-0`.
  - `<strong className="font-semibold text-[var(--color-blue-dark)]">`는 `font-semibold text-ink`로 바꾼다. 링크(`underline`, `underline hover:text-brand`)의 클래스는 그대로 둔다.
- 페이지별:
  - **about:** `<InfoPage title="임장ON 소개">`. 첫 문단은 `<Block standalone className="md:mt-8 md:px-6 md:py-5">`다. 섹션 id는 `about-services`·`about-operator`·`about-method`·`about-writing`·`about-cycles`·`about-history`·`about-errors`·`about-funding`이고, 화면 매핑표의 순서를 따른다. `데이터 갱신 주기`의 값 td는 `font-semibold text-ink`다.
  - **contact:** `<InfoPage title="문의">`. 첫 블록(`standalone`) 안에 첫 문장 `<p className={infoText}>`와 이메일 `<p className="mt-3 text-lg font-bold text-ink">`가 있다. 섹션 id는 `contact-types`·`contact-steps`·`contact-operator`다. `처리 절차` 단계 라벨은 `font-semibold text-ink`다.
  - **data-source:** `<InfoPage title="데이터 출처 및 면책" description="임장ON은 아래 공공데이터 및 외부 서비스를 가공해 정보를 제공합니다.">`. 섹션 id는 `source-${i}`(그룹 인덱스)다. 목록은 `<ul>`, 행은 `<li className="min-w-0 break-keep border-t border-fill py-3 text-[15px] first:border-t-0">`다. 기관은 `font-semibold text-ink`이고, ` — `와 데이터셋 링크(`target`·`rel`·클래스 유지)는 그대로다. 면책 두 문단은 `<Block standalone tone="subtle" className="space-y-3 text-sm text-muted md:mt-8 md:px-6 md:py-5">`에 넣는다. 지금의 분류 제목 모양(`text-sm uppercase tracking-wider`)은 `Section` 제목(19/20 bold ink)이 된다. 글자는 같다.

- [ ] **Step 1: 실패하는 테스트 작성** — `info-pages-structure.test.ts`(shim, `r = renderToStaticMarkup`):
  ```ts
  const NO = ['var(--color-', 'font-black', 'bg-white', 'max-w-2xl'];
  describe('about', () => {
    const h = r(createElement(AboutPage));
    it('띠 + 첫 블록 + 섹션 8개 순서', () => {
      expect(h).toContain('border-b border-line bg-surface');
      const ids = [...h.matchAll(/<section id="(about-[a-z]+)"/g)].map((m) => m[1]);
      expect(ids).toEqual(['about-services', 'about-operator', 'about-method', 'about-writing', 'about-cycles', 'about-history', 'about-errors', 'about-funding']);
      expect(h.indexOf('공공데이터를 자체 수집·정제·결합해')).toBeLessThan(h.indexOf('id="about-services"'));
      for (const b of NO) expect(h).not.toContain(b);
    });
    it('갱신 주기 표는 updateCycles 행 그대로, 블록 안 구분선 fill', () => {
      for (const c of updateCycles(isAmenityPublic())) expect(h).toContain(`>${c.cycle}</td>`);
      expect(h).toContain('border-b border-fill last:border-b-0'); expect(h).toContain('overflow-x-auto');
    });
  });
  describe('contact', () => { /* 섹션 id 3개 순서, 이메일 p 'mt-3 text-lg font-bold text-ink', thead 'border-b border-line', NO */ });
  describe('data-source', () => {
    it('설명은 띠, 분류마다 섹션, 행 구분선, 면책은 fill-subtle 블록', () => {
      const h = r(createElement(DataSourcePage));
      expect(h).toMatch(/<p class="mt-1 text-sm text-ink-sub[^"]*">임장ON은 아래 공공데이터/);
      expect(h.match(/<section id="source-\d+"/g)).toHaveLength(dataSourcesByCategory().length);
      expect(h).toContain('min-w-0 break-keep border-t border-fill py-3');
      expect(h).toMatch(/class="[^"]*bg-fill-subtle[^"]*"[^>]*><p>본 서비스는 공공누리/);
      for (const b of [...NO, 'uppercase']) expect(h).not.toContain(b);
    });
  });
  ```
  contact의 주석 자리는 위 about과 같은 꼴로 쓴다(값은 Interfaces 그대로).
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/info-pages-structure.test.ts` → FAIL
- [ ] **Step 3: 세 페이지 구현**(위 규칙). `metadata`, 상수(`HISTORY`·`INQUIRY_TYPES`·`STEPS`·`OPERATOR`)는 손대지 않는다.
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/info-pages-structure.test.ts tests/components/info-pages-copy.test.ts tests/lib/data-update-cycles.test.ts` → 전부 PASS(스냅샷 갱신 없이)
- [ ] **Step 5: 커밋** — `git add 'app/(public)/about/page.tsx' 'app/(public)/contact/page.tsx' 'app/(public)/data-source/page.tsx' tests/components/info-pages-structure.test.ts && git commit -m "feat(info): 소개·문의·데이터 출처를 머리 띠 + 흰 블록으로"`

---

### Task 3: 개인정보 처리방침·이용약관·사이트맵

**Files:**
- Modify: `app/(public)/privacy/page.tsx`, `app/(public)/terms/page.tsx`, `app/(public)/sitemap/page.tsx`
- Test: `tests/components/info-pages-structure.test.ts`(`describe` 추가)

**Interfaces:**
- Consumes: Task 1, Task 2의 표·문단 치환 규칙.
- 조문 블록(privacy·terms 공통 마크업, 함수로 빼지 않고 두 파일에 각자 쓴다):
  ```tsx
  <Block standalone className="py-0 md:mt-8 md:px-6 md:py-0">
    {SECTIONS.map((s) => (
      <section key={s.heading} className="border-t border-fill py-5 first:border-t-0">
        <h2 className="text-[17px] font-bold text-ink">{s.heading}</h2>
        {s.body.map((p, i) => <p key={i} className={cn('mt-2', infoText)}>{p}</p>)}
        {s.block}   {/* privacy만: TransferTable·HistoryTable, 위 여백 mt-3 유지 */}
      </section>
    ))}
  </Block>
  ```
  - privacy: `<InfoPage title="개인정보 처리방침" meta="시행일: 2026년 8월 7일 (제정: 2026년 6월 7일)">`. `TransferTable`의 `min-w-[34rem]`과 `overflow-x-auto`는 유지한다. 머리 행은 `border-b border-line`, 이전받는 자 셀은 `font-semibold text-ink`다.
  - terms: `<InfoPage title="이용약관" meta="시행일: 2026년 8월 9일 (제정: 2026년 6월 7일)">`. 조문 블록 다음에 `<InfoSection id="terms-history" title="개정 이력">`(표), 그다음 블록 밖 꼬리 문단 `문의: …`(Task 2 블록 밖 규칙)이 온다.
  - sitemap: `<InfoPage title="사이트맵">`. `PRIMARY`의 각 그룹은 `<InfoSection id={`sitemap-${i}`} title={group.heading}>`이다. 그 안은 `<ul>`이고, 각 항목은
    `<li className="border-t border-fill first:border-t-0"><Link href={l.href} className="flex items-center justify-between gap-2 py-3 text-[15px] font-semibold text-ink hover:text-brand">{l.label}<ChevronRight aria-hidden className="size-4 shrink-0 text-muted" /></Link></li>`다.
    `생활편의`는 `<InfoSection id="sitemap-life" title="생활편의">`다. 그룹마다 `<div className="border-t border-fill py-3 first:border-t-0">`를 두고, 그룹 링크(`text-[15px] font-bold text-ink hover:text-brand`)와 그 아래 `<ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">`(항목 `text-sm text-ink-sub hover:text-brand`, `item.live` 필터 유지)를 넣는다. `isBoardPublic()` 조건은 그대로다.

- [ ] **Step 1: 실패하는 테스트 작성**(`info-pages-structure.test.ts`에 추가):
  ```ts
  describe('privacy', () => {
    const h = r(createElement(PrivacyPage));
    it('메타 줄, 조문 15개가 한 블록 안 fill 구분선', () => {
      expect(h).toContain('<span class="block text-[13px] font-medium text-muted">시행일: 2026년 8월 7일 (제정: 2026년 6월 7일)</span>');
      expect(h.match(/<section class="border-t border-fill py-5 first:border-t-0"><h2 class="text-\[17px\] font-bold text-ink">/g)).toHaveLength(15);
      expect(h).toContain('min-w-[34rem]'); expect(h).toContain('overflow-x-auto');
      for (const b of NO) expect(h).not.toContain(b);
    });
  });
  describe('terms', () => {
    it('조문 블록 → 개정 이력 섹션 → 문의 줄 순서', () => {
      const h = r(createElement(TermsPage));
      expect(h.indexOf('border-t border-fill py-5')).toBeLessThan(h.indexOf('id="terms-history"'));
      expect(h.indexOf('id="terms-history"')).toBeLessThan(h.indexOf('문의: '));
      for (const b of NO) expect(h).not.toContain(b);
    });
  });
  describe('sitemap', () => {
    it('그룹 섹션 + 행 링크 + 생활편의 live만', () => {
      const h = r(createElement(SitemapPage));
      expect(h).toMatch(/<a class="flex items-center justify-between gap-2 py-3[^"]*" href="\/list">통합 실거래가<svg/);
      expect(h).toContain('id="sitemap-life"');
      for (const g of LIFE_GROUPS) for (const it of g.items.filter((x) => !x.live)) expect(h).not.toContain(`href="${it.href}"`);
      for (const b of NO) expect(h).not.toContain(b);
    });
  });
  ```
  `<a>`의 속성 순서(`class`/`href`)는 next/link 렌더에 맞춰 정규식을 조정해도 된다. 단언하는 값은 바꾸지 않는다. 숨은 항목 단언은 같은 href의 live 항목이 없을 때만 성립하므로, 실패하면 데이터를 확인한다.
- [ ] **Step 2: 실패 확인** — 같은 명령 → 새 `describe` FAIL
- [ ] **Step 3: 세 페이지 구현**. `SECTIONS`·`HISTORY_ROWS`·`TRANSFER_ROWS`·`PRIMARY` 상수의 글자는 손대지 않는다.
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/info-pages-structure.test.ts tests/components/info-pages-copy.test.ts` → PASS
- [ ] **Step 5: 커밋** — `git add 'app/(public)/privacy/page.tsx' 'app/(public)/terms/page.tsx' 'app/(public)/sitemap/page.tsx' tests/components/info-pages-structure.test.ts && git commit -m "feat(info): 처리방침·약관 조문 블록, 사이트맵 행 링크"`

---

### Task 4: FAQ — 주제 목차 + 섹션 앵커 + `FaqList` opt-in id

**Files:**
- Modify: `app/(public)/_components/faq.tsx`(`FaqList` props 두 개 추가)
- Create: `app/(public)/faq/_components/faq-toc.tsx`
- Modify: `app/(public)/faq/page.tsx`
- Test: `tests/components/faq-ssr.test.ts`(추가), `tests/components/info-pages-structure.test.ts`(`describe('faq')` 추가), `tests/e2e/info-pages.spec.ts`(신규)

**Interfaces:**
- Consumes: Task 1 `InfoHeader`.
- Produces:
  ```ts
  // app/(public)/_components/faq.tsx — FaqList에 opt-in 두 개
  export function FaqList({ items, title, variant, id, className }: {
    items: FaqItem[]; title?: string; variant?: FaqVariant;
    id?: string;          // block 전용: <Section id={id} titleId={`${id}-h`}>. 없으면 titleId="faq-h", id 속성 없음(지금 그대로)
    className?: string;   // block 전용: Section className으로 전달. 없으면 지금 그대로
  }): JSX.Element | null
  // 'cards' 분기는 두 prop을 무시한다(출력 불변).
  // app/(public)/faq/_components/faq-toc.tsx — 서버 컴포넌트, JS 없음
  export interface FaqTocItem { id: string; label: string }   // id = 'faq-apt' 등
  export function FaqTocChips({ items }: { items: FaqTocItem[] }): JSX.Element
  //  <nav aria-label="주제" className="sticky top-[72px] z-10 border-b border-line bg-surface lg:hidden">
  //    <div className="flex gap-1.5 overflow-x-auto px-4 py-2.5">
  //      <a href={`#${id}`} className="shrink-0 whitespace-nowrap rounded-chip bg-fill px-3 py-2 text-sm font-semibold text-ink-sub hover:text-ink">{label}</a> …
  export function FaqTocAside({ items }: { items: FaqTocItem[] }): JSX.Element
  //  <aside className="sticky top-[96px] hidden w-[220px] shrink-0 pt-8 lg:block">
  //    <nav aria-label="주제" className="max-h-[calc(100vh-112px)] overflow-y-auto rounded-section border border-line bg-surface p-2.5">
  //      <p className="px-3 py-1.5 text-[15px] font-bold text-ink">주제</p>
  //      <a href={`#${id}`} className="block rounded-chip px-3 py-[7px] text-sm text-ink-sub hover:bg-fill hover:text-ink">{label}</a> …
  ```
  - sticky 값의 근거: 사이트 헤더가 `sticky top-0` 72px(`nav.tsx` `h-[72px]`)이다. 칩 줄은 그 바로 아래에, 목차 블록은 24px 띄워 붙인다.
- 페이지 조립(`faq/page.tsx`, 데이터 줄 `stats`·`sections`·`allItems`와 `JsonLd`는 그대로):
  ```tsx
  const toc = sections.filter((s) => s.items.length > 0).map((s) => ({ id: `faq-${s.c}`, label: FAQ_CATEGORY_LABEL[s.c] }));
  <>
    <InfoHeader title="자주 묻는 질문" description="임장ON이 다루는 공공데이터를 어디서 받아 어떻게 정리하는지 모았습니다."
      meta={stats ? `답 속 숫자는 매일 새로 계산합니다 · ${stats.asOf} 기준` : undefined} />
    <FaqTocChips items={toc} />
    <div className="mx-auto max-w-[1180px] pb-16 md:px-6 lg:flex lg:items-start lg:gap-7">
      <FaqTocAside items={toc} />
      <article className="min-w-0 flex-1 md:max-w-[760px]">
        {sections.map(({ c, items }) => (
          <FaqList key={c} id={`faq-${c}`} className="scroll-mt-[140px] md:mt-8 lg:scroll-mt-24" items={items} title={FAQ_CATEGORY_LABEL[c]} variant="block" />
        ))}
      </article>
    </div>
    <JsonLd … />   {/* 그대로 */}
  </>
  ```
  설명 문장의 `break-keep`은 `PageHeader` 설명에 없으므로, 문장을 `<span className="break-keep">`으로 감싸 지금처럼 단어 단위 줄바꿈을 유지한다.

- [ ] **Step 1: 실패하는 테스트 작성**
  - `faq-ssr.test.ts`에 추가:
    ```ts
    it('block 기본(id 없음) 출력은 지금과 같다 — 허브·상세·시설 목록 보호', () => {
      const h = r(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], variant: 'block' }));
      expect(h).toMatch(/^<section aria-labelledby="faq-h" class="scroll-mt-24 mt-2\.5 border-y border-line bg-surface px-4 py-5 md:mt-12 md:border-0 md:bg-transparent md:p-0">/);
    });
    it('block + id·className: 섹션 앵커와 고유 제목 id, 클래스 병합', () => {
      const h = r(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], variant: 'block', id: 'faq-apt', title: '아파트 실거래가', className: 'scroll-mt-[140px] md:mt-8 lg:scroll-mt-24' }));
      expect(h).toMatch(/^<section id="faq-apt" aria-labelledby="faq-apt-h" class="[^"]*scroll-mt-\[140px\][^"]*md:mt-8 lg:scroll-mt-24"/);
      expect(h).toContain('<h2 id="faq-apt-h"'); expect(h).not.toContain('"faq-h"');
      const cls = h.match(/^<section [^>]*class="([^"]*)"/)![1].split(' ');
      expect(cls).not.toContain('scroll-mt-24'); expect(cls).not.toContain('md:mt-12');   // twMerge 병합으로 사라짐
    });
    it('cards는 id·className을 무시', () => {
      const h = r(createElement(FaqList, { items: [{ q: 'Q?', a: 'A' }], id: 'x', className: 'y' }));
      expect(h).toMatch(/^<section class="mt-12">/);
    });
    ```
  - `info-pages-structure.test.ts`에 `describe('faq')`를 추가한다. `vi.hoisted` `statsMock`과 `vi.mock('@/lib/faq/stats')`를 쓰고, `STATS`는 Task 1과 같은 값이다.
    ```ts
    it('섹션 14개 고유 앵커, 순서 = FAQ_PAGE_ORDER, 중복 faq-h 없음', async () => {
      statsMock.mockResolvedValue(STATS);
      const h = r(await FaqPage());
      const ids = [...h.matchAll(/<section id="(faq-[a-z-]+)" aria-labelledby="(faq-[a-z-]+)-h"/g)];
      expect(ids.map((m) => m[1])).toEqual(FAQ_PAGE_ORDER.map((c) => `faq-${c}`));
      for (const m of ids) expect(m[2]).toBe(m[1]);
      expect(h).not.toContain('id="faq-h"');
    });
    it('목차 둘(칩 줄·aside), 앵커만, 활성 표시 없음', async () => {
      statsMock.mockResolvedValue(STATS);
      const h = r(await FaqPage());
      expect(h.match(/<nav aria-label="주제"/g)).toHaveLength(2);
      const links = [...h.matchAll(/<a href="#(faq-[a-z-]+)"[^>]*>([^<]+)<\/a>/g)];
      expect(links.map((m) => m[1])).toEqual([...FAQ_PAGE_ORDER, ...FAQ_PAGE_ORDER].map((c) => `faq-${c}`));
      expect(links[0][2]).toBe('아파트 실거래가');
      for (const c of ['sticky top-[72px] z-10', 'lg:hidden', 'overflow-x-auto', 'sticky top-[96px] hidden w-[220px]', 'lg:block', 'max-h-[calc(100vh-112px)]']) expect(h).toContain(c);
      expect(h).toMatch(/<a href="#faq-[^"]+" class="[^"]*">/); // 첫 칩
      const toc = h.match(/<nav aria-label="주제"[\s\S]*?<\/nav>/g)!.join('');
      for (const bad of ['bg-brand-soft', 'aria-current', 'aria-pressed', '<button', 'shadow-']) expect(toc).not.toContain(bad);
    });
    it('기준일 메타 13px, 본문 열 760, 섹션 scroll-mt', async () => {
      statsMock.mockResolvedValue(STATS);
      const h = r(await FaqPage());
      expect(h).toContain('<span class="mt-1.5 block text-[13px] font-medium text-muted">답 속 숫자는 매일 새로 계산합니다 · 2026-12-08 기준</span>');
      expect(h).toContain('min-w-0 flex-1 md:max-w-[760px]'); expect(h).toContain('scroll-mt-[140px]');
      expect(h).toContain('"@type":"FAQPage"');
      for (const b of NO) expect(h).not.toContain(b);
    });
    it('stats null: 기준일 줄만 사라지고 섹션·목차는 그대로', async () => {
      statsMock.mockResolvedValue(null);
      const h = r(await FaqPage());
      expect(h).not.toContain('답 속 숫자는'); expect(h).not.toContain('text-[13px] font-medium text-muted');
      expect(h.match(/<section id="faq-/g)).toHaveLength(14);
      expect(h.match(/<a href="#faq-/g)).toHaveLength(28);
    });
    ```
    빈 카테고리 목차 제외는 별도 파일 `tests/components/faq-page-empty-category.test.ts`에 둔다(모의가 다른 테스트로 새지 않게). 부분 모의는 다음과 같다.
    ```ts
    vi.mock('@/lib/faq/data', async (importOriginal) => {
      const orig = await importOriginal<typeof import('@/lib/faq/data')>();
      return { ...orig, resolveFaq: (c: FaqCategory, s: FaqStats | null) => (c === 'park' ? [] : orig.resolveFaq(c, s)) };
    });
    ```
    단언: `#faq-park` 링크 0개, `id="faq-park"` 0개, `<a href="#faq-` 26개.
  - `tests/e2e/info-pages.spec.ts`(신규):
    ```ts
    const PATHS = ['/about', '/contact', '/data-source', '/faq', '/privacy', '/terms', '/sitemap'];
    for (const path of PATHS) test(`모바일 390: ${path} 가로 넘침 없음`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 }); await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.scrollingElement!.scrollWidth)).toBe(390);
    });
    test('모바일 FAQ 칩 → 섹션 제목이 칩 줄 아래에 보인다', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/faq');
      const chips = page.getByRole('navigation', { name: '주제' });
      await chips.getByRole('link', { name: '청약', exact: true }).click();
      await expect(page).toHaveURL(/#faq-subscription$/);
      const h2 = page.getByRole('heading', { level: 2, name: '청약', exact: true });
      const [hb, cb] = [await h2.boundingBox(), await chips.boundingBox()];
      expect(hb!.y).toBeGreaterThanOrEqual(cb!.y + cb!.height - 1);
    });
    test('데스크톱 1280: 목차 aside만 보이고 링크로 이동', async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 }); await page.goto('/faq');
      const nav = page.getByRole('navigation', { name: '주제' });
      await expect(nav).toHaveCount(1);   // 칩 줄은 lg:hidden이라 접근성 트리에서 빠진다
      await nav.getByRole('link', { name: '전기차 충전소' }).click();
      await expect(page.getByRole('heading', { level: 2, name: '전기차 충전소' })).toBeInViewport();
    });
    ```
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/faq-ssr.test.ts tests/components/info-pages-structure.test.ts tests/components/faq-page-empty-category.test.ts` → 새 테스트 FAIL, 기존 `faq-ssr` 4개는 PASS
- [ ] **Step 3: `FaqList` opt-in 구현** → `faq-ssr.test.ts` 전부 PASS. `grep -rn "FaqList\|<Faq \|CategoryFaq" app` 결과에서 `/faq` 말고는 `id`/`className`을 넘기는 곳이 없는지 확인한다.
- [ ] **Step 4: `faq-toc.tsx`·`faq/page.tsx` 구현**(Interfaces 그대로). `revalidate`·`metadata`·`JsonLd`는 그대로 둔다.
- [ ] **Step 5: 유닛 통과 확인** — Step 2 명령 + `tests/components/info-pages-copy.test.ts` → 전부 PASS(스냅샷 갱신 없이). 목차는 `stripToc`로 빠지므로 FAQ 스냅샷이 그대로여야 한다.
- [ ] **Step 6: e2e 확인** — `pnpm seed:e2e && pnpm exec dotenv -e .env.test -- playwright test tests/e2e/info-pages.spec.ts tests/e2e/faq-page.spec.ts --workers=1` → PASS. 기존 `faq-page.spec.ts`의 `getByText('아파트 실거래가는 어디서 가져오나요?')`가 하나만 잡히는지(목차 라벨 `아파트 실거래가`와 겹치지 않는지)도 이 실행으로 확인된다.
- [ ] **Step 7: 커밋** — `git add 'app/(public)/_components/faq.tsx' 'app/(public)/faq/page.tsx' 'app/(public)/faq/_components/faq-toc.tsx' tests/components/faq-ssr.test.ts tests/components/info-pages-structure.test.ts tests/components/faq-page-empty-category.test.ts tests/e2e/info-pages.spec.ts && git commit -m "feat(faq): 머리 띠 + 주제 목차(앵커만) + 섹션 블록, FaqList opt-in id"`

---

### Task 5: 404·500 — `ErrorState` B 토큰

**Files:**
- Modify: `components/error-state.tsx`, `app/not-found.tsx`, `app/error.tsx`
- Test: `tests/components/error-state-ssr.test.ts`(신규)

**Interfaces:**
- `ErrorState` props와 `ERROR_QUICK_LINKS`는 그대로다. 클래스만 바꾼다.
  - `main`: `grid min-h-[70vh] place-items-center px-4 py-16`(모바일 거터 16)
  - `Card`: `w-full max-w-md px-8 py-10 text-center` 유지(radius·테두리는 `Card` 기본. radius를 className으로 덮지 않는다)
  - 아이콘 원: `mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-brand-soft text-brand`
  - 코드: `mb-2 text-[13px] font-bold tracking-wide text-muted tabular-nums`
  - h1: `text-2xl font-extrabold tracking-[-0.03em] text-ink`
  - 설명: `mt-3 text-sm leading-relaxed text-ink-sub`
  - 바로가기: `inline-flex items-center justify-center rounded-field border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-fill`
  - 오류 코드: `mt-6 text-[13px] text-muted`
- `not-found.tsx` 홈 링크: `bg-[var(--color-blue)]`를 `bg-brand`로 바꾼다(나머지 클래스 유지). `error.tsx` 홈 링크: `border-line bg-surface text-ink hover:bg-fill`. `Button`(primary) `다시 시도`는 그대로다.

- [ ] **Step 1: 실패하는 테스트 작성** — `error-state-ssr.test.ts`:
  ```ts
  it('404: 토큰 유틸리티만, 13px 코드, 홈 brand 버튼', () => {
    const h = r(createElement(NotFound));
    expect(h).toContain('bg-brand-soft text-brand'); expect(h).toContain('text-[13px] font-bold tracking-wide text-muted');
    expect(h).toMatch(/<a class="[^"]*bg-brand [^"]*hover:bg-brand-strong[^"]*" href="\/">홈으로<\/a>/);
    expect(h).toContain('rounded-card border border-line bg-surface');
    for (const b of ['var(--color-', 'font-black', 'bg-white', 'text-xs', 'text-[11px]', 'shadow-']) expect(h).not.toContain(b);
  });
  it('500: 오류 코드 13px muted, 홈 secondary, 바로가기 3개', () => {
    const h = r(createElement(ErrorPage, { error: Object.assign(new Error('x'), { digest: 'd1' }), reset: () => {} }));
    expect(h).toContain('<p class="mt-6 text-[13px] text-muted">오류 코드: d1</p>');
    expect(h.match(/rounded-field border border-line bg-surface/g)!.length).toBeGreaterThanOrEqual(4);
    for (const b of ['var(--color-', 'font-black', 'bg-white']) expect(h).not.toContain(b);
  });
  ```
  `vi.mock('@/lib/stale-chunk', () => ({ isStaleChunkError: () => false, reloadIfStaleChunk: () => false }))`로 SSR 렌더를 고정한다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/error-state-ssr.test.ts` → FAIL
- [ ] **Step 3: 구현**(위 클래스)
- [ ] **Step 4: 통과 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/components/error-state-ssr.test.ts tests/components/info-pages-copy.test.ts` → PASS
- [ ] **Step 5: 커밋** — `git add components/error-state.tsx app/not-found.tsx app/error.tsx tests/components/error-state-ssr.test.ts && git commit -m "feat(error): 404·500 카드를 B 토큰으로"`

---

### Task 6: 전체 검증(스펙 §6)

**Files:** 코드 변경은 없다. 실패하면 원인 태스크로 돌아가 고친다.

- [ ] **Step 1: 정적 검사** — `pnpm lint && pnpm exec tsc --noEmit` → 0 errors. 그다음 `grep -rn "var(--color-\|font-black\|bg-white" 'app/(public)/'{about,contact,data-source,faq,privacy,terms,sitemap} 'app/(public)/_components/info-page.tsx' components/error-state.tsx app/not-found.tsx app/error.tsx` → 0건이어야 한다. `app/(public)/_components/faq.tsx`의 `'cards'` 분기는 다른 템플릿 몫이라 대상이 아니다.
- [ ] **Step 2: 유닛·통합** — `pnpm test` → 전부 PASS. `info-pages-copy` 스냅샷이 Task 1 커밋 이후 바뀌지 않았는지 `git diff <Task1 커밋> -- tests/components/__snapshots__/info-pages-copy.test.ts.snap`으로 확인한다(빈 diff). briefing 병렬 집계 flake(기존부터 있음)는 단독으로 다시 돌려 구분한다.
- [ ] **Step 3: 빌드** — `pnpm build` → 성공. ci.yml에 build가 없으므로 여기서만 잡힌다. `/faq`가 ISR(`revalidate` 1d)로, 나머지가 정적(○)으로 나오는지 빌드 표에서 본다.
- [ ] **Step 4: e2e** — `pnpm seed:e2e && pnpm test:e2e:local` → 전부 PASS. 특히 `info-pages`(새 9개), `faq-page`, `amenity-hidden`(404 상태), `mobile-nav`를 본다. 실패하면 셀렉터를 역할·텍스트 기준으로 고친다. 문구는 바꾸지 않는다.
- [ ] **Step 5: 실데이터 스크린샷** — 운영 DB 읽기 전용 터널로 로컬 dev를 띄운다. 절차는 메모리 `feedback_readonly_tunnel_qa`를 따른다. env 파일은 `.env.qa.local`이고, 시작 전에 UPDATE가 25006으로 막히는지 확인한다. Playwright MCP로 다음을 **1280·1024·768·390**에서 전체 페이지로 찍는다: `/faq`, `/about`, `/contact`, `/data-source`, `/privacy`, `/terms`, `/sitemap`, `/없는-경로`(404). `/faq` 두 장(1280·390)은 시안 두 파일과 나란히 비교한다. 500은 dev에서 일부러 낼 경로가 없으므로 유닛 렌더로 대신한다.
  - 확인 항목:
    - (a) 390에서 7개 정적 페이지 모두 `document.scrollingElement.scrollWidth === 390`이다. 개인정보 국외 이전 표가 블록 안에서만 가로 스크롤되고, FAQ 칩 줄이 줄 안에서 가로 스크롤된다.
    - (b) 768에서 FAQ는 칩 줄 + 한 열이다. 섹션은 둥근 흰 블록이고 제목은 블록 밖에 있다. 1024·1280에서는 왼쪽 220 목차 블록이 sticky로 붙고, 본문 열은 760 이하다. 1024×600처럼 낮은 창에서는 목차 블록 안이 스크롤된다.
    - (c) 390 FAQ에서 칩을 눌러 이동하면 섹션 제목이 sticky 헤더 + 칩 줄 아래에 보인다. 1280 목차의 마지막 항목(`전기차 충전소`)도 같다. 브라우저 뒤로 가기로 위치가 돌아오는지 본다(기본 동작).
    - (d) 정적 페이지 본문 열의 왼쪽 선이 머리 띠 h1의 왼쪽 선과 맞다(1280에서 24px 거터).
    - (e) 다른 템플릿이 바뀌지 않았는지 본다. `/apt`(허브 FAQ block), `/medical/hospital`(시설 목록 FAQ block), `/finance`(FAQ cards)를 1280에서 한 장씩 확인한다.
  - 키보드: FAQ 칩·목차 링크·`details` 요약을 Tab/Enter로 이동하고 연다. 포커스 링이 보이는지 확인하고, 목차 링크로 이동한 뒤 다음 Tab이 그 섹션 안에서 시작하는지 본다. 사이트맵 행 링크, 404 버튼·바로가기도 같다.
  - `prefers-reduced-motion`: 이 PR은 애니메이션을 더하지 않는다. FAQ 화살표 회전(`transition-transform`)은 기존 그대로다.
  - 끝나면 터널과 dev 서버를 끄고 `.env.qa.local`을 지운다.
- [ ] **Step 6: 대비** — Playwright `getComputedStyle`로 실제 색을 읽고 대비를 계산한다. 대상은 다음과 같다. 메타 줄(`muted`/`surface`, 5.11), 목차 링크(`ink-sub`/`surface`, hover `ink-sub`/`fill`), 칩(`ink-sub`/`fill`), 표 라벨 th(`muted`/`surface`), 면책 블록 글자(`muted`/`fill-subtle`), 블록 밖 꼬리 문단(`muted`/`bg`, 4.69), 사이트맵 하위 링크(`ink-sub`/`surface`), 404 아이콘(`brand`/`brand-soft`, 비글자라 3:1 기준), 오류 코드(`muted`/`surface`)다. 4.5 이상(아이콘은 3 이상)인지 PR 본문에 적는다. §2.1 표에 있는 쌍은 표 값을 인용한다.
- [ ] **Step 7: 결과 보고** — 스크린샷(시안 대조 포함)과 위 체크 결과를 사용자에게 보고하고 승인을 기다린다. PR은 base를 스택 앞 브랜치로 해서 연다. 머지는 곧 배포이므로 앞 PR 머지·rebase와 사용자 승인 전에는 머지하지 않는다.

---

## 시안과 다른 문구(운영 유지) — 컨트롤러 결정용

| # | 위치 | 시안 | 운영(유지) |
|---|---|---|---|
| 1 | FAQ 모바일 칩 라벨 | `아파트`·`오피스텔`·`연립·다세대`(축약) | `FAQ_CATEGORY_LABEL` 그대로(`아파트 실거래가`·`오피스텔 실거래가`·`연립·다세대 실거래가`…) |
| 2 | FAQ 질문 | `이번 달 거래가 왜 적게 보이나요?` 외 예시 | `resolveFaq(c, stats)` 운영 문항 전체 |
| 3 | FAQ 기준일 | `2026-12-08 기준`(고정) | `{stats.asOf} 기준`, stats가 없으면 줄 자체 없음 |
| 4 | FAQ 목차 머리 | `주제` | **시안 문구를 들인다**(이 PR에서 새로 보이는 유일한 글자, 목차 판단 참고) |
| 5 | 그 밖 정적 페이지 | (시안 없음) | 모든 문장·표·링크 그대로(Task 1 스냅샷이 보장) |

표현만 바뀌고 문구는 그대로인 항목: h1이 `font-black` 30에서 `PageHeader` 25/32 extrabold로 바뀐다(시안 25/30). `/faq` 기준일은 12px에서 13px로 커진다. 데이터 출처 분류 이름은 작은 대문자 라벨에서 섹션 제목으로 바뀐다. 본문 문단은 16px ink에서 15px ink(lh 1.6)로 바뀐다. 404 코드는 12px, 오류 코드는 11px에서 13px로 커진다. 데이터 출처 첫 문장은 본문에서 머리 띠 설명으로 옮긴다(h1 바로 아래라는 순서는 같다).

시안에서 들여오지 않거나 바꿔 들여오는 비문구 결정(컨트롤러 확인 권장, 구현은 진행):
- **목차 활성 표시 없음:** 시안의 `아파트 실거래가` 활성 면과 모바일 활성 칩은 스크롤 스파이가 필요해 넣지 않는다(PR4 선례). 앵커 링크만 넣는다.
- **섹션 id 신설:** 지금 `/faq` 섹션에는 앵커가 없다. 목차가 가리킬 `id="faq-{category}"`를 새로 붙인다. 마크업만 더하고 동작은 바꾸지 않는다. 이 id를 외부에서 링크하게 되면 이후 바꾸기 어려워지므로 이름을 카테고리 키로 고정했다.
- **목차 브레이크포인트 lg:** 시안은 1280만 보여 준다. 768에서 220 목차를 두면 본문이 472px라서 lg(1024)부터 aside로, 그 아래는 칩 줄로 둔다.
- **FAQ 답 상자 미적용:** 시안은 펼친 답을 fill-subtle 둥근 상자(15px ink-sub)에 넣는다. 이것은 공용 `FaqList block`의 답 모양을 바꾸는 일이라, T2·T3·T4 FAQ까지 함께 바뀐다. 그래서 이 PR에서는 지금 모양(14px ink, 상자 없음)을 유지한다. 들이려면 opt-in prop을 더하거나 전체 적용을 따로 결정해야 한다.
- **모바일 FAQ 섹션 제목 크기:** 시안은 블록 안 17px이고, `Section` 기본은 19px이다. 공용 `Section`을 따른다.
- **404·500 머리 띠 없음:** 루트 경계라 네비 없이 렌더되므로 가운데 흰 카드를 유지한다(화면 매핑표 아래 설명).
- **약관·처리방침은 조문 블록 하나:** 조문마다 블록을 두면 15개 블록이 이어져 무거워진다. 그래서 한 블록 안에 fill 구분선으로 나눈다. 약관의 `개정 이력`은 지금도 별도 섹션이므로 `InfoSection`으로 둔다.
- **사이트맵 행 끝 `ChevronRight`:** 밑줄 링크를 행 링크로 바꾸면서 이동 단서로 장식 아이콘(aria-hidden)을 더한다. 글자는 그대로다.
- **빵부스러기 없음:** 지금 정적 페이지에는 화면 빵부스러기가 없다(`/faq`는 JSON-LD만). 시안에도 없어서 더하지 않는다.
