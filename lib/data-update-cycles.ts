/**
 * 데이터 갱신 주기 — /about 표와 홈 '데이터 출처·갱신 안내'가 같이 쓰는 단일 출처.
 * timer는 deploy/systemd/install-timers.sh의 OnCalendar(UTC) 그대로, cycle은 KST로 환산한 문구.
 * 타이머를 바꾸면 tests/lib/data-update-cycles.test.ts가 깨진다 — 문구도 함께 고칠 것.
 */
export interface UpdateCycle {
  data: string;
  provider: string;
  cycle: string;
  /** 정기 잡 이름. 수동 반영이면 null */
  job: string | null;
  timer?: string;
  /** 비공개 영역(상권·편의)만 true */
  amenityOnly?: boolean;
}

export const UPDATE_CYCLES: UpdateCycle[] = [
  { data: '아파트·오피스텔·연립다세대 실거래가', provider: '국토교통부', cycle: '매일 2회 (00시·04시)', job: 'transactions-daily', timer: '*-*-* 15,19:00:00' },
  { data: '청약·분양 공고와 청약 결과', provider: '한국부동산원·한국토지주택공사(LH)', cycle: '매일 1회 (03:30)', job: 'subscriptions', timer: '*-*-* 18:30:00' },
  { data: '아파트 관리비', provider: '국토교통부(K-apt)', cycle: '매일 1회 (02시)', job: 'apt-maintenance-cost', timer: '*-*-* 17:00:00' },
  { data: '건축물대장', provider: '국토교통부', cycle: '매일 1회 (06시)', job: 'building-register', timer: '*-*-* 21:00:00' },
  { data: '병원 진료시간', provider: '국립중앙의료원', cycle: '매주 일요일 (04시)', job: 'hospital-nemc', timer: 'Sat *-*-* 19:00:00' },
  { data: '약국 영업시간', provider: '국립중앙의료원', cycle: '매주 일요일 (08시)', job: 'pharmacy-nemc', timer: 'Sat *-*-* 23:00:00' },
  { data: '학교·어린이집·공원·주차장·전기차 충전소', provider: '교육부·보건복지부·행정안전부·한국환경공단', cycle: '매월 1일 (11시)', job: 'amenities', timer: '*-*-01 02:00:00' },
  { data: '학교 공시(학생·학급·교원)', provider: '한국교육학술정보원(학교알리미)', cycle: '매월 3일 (12시)', job: 'schoolinfo', timer: '*-*-03 03:00:00' },
  { data: '상권·편의시설', provider: '소상공인시장진흥공단', cycle: '매월 1일 (11시)', job: 'amenities', timer: '*-*-01 02:00:00', amenityOnly: true },
  { data: '서민금융 대출상품', provider: '서민금융진흥원', cycle: '매월 1회 (2일 05시)', job: 'loan', timer: '*-*-01 20:00:00' },
  { data: '전세보증 상품', provider: '한국주택금융공사', cycle: '매월 1회 (3일 05시)', job: 'jeonse-guarantee', timer: '*-*-02 20:00:00' },
  { data: '지하철역', provider: '국가철도공단', cycle: '분기 1회', job: 'subway', timer: '*-01,04,07,10-01 03:00:00' },
  { data: '병원·약국 기본 정보', provider: '건강보험심사평가원', cycle: '원 제공기관의 공개 파일 갱신 시 수동 반영', job: null },
];

/** 공개 상태에 맞춘 목록(상권·편의시설은 공개일 때만). */
export function updateCycles(amenityPublic: boolean): UpdateCycle[] {
  return UPDATE_CYCLES.filter((c) => amenityPublic || !c.amenityOnly);
}

/** 홈 '데이터 출처·갱신 안내' 요약 5행 — 같은 타이머를 가리킨다. */
export const HOME_UPDATE_ROWS: { data: string; provider: string; cycle: string; job: string; timer: string }[] = [
  { data: '아파트·오피스텔·연립다세대 실거래가', provider: '국토교통부', cycle: '매일 2회', job: 'transactions-daily', timer: '*-*-* 15,19:00:00' },
  { data: '청약·분양 공고', provider: '한국부동산원·LH', cycle: '매일', job: 'subscriptions', timer: '*-*-* 18:30:00' },
  { data: '병원 진료시간·약국 영업시간', provider: '국립중앙의료원', cycle: '매주', job: 'pharmacy-nemc', timer: 'Sat *-*-* 23:00:00' },
  { data: '학교 공시(학생·학급·교원)', provider: '학교알리미', cycle: '매월', job: 'schoolinfo', timer: '*-*-03 03:00:00' },
  { data: '어린이집·공원·주차장·충전소', provider: '각 공공기관', cycle: '매월', job: 'amenities', timer: '*-*-01 02:00:00' },
];
