# AdSense 9차 P1 — `<main>` 중첩 제거 + 병원 탭 `dl` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 화면을 바꾸지 않고, 모든 공개 페이지의 `<main>`을 1개로 줄이고 병원 상세 탭의 이름표-값을 `dl/dt/dd`로 묶는다.

**Architecture:** `app/(public)/layout.tsx`의 `<main>`을 유일한 랜드마크로 남기고, 페이지와 레이아웃 컴포넌트 안쪽 `<main>`은 같은 클래스의 `<div>`로 바꾼다. 병원 탭 3개는 행 단위 `<div>/<span>` 쌍을 `<div><dt/><dd/></div>` 구조의 `<dl>`로 바꾼다. 클래스는 그대로 둬서 화면이 바뀌지 않게 한다.

**Tech Stack:** Next.js App Router, React Server Components, Tailwind, Vitest(SSR 렌더 테스트), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md` (W4, W5, G5)

**Branch:** `feat/adsense9-p1-markup`, base `origin/main`

## Global Constraints

- 화면 변화 없음. 클래스 문자열은 바꾸지 않고 태그만 바꾼다. `<dd>`의 기본 `margin-inline-start`는 `m-0` 클래스를 더해 없앤다.
- `app/(public)/layout.tsx`의 `<main>{children}</main>`은 유지한다.
- 완료 전 `pnpm lint`·`pnpm typecheck`·`pnpm test:unit`·`pnpm build`가 통과해야 한다. typecheck는 미사용 변수를 못 잡는다.
- 커밋은 이 플랜이 만들거나 고친 파일만 `git add <경로>`로 넣는다. `git add -A`나 `.`은 쓰지 않는다. 작업 폴더에 사용자의 미커밋 파일이 있다.

## Review Focus

- 데스크톱 레이아웃(`md:`·`lg:` 그리드)에서 `<main>`을 `<div>`로 바꾸면 `main` 태그 선택자에 기대던 CSS가 깨질 수 있다. → Task 1에서 `globals.css`의 `main` 선택자를 grep한다.
- 접근성: 랜드마크가 1개가 되어도 건너뛰기 링크(skip link) 대상이 그대로 동작해야 한다. → Task 1에서 `#main`·`href="#` 류 skip link를 grep해 대상 id가 레이아웃 `<main>`에 있는지 확인한다.
- `<dd>` 기본 여백 때문에 값이 오른쪽으로 밀릴 수 있다. → Task 2 테스트에서 `<dd class="m-0`를 단언한다.

---

### Task 1: 페이지·레이아웃 안쪽 `<main>`을 `<div>`로

**Files:**
- Modify: `app/(public)/_components/facility-detail-layout.tsx:55`
- Modify: `app/(public)/_components/facility-list-layout.tsx:66`
- Modify: `app/(public)/apt/[id]/page.tsx:267`, `app/(public)/villa/[id]/page.tsx:236`, `app/(public)/officetel/[id]/page.tsx:232`
- Modify: `app/(public)/subscription/[id]/page.tsx:133`, `app/(public)/subscription/page.tsx:82`, `app/(public)/list/page.tsx:76`, `app/(public)/jeonse-guarantee/[grntDvcd]/page.tsx:106`
- Test: `tests/components/single-main-landmark.test.ts` (새 파일)

- [ ] **Step 1: 실패하는 테스트 작성**

소스를 읽는 정적 테스트다. 페이지 전체를 렌더하면 DB가 필요하기 때문이다.

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { globSync } from 'glob';

