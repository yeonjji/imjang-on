# AdSense 9차 대응 — 플랜 인덱스와 머지 절차

spec: `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md`
시안: https://claude.ai/artifact/5rJvJ7aL53VmQPkW7s9Z8g

| PR | 플랜 | 브랜치 | base | 건드리는 곳 |
|---|---|---|---|---|
| P0 | (완료, #400) | `feat/adsense-9th-p0-measure` | main | docs만 |
| P1 | `2026-12-29-adsense9-p1-markup.md` | `feat/adsense9-p1-markup` | main | `<main>` 9곳, 병원 탭 3개 |
| P2 | `2026-12-29-adsense9-p2-facility-summary.md` | `feat/adsense9-p2-facility-summary` | main | 시설 상세 6종 본문, 새 컴포넌트 3개 |
| P3 | `2026-12-29-adsense9-p3-villa-officetel.md` | `feat/adsense9-p3-villa-officetel` | **P2** | 빌라·오피스텔 페이지, 공용 표·주변 단지·FAQ·가이드·사이드바 |
| P4 | `2026-12-29-adsense9-p4-narrative.md` | `feat/adsense9-p4-narrative` | main | `lib/insights/*`, 시설 페이지 `generateMetadata` |
| P5 | `2026-12-29-adsense9-p5-guide-byline.md` | `feat/adsense9-p5-guide-byline` | main | 가이드 상세, 고지, 표기명, 소개 |
| P6 | `2026-12-29-adsense9-p6-jsonld-provenance.md` | `feat/adsense9-p6-jsonld-provenance` | main | `lib/seo/json-ld.tsx` |

## 같은 파일을 건드리는 PR

- **P1 ↔ P2·P3:** villa·officetel·시설 레이아웃의 `<main>` 줄과 본문 섹션은 서로 다른 줄이다. 머지 순서대로 rebase하면 자동 병합될 가능성이 높다.
- **P2 ↔ P4:** 시설 페이지 파일이 겹친다. P2는 본문 JSX를, P4는 `generateMetadata`를 고친다.
- **P3 ↔ P4:** P3는 villa·officetel 페이지를, P4는 `apt-loader.ts`를 고친다. 파일이 겹치지 않는다.

## 실행 순서

1. **작성:** P1 → P2 → P3 → P4 → P5 → P6 순서로 플랜을 실행한다. 한 번에 하나씩, subagent-driven이다.
2. **검증:** PR마다 lint·typecheck·test:unit·build·e2e·실데이터 QA를 마치고 PR을 연다. 머지는 하지 않는다.
3. **보고:** 6개 모두 끝나면 결과를 한 번에 보고하고 승인을 받는다.

## 머지 절차 (승인 후, 같은 날)

1. #400(P0) → P1 순서로 머지한다.
2. P2를 머지하기 **전에** P3 PR의 base를 main으로 바꾼다: `gh api -X PATCH repos/{owner}/{repo}/pulls/<P3번호> -f base=main`. 그다음 P2를 머지한다. 브랜치를 먼저 지우면 P3 PR이 자동으로 닫힌다.
3. P3 브랜치에서 `git rebase --onto origin/main <P2 끝 커밋> && git push --force-with-lease`를 하고, CI가 초록이 되면 머지한다.
4. P4 → P5 → P6 순서로 머지한다. 각각 직전 머지 후 `git rebase origin/main`을 하고 CI가 초록인지 본다.
5. 마지막 배포가 끝나면 박스의 `git log`로 배포 커밋을 확인한다(`project_ci_ubuntu_runner_pin`).
6. `docs/adsense/audit-2026-12/scripts/fetch.sh`로 운영 페이지를 다시 받고 `measure.py`를 돌린다. 기준선과 비교한 결과를 `docs/adsense/audit-2026-12/after-<날짜>.md`로 남긴다.
