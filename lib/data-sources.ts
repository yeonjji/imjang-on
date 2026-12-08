// 데이터 출처 레지스트리 — 중앙 페이지(/data-source), 푸터, 섹션 인라인 캡션이 모두 참조하는 단일 출처.
// 새 데이터 소스를 추가하면 여기에만 한 줄 추가한다.

export type DataSourceId =
  | 'molit-rtms'
  | 'applyhome'
  | 'lh-presub'
  | 'hira'
  | 'nemc'
  | 'nemc-pharmacy'
  | 'neis'
  | 'childcare'
  | 'kepco-ev'
  | 'semas-store'
  | 'mois-park'
  | 'mois-parking'
  | 'mois-market'
  | 'subway'
  | 'mois-bdong'
  | 'kakao-local'
  | 'kinfa-loan'
  | 'hf-jeonse-guarantee'
  | 'molit-apt-complex'
  | 'kapt-maintenance-cost'
  | 'kedi-school-zone'
  | 'schoolinfo'
  | 'molit-building-register';

export type DataSourceCategory =
  | '부동산 거래'
  | '청약'
  | '의료'
  | '교육·보육'
  | '생활편의'
  | '교통'
  | '주거금융'
  | '공통';

export interface DataSource {
  id: DataSourceId;
  /** 제공기관 */
  provider: string;
  /** 데이터셋 명칭 */
  dataset: string;
  /** 공개 출처 URL (선택) */
  url?: string;
  category: DataSourceCategory;
}

export const DATA_SOURCES: Record<DataSourceId, DataSource> = {
  'molit-rtms': {
    id: 'molit-rtms',
    provider: '국토교통부',
    dataset: '실거래가 공개시스템 (아파트·오피스텔·연립다세대 매매·전월세)',
    url: 'https://rt.molit.go.kr',
    category: '부동산 거래',
  },
  applyhome: {
    id: 'applyhome',
    provider: '한국부동산원',
    dataset: '청약홈 분양정보',
    url: 'https://www.applyhome.co.kr',
    category: '청약',
  },
  'lh-presub': {
    id: 'lh-presub',
    provider: '한국토지주택공사(LH)',
    dataset: '사전청약·임대공고 정보',
    url: 'https://apply.lh.or.kr',
    category: '청약',
  },
  hira: {
    id: 'hira',
    provider: '건강보험심사평가원',
    dataset: '전국 병원·약국 정보',
    url: 'https://www.data.go.kr',
    category: '의료',
  },
  nemc: {
    id: 'nemc',
    provider: '국립중앙의료원',
    dataset: '전국 병·의원 찾기',
    url: 'https://www.data.go.kr/data/15000736/openapi.do',
    category: '의료',
  },
  'nemc-pharmacy': {
    id: 'nemc-pharmacy',
    provider: '국립중앙의료원',
    dataset: '전국 약국 정보 조회 서비스',
    url: 'https://www.data.go.kr/data/15000576/openapi.do',
    category: '의료',
  },
  neis: {
    id: 'neis',
    provider: '교육부',
    dataset: 'NEIS 학교 기본정보',
    url: 'https://open.neis.go.kr',
    category: '교육·보육',
  },
  childcare: {
    id: 'childcare',
    provider: '보건복지부(한국사회보장정보원)',
    dataset: '어린이집 정보공개',
    url: 'https://www.childcare.go.kr',
    category: '교육·보육',
  },
  'kepco-ev': {
    id: 'kepco-ev',
    provider: '한국환경공단',
    dataset: '전기차 충전소 정보',
    url: 'https://www.data.go.kr',
    category: '생활편의',
  },
  'semas-store': {
    id: 'semas-store',
    provider: '소상공인시장진흥공단',
    dataset: '상가(상권)정보',
    url: 'https://www.data.go.kr',
    category: '생활편의',
  },
  'mois-park': {
    id: 'mois-park',
    provider: '행정안전부',
    dataset: '전국도시공원표준데이터',
    url: 'https://www.data.go.kr',
    category: '생활편의',
  },
  'mois-parking': {
    id: 'mois-parking',
    provider: '행정안전부',
    dataset: '전국주차장표준데이터',
    url: 'https://www.data.go.kr',
    category: '생활편의',
  },
  'mois-market': {
    id: 'mois-market',
    provider: '행정안전부',
    dataset: '전국전통시장표준데이터',
    url: 'https://www.data.go.kr',
    category: '생활편의',
  },
  subway: {
    id: 'subway',
    provider: '국가철도공단',
    dataset: '도시철도역사 정보',
    url: 'https://www.data.go.kr',
    category: '교통',
  },
  'mois-bdong': {
    id: 'mois-bdong',
    provider: '행정안전부',
    dataset: '법정동코드',
    url: 'https://www.data.go.kr',
    category: '공통',
  },
  'kakao-local': {
    id: 'kakao-local',
    provider: '카카오',
    dataset: '로컬 API (주소 좌표 변환)',
    url: 'https://developers.kakao.com',
    category: '공통',
  },
  'kinfa-loan': {
    id: 'kinfa-loan',
    provider: '서민금융진흥원',
    dataset: '대출상품한눈에',
    url: 'https://www.kinfa.or.kr',
    category: '주거금융',
  },
  'hf-jeonse-guarantee': {
    id: 'hf-jeonse-guarantee',
    provider: '한국주택금융공사',
    dataset: '전세자금보증상품 추천서비스',
    url: 'https://www.hf.go.kr',
    category: '주거금융',
  },
  'molit-apt-complex': {
    id: 'molit-apt-complex',
    provider: '국토교통부',
    dataset: '공동주택 단지정보',
    url: 'https://www.data.go.kr/data/15058453/openapi.do',
    category: '부동산 거래',
  },
  'kapt-maintenance-cost': {
    id: 'kapt-maintenance-cost',
    provider: '국토교통부',
    dataset: '공동주택관리정보시스템(K-apt) 관리비 공개',
    url: 'https://www.data.go.kr/data/15057937/openapi.do',
    category: '부동산 거래',
  },
  'kedi-school-zone': {
    id: 'kedi-school-zone',
    provider: '재단법인 한국지방교육행정연구재단',
    dataset: '학구도(초등학교 통학구역)',
    url: 'https://www.data.go.kr/data/15099520/fileData.do',
    category: '교육·보육',
  },
  schoolinfo: {
    id: 'schoolinfo',
    provider: '한국교육학술정보원',
    dataset: '학교알리미 공시정보(학년별·학급별 학생 수)',
    url: 'https://www.schoolinfo.go.kr',
    category: '교육·보육',
  },
  'molit-building-register': {
    id: 'molit-building-register',
    provider: '국토교통부',
    dataset: '건축HUB 건축물대장정보',
    url: 'https://www.data.go.kr/data/15134735/openapi.do',
    category: '부동산 거래',
  },
};