describe('<main> 랜드마크는 (public)/layout.tsx 하나뿐', () => {
  it('layout 외 (public) 아래 tsx에 <main 태그가 없다', () => {
    const files = globSync('app/(public)/**/*.tsx').filter((f) => !f.endsWith('app/(public)/layout.tsx'));
    const offenders = files.filter((f) => /<main[\s>]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
  it('layout.tsx에는 <main>이 있다', () => {
    expect(readFileSync('app/(public)/layout.tsx', 'utf8')).toMatch(/<main[\s>]/);
  });
});
```

`glob` 패키지가 없으면 `node:fs`의 `readdirSync(..., { recursive: true })`로 바꾼다(Node 20+).

- [ ] **Step 2: 실패 확인**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/single-main-landmark.test.ts`
Expected: FAIL. offenders에 위 9개 파일이 나온다.

- [ ] **Step 3: 9개 파일의 `<main className=…>` / `</main>`을 `<div className=…>` / `</div>`로 바꾼다**

클래스는 그대로 둔다. 바꾸기 전에 `grep -rn "main" app/globals.css`와 skip link를 확인하고, `main` 태그 선택자가 있으면 같은 PR에서 해당 클래스 선택자로 옮긴다(Review Focus).

- [ ] **Step 4: 통과 확인**

Run: 같은 명령. Expected: PASS.
그리고 `pnpm exec dotenv -e .env.test -- vitest run tests/components`를 돌려, `<main`을 단언하던 기존 SSR 테스트가 있으면 `<div`로 기대값을 고친다.

- [ ] **Step 5: 커밋**

```bash
git add tests/components/single-main-landmark.test.ts app/(public)/_components/facility-detail-layout.tsx app/(public)/_components/facility-list-layout.tsx app/(public)/apt/[id]/page.tsx app/(public)/villa/[id]/page.tsx app/(public)/officetel/[id]/page.tsx app/(public)/subscription/[id]/page.tsx app/(public)/subscription/page.tsx app/(public)/list/page.tsx app/(public)/jeonse-guarantee/[grntDvcd]/page.tsx
git commit -m "fix(a11y): 페이지 안쪽 <main> 중첩 제거 — 랜드마크는 레이아웃 하나"
```

### Task 2: 병원 상세 탭 3개의 이름표-값을 `dl`로

**Files:**
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-facility.tsx`
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-operation.tsx`
- Modify: `app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-diagnosis.tsx`
- Test: `tests/components/hospital-tabs-ssr.test.ts` (기존 파일에 추가)

**변환 규칙:** "라벨 요소 + 값 요소"가 한 행인 곳(예: `hospital-tab-facility.tsx:28-29` 병상 행, `:41-42` 장비 행, `:54-55` 식대가산 행, 운영 탭 요일별 진료시간·점심·응급실·주차 행, 진료과목 탭 과목·전문의 수 행)은 다음처럼 바꾼다.
- 행을 감싸던 목록(`ul`/`div`)은 `dl`로 바꾼다.
- 각 행은 `div`(또는 `li`)를 `div`로 바꾼다.
- 라벨 `span`은 `dt`로, 값 `span`은 `dd className="m-0 …기존 클래스"`로 바꾼다.

목록 자체가 의미 있는 순서인 곳(진료과 나열)도 `dl`로 바꾼다. 문장형 텍스트("설립구분: 개인")는 `dl`의 한 행으로 바꾼다.

- [ ] **Step 1: 실패하는 테스트 추가**

`hospital-tabs-ssr.test.ts`에 지금 쓰는 픽스처로 각 탭을 렌더하는 케이스를 추가하고, 다음을 단언한다.
- 시설 탭: `<dt` 안에 `일반병상(일반)`, 그 행의 `<dd class="m-0`에 `195개`.
- 운영 탭: `<dt[^>]*>월</dt>` 다음 `<dd`에 `09:30 ~ 17:00`.
- 진료과목 탭: `<dt[^>]*>신경외과</dt>`.

픽스처 값은 파일에 이미 있는 것을 쓰고, 없으면 위 값을 넣는다.

- [ ] **Step 2: 실패 확인**

Run: `pnpm exec dotenv -e .env.test -- vitest run tests/components/hospital-tabs-ssr.test.ts`
Expected: 새 케이스 FAIL.

- [ ] **Step 3: 세 파일을 변환 규칙대로 바꾼다**

- [ ] **Step 4: 통과 확인**

Run: 같은 명령 + `pnpm exec dotenv -e .env.test -- vitest run tests/components/facility-detail-hospital-ssr.test.ts tests/components/hospital-hours-ssr.test.ts tests/components/hospital-diagnosis-dept-order-ssr.test.ts`
Expected: 모두 PASS. 스냅샷이 태그 변경으로만 바뀌었으면 `-u`로 갱신하고, diff에 텍스트 변화가 없음을 확인한다.

- [ ] **Step 5: 커밋**

```bash
git add "app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-facility.tsx" "app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-operation.tsx" "app/(public)/medical/hospital/[sigunguCode]/[id]/_components/hospital-tab-diagnosis.tsx" tests/components/hospital-tabs-ssr.test.ts tests/components/__snapshots__
git commit -m "refactor(medical): 병원 탭 이름표-값을 dl로 묶기(화면 동일)"
```

### Task 3: 전체 검증

- [ ] **Step 1:** `pnpm lint && pnpm typecheck && pnpm test:unit` → 모두 통과.
- [ ] **Step 2:** `pnpm build` → 성공.
- [ ] **Step 3:** `pnpm seed:e2e && pnpm test:e2e:local tests/e2e/facility-detail.spec.ts tests/e2e/apt-detail.spec.ts tests/e2e/list.spec.ts` → 통과.
- [ ] **Step 4:** 실데이터 화면 확인(읽기전용 터널, `feedback_readonly_tunnel_qa`). 병원 상세 1곳과 빌라 상세 1곳을 360px·1280px에서 캡처해 지금 운영 화면과 비교한다. 차이가 없어야 한다.
