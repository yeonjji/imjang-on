# AdSense 9차 대응 측정 (2026-12)

봇이 읽는 텍스트 기준으로 상세 페이지 구조를 잰다. 배포 전후에 같은 페이지 목록으로 돌려 비교한다.

```bash
scripts/fetch.sh /tmp/imjang-pages            # 운영 HTML 순차 수집(3초 간격, 버스트 금지)
python3 -I scripts/measure.py /tmp/imjang-pages/*.html
```

- `scripts/pages.txt`: 대상 페이지
- `baseline-2026-12-29.md`: 배포 전 기준선
- 설계: `docs/superpowers/specs/2026-12-29-adsense-9th-detail-shared-module-trim-design.md`