/** 중앙 페이지 그룹 렌더 순서 */
export const DATA_SOURCE_CATEGORY_ORDER: DataSourceCategory[] = [
  '부동산 거래',
  '청약',
  '주거금융',
  '의료',
  '교육·보육',
  '생활편의',
  '교통',
  '공통',
];

/** 카테고리별로 묶어 순서대로 반환 (빈 카테고리 제외) */
export function dataSourcesByCategory(): Array<{ category: DataSourceCategory; sources: DataSource[] }> {
  return DATA_SOURCE_CATEGORY_ORDER.map((category) => ({
    category,
    sources: Object.values(DATA_SOURCES).filter((s) => s.category === category),
  })).filter((g) => g.sources.length > 0);
}

/** 캡션용 짧은 라벨 (제공기관명) */
export function sourceShortLabel(id: DataSourceId): string {
  return DATA_SOURCES[id].provider;
}

/** 청약 공고 카테고리 → 메인 출처. LH 사전청약은 LH, 그 외는 청약홈. */
export function subscriptionSource(category: string): DataSourceId {
  return category === 'LH_PRESUB' ? 'lh-presub' : 'applyhome';
}

/** 출처 URL의 호스트명(www. 제거). 블록의 "원본 {host}" 표기에 사용. */
export function sourceHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}

/** 카테고리별 블록 아이콘(정보 보조용, 장식 최소). */
const CATEGORY_ICON: Record<DataSourceCategory, string> = {
  '부동산 거래': '🏛️',
  청약: '📋',
  의료: '🏥',
  '교육·보육': '🏫',
  생활편의: '🏪',
  교통: '🚇',
  주거금융: '🏦',
  공통: '🗂️',
};

/** 메인 출처 블록 좌측 아이콘. */
export function sourceCategoryIcon(category: DataSourceCategory): string {
  return CATEGORY_ICON[category];
}
