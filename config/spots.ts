import type { ObservationSpot } from "@/types/constellation";

// 국내 관측지 후보 (15~20곳). lightPollution: 1(어두움/최상)~5(심한 광공해).
// 좌표·등급은 공개 다크스카이 정보 기반 근사값 (VIIRS 광공해 지도 참고, MVP 근사).
export const OBSERVATION_SPOTS: ObservationSpot[] = [
  { id: "yeongyang", name: "경북 영양 반딧불이 국제밤하늘보호공원", lat: 36.712, lng: 129.112, lightPollution: 1 },
  { id: "hwacheon", name: "강원 화천 조경철천문대", lat: 38.074, lng: 127.831, lightPollution: 1 },
  { id: "bonghwa", name: "경북 봉화 분천", lat: 36.965, lng: 128.911, lightPollution: 1 },
  { id: "yeongwol", name: "강원 영월 별마로천문대", lat: 37.183, lng: 128.462, lightPollution: 2 },
  { id: "sobaeksan", name: "충북 단양 소백산천문대", lat: 36.934, lng: 128.457, lightPollution: 2 },
  { id: "inje", name: "강원 인제 곰배령", lat: 38.058, lng: 128.174, lightPollution: 2 },
  { id: "jeongseon", name: "강원 정선 만항재", lat: 37.221, lng: 128.905, lightPollution: 2 },
  { id: "muju", name: "전북 무주 덕유산", lat: 35.861, lng: 127.747, lightPollution: 2 },
  { id: "hamyang", name: "경남 함양 지리산", lat: 35.522, lng: 127.724, lightPollution: 2 },
  { id: "sancheong", name: "경남 산청 웅석봉", lat: 35.411, lng: 127.873, lightPollution: 2 },
  { id: "pyeongchang", name: "강원 평창 청옥산", lat: 37.401, lng: 128.573, lightPollution: 2 },
  { id: "taebaek", name: "강원 태백 함백산", lat: 37.160, lng: 128.981, lightPollution: 2 },
  { id: "goheung", name: "전남 고흥 나로도", lat: 34.432, lng: 127.533, lightPollution: 3 },
  { id: "seogwipo", name: "제주 서귀포 1100고지", lat: 33.359, lng: 126.472, lightPollution: 3 },
  { id: "gapyeong", name: "경기 가평 축령산", lat: 37.757, lng: 127.351, lightPollution: 3 },
  { id: "pocheon", name: "경기 포천 광덕산", lat: 38.079, lng: 127.443, lightPollution: 3 },
  { id: "taean", name: "충남 태안 안면도", lat: 36.512, lng: 126.331, lightPollution: 4 },
  { id: "yeonggwang", name: "전남 영광 백수해안", lat: 35.277, lng: 126.418, lightPollution: 4 },
  // 남부·수도권 근교 다양화 (대도시별 근거리 옵션 확보)
  { id: "yangsan", name: "경남 양산 천성산", lat: 35.437, lng: 129.09, lightPollution: 3 },
  { id: "geochang", name: "경남 거창 감악산", lat: 35.681, lng: 127.923, lightPollution: 2 },
  { id: "namhae", name: "경남 남해 금산", lat: 34.741, lng: 127.982, lightPollution: 3 },
  { id: "biseul", name: "대구 달성 비슬산", lat: 35.72, lng: 128.523, lightPollution: 4 },
  { id: "mudeung", name: "광주 무등산", lat: 35.134, lng: 126.988, lightPollution: 4 },
  { id: "suncheon", name: "전남 순천 조계산", lat: 34.994, lng: 127.302, lightPollution: 3 },
  { id: "jinan", name: "전북 진안 운장산", lat: 35.903, lng: 127.42, lightPollution: 2 },
  { id: "boryeong", name: "충남 보령 오서산", lat: 36.417, lng: 126.652, lightPollution: 3 },
  { id: "yeoncheon", name: "경기 연천 고대산", lat: 38.132, lng: 127.079, lightPollution: 3 },
  { id: "ganghwa", name: "인천 강화 마니산", lat: 37.611, lng: 126.43, lightPollution: 3 },
];
