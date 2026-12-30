"""상세 페이지를 봇이 읽는 텍스트 기준으로 측정한다 (spec 2026-12-29 §2 G1~G5).

사용: python3 -I scripts/measure.py <html 파일>...
  fetch.sh로 받은 원본 HTML을 넣는다. 결과는 마크다운 표로 출력한다.

열 정의
  본문      <main> 안 보이는 텍스트 글자 수(script/style/svg, main 안의 aside/nav, h2 제목 제외)
  공용      그중 공용 모듈 섹션(h2 제목 기준, SHARED_TITLES) 글자 수. FAQ는 페이지 고유 값이라 제외
  템플릿    TEMPLATE_PHRASES가 본문 + meta description에 나온 횟수 (G3)
  중복      같은 8토큰 구간이 본문에 다시 나온 횟수 — 이중 렌더 신호 (G4)
  main      <main 태그 수 (G5)
"""
import re
import sys
from html.parser import HTMLParser

SKIP = {'script', 'style', 'noscript', 'template', 'svg'}
# main 안이라도 내비게이션·사이드바는 본문이 아니다
NON_CONTENT = {'aside', 'nav', 'header', 'footer'}
VOID = {'br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'wbr', 'area', 'col'}

# 공용 모듈의 h2 제목. 개선 후 생기는 "이 ○○ 주변"은 접두어로 잡는다.
SHARED_TITLES = ('주변 아파트 실거래가', '근처 지하철역', '주변 생활 인프라', '관련 가이드',
                 '주변 단지 실거래가 비교', '오늘의 부동산 한입 브리핑')
SHARED_PREFIX = re.compile(r'^이 .+ 주변$')

TEMPLATE_PHRASES = ('생활 편의가 양호한 편입니다', '기본 생활 인프라를 갖췄습니다', '도보권 아파트 실거래가는')

# h2가 없는 끝 블록. 여기부터는 앞 섹션에 넣지 않는다(FAQ가 없으면 공용 모듈로 잘못 세어진다)
OWN_BREAKS = ('메인 데이터 출처',)
MIN_BODY = 300  # 이보다 짧으면 오류 페이지로 보고 측정하지 않는다

H2_MARK = '␞'  # h2 시작 표시용 문자(본문에 나오지 않는 기호)


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.main_depth = 0
        self.main_tags = 0
        self.tokens = []  # main 안 텍스트 조각
        self.description = ''
        self.h1 = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and a.get('name') == 'description':
            self.description = a.get('content') or ''
        if tag == 'h1':
            self.h1 += 1
        if tag == 'main':
            self.main_tags += 1
            self.main_depth += 1
        if tag in SKIP or (tag in NON_CONTENT and self.main_depth):
            self.skip += 1
        if tag == 'h2' and self.main_depth and not self.skip:
            self.tokens.append(H2_MARK)

    def handle_endtag(self, tag):
        if tag in SKIP or (tag in NON_CONTENT and self.main_depth):
            self.skip = max(0, self.skip - 1)
        if tag == 'main':
            self.main_depth = max(0, self.main_depth - 1)

    def handle_data(self, data):
        if self.skip or not self.main_depth:
            return
        d = data.strip()
        if d:
            self.tokens.append(d)


def is_shared(title):
    return title.startswith(SHARED_TITLES) or bool(SHARED_PREFIX.match(title))


def measure(path):
    p = Page()
    p.feed(open(path, encoding='utf-8').read())
    total = shared = 0
    title, expect_title, text = '', False, []
    for t in p.tokens:
        if t == H2_MARK:
            expect_title, title = True, ''
            continue
        if expect_title:  # h2 제목 자체는 세지 않는다
            title, expect_title = t, False
            continue
        if t in OWN_BREAKS:
            title = ''
        total += len(t)
        text.append(t)
        if title and is_shared(title):
            shared += len(t)
    if p.h1 == 0 or total < MIN_BODY:
        sys.exit(f'{path}: 상세 페이지가 아닌 것 같다(h1 {p.h1}개, 본문 {total}자). 오류 페이지를 받았는지 확인할 것')
    body = ' '.join(text)
    template = sum(body.count(x) + p.description.count(x) for x in TEMPLATE_PHRASES)
    # 이중 렌더: 구분 기호만 있는 조각을 빼고 8토큰 창이 다시 나오는지 본다
    words = [t for t in text if re.search(r'[0-9A-Za-z가-힣]', t)]
    seen, dup, n = {}, 0, 8
    for i in range(len(words) - n + 1):
        key = tuple(words[i:i + n])
        if key in seen and i - seen[key] >= n:
            dup += 1
        seen.setdefault(key, i)
    return total, shared, template, dup, p.main_tags


def main(files):
    print('| 페이지 | 본문 | 공용 | 공용 비율 | 템플릿 | 중복 | main |')
    print('|---|---:|---:|---:|---:|---:|---:|')
    for f in files:
        total, shared, template, dup, mains = measure(f)
        ratio = f'{shared * 100 / total:.1f}%'
        name = re.sub(r'\.html$', '', f.rsplit('/', 1)[-1])
        print(f'| {name} | {total:,} | {shared:,} | {ratio} | {template} | {dup} | {mains} |')


if __name__ == '__main__':
    main(sys.argv[1:])
