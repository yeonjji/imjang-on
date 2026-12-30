# AdSense 9차 P6 — 상세 JSON-LD 출처 노드 정리 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 상세 페이지 JSON-LD에서 `Dataset`·`GovernmentOrganization` 독립 노드를 빼고, `WebPage.isBasedOn`을 원천 URL 문자열로 바꾼다.

**Architecture:** `provenanceNodes`가 `WebPage` 노드 하나만 담은 배열을 반환하게 한다. 반환 타입이 그대로 `Json[]`이라 호출처 14곳은 고치지 않아도 된다. 쓰이지 않는 `datasetSameAs` 인자를 없앤다.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md` (W7). 근거: 구글 Dataset 가이드는 dataset의 canonical(landing) 페이지에 적용하고, 파생 데이터는 `isBasedOn`으로 표현하라고 한다.

**Branch:** `feat/adsense9-p6-jsonld-provenance`, base `origin/main`

## Global Constraints

- `WebPage` 노드는 `@id`(`${url}#webpage`)·`url`·`name`·`inLanguage`·`mainEntity`·`license`·`dateModified?`를 유지한다.
  - `isBasedOn`은 `DATA_SOURCES[sourceId].url`(문자열)이다. url이 없으면 키를 생략한다.
  - `sourceOrganization`은 제거한다.
- 엔티티 노드(`Residence`·`Hospital`·`School`·`ChildCare`·`Park` 등), `BreadcrumbList`, `FAQPage`, 사이트 공통 `Organization`·`WebSite`는 바꾸지 않는다.
- 화면의 출처 캡션(`SourceCaption`·`MainSourceBlock`)은 바꾸지 않는다.
- 커밋은 고친 파일만 경로로 `git add`한다. 완료 전 lint·typecheck·test:unit·build가 통과해야 한다.

## Review Focus

- **`mainEntityOfPage` 참조:** 엔티티 노드의 `mainEntityOfPage: { '@id': '…#webpage' }`가 계속 존재하는 WebPage를 가리켜야 한다(끊긴 참조 금지). → Task 1 테스트.
- **url 없는 출처:** `DATA_SOURCES`의 `url?`가 비어 있는 출처에서 `isBasedOn: undefined`가 JSON에 남으면 안 된다. → Task 1 테스트.
- **`datasetSameAs`를 넘기는 호출처:** 0곳이어야 한다. 남아 있으면 typecheck가 잡는다. → Task 1 Step 4.
- **여러 JSON-LD 배열 병합:** 호출처가 `[...placeSchema, ...provenanceNodes(...)]`처럼 펼쳐 쓰므로, 배열 길이가 1로 줄어도 문제가 없어야 한다. → typecheck와 build로 확인.

---

### Task 1: `provenanceNodes`를 WebPage 단일 노드로

**Files:**
- Modify: `lib/seo/json-ld.tsx:239-295`
- Test: `tests/lib/json-ld-provenance.test.ts`

**Interfaces:**
- Produces:
  - `provenanceNodes(input: { url: string; name: string; sourceId: DataSourceId; entityId: string; dateModified?: string }): Json[]`: 길이 1, `[WebPage]`.
  - `aptProvenanceNodes(input: { url: string; name: string; dateModified?: string }): Json[]`: 같은 규칙.
- [ ] **Step 1: 테스트 수정**
  - `'WebPage·GovernmentOrganization·Dataset 3노드를 @id로 연결한다'` → `'WebPage 1노드, isBasedOn은 원천 URL'`로 바꾼다.
    - `nodes`는 길이 1이고 `@type`은 `WebPage`다.
    - `page.isBasedOn`이 `DATA_SOURCES['molit-rtms'].url`(`'https://rt.molit.go.kr'`)이다.
    - `'sourceOrganization' in page`는 false다.
    - `page.mainEntity['@id']`는 `${URL}#residence`다.
  - `'datasetSameAs는 전달 시에만…'` 케이스는 지운다.
  - `'sourceId로 출처 기관·데이터셋을 주입한다'` → `'sourceId의 url을 isBasedOn으로'`. `childcare`로 `page.isBasedOn === DATA_SOURCES['childcare'].url`을 단언하고, `Dataset`·`GovernmentOrganization` 노드가 없음을 단언한다.
  - 새 케이스 `url 없는 출처면 isBasedOn 키가 없다`: `DATA_SOURCES`에서 `url`이 없는 id를 하나 골라 쓴다. 없으면 이 케이스는 `Object.entries(DATA_SOURCES).filter(([,s]) => !s.url)`가 빈 경우 skip한다.
  - 새 케이스 `mainEntityOfPage 참조 유지`: `residenceSchema({ …, id: `${URL}#residence`, mainEntityOfPageId: `${URL}#webpage` })`의 `mainEntityOfPage['@id']`가 `provenanceNodes` WebPage의 `@id`와 같다.
- [ ] **Step 2: 실패 확인** — `pnpm exec dotenv -e .env.test -- vitest run tests/lib/json-ld-provenance.test.ts` → FAIL.
- [ ] **Step 3: 구현**
  - WebPage 객체만 반환한다.
  - `orgId`·`dsId` 지역변수와 `datasetSameAs` 인자를 지운다.
  - 주석을 새 계약으로 고친다: "출처는 isBasedOn URL 하나. Dataset 노드는 dataset canonical 페이지용이라 쓰지 않는다 — spec 2026-12-29 W7".
- [ ] **Step 4: 통과 확인** — 위 명령 → PASS. `pnpm typecheck` → 통과(`datasetSameAs` 호출처 0 확인).
- [ ] **Step 5: 커밋**
```bash
git add lib/seo/json-ld.tsx tests/lib/json-ld-provenance.test.ts
git commit -m "refactor(seo): 상세 JSON-LD 출처를 WebPage.isBasedOn URL로 — Dataset·GovOrg 노드 제거"
```

### Task 2: 전체 검증

- [ ] **Step 1:** `pnpm lint && pnpm test:unit && pnpm build` → 통과. 스냅샷에 JSON-LD가 들어간 테스트가 깨지면, diff가 Dataset·GovernmentOrganization 노드와 `sourceOrganization` 제거뿐인지 확인하고 갱신한다.
- [ ] **Step 2:** 실데이터 QA(읽기전용 터널). 아파트 84710·병원 52916·공원 12372의 `<script type="application/ld+json">`을 꺼내 다음을 확인한다.
  - `Dataset`이 0회다.
  - 엔티티 노드와 `BreadcrumbList`·`FAQPage`가 있다.
  - `mainEntityOfPage` 참조가 WebPage `@id`와 맞는다.
- [ ] **Step 3:** 배포 후 구글 리치 결과 테스트(사용자가 브라우저로 진행)에서 위 3개 URL의 엔티티·Breadcrumb·FAQ가 계속 인식되는지 PR 체크리스트에 남긴다.
