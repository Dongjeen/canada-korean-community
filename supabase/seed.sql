-- 테스트용 게시글 (Supabase SQL Editor에서 실행)
-- 첫 줄의 닉네임을 내 닉네임으로 바꾸세요
with me as (
  select id from public.profiles where nickname = '내닉네임'
)
insert into public.posts (prov, board, title, body, price, author_id)
select v.prov, v.board::public.board_type, v.title, v.body, v.price, me.id
from me, (values
  ('AB','jobs','다운타운 카페 바리스타 구합니다 (주말 가능자)','주 4~5일, 오전 7시~오후 2시. 시급 $17.50 + 팁 분배. 경력 없어도 교육해 드립니다.',null),
  ('AB','jobs','NW 한식당 저녁 서버 구인 — 팁 좋아요','저녁 타임(오후 5~10시) 서버를 구합니다. 주 3~4일, 학생·워홀러 환영.',null),
  ('AB','market','아이폰 13 128GB 팝니다 — 배터리 89%','기스 거의 없는 상태 좋은 아이폰입니다. 다운타운 직거래.','$380'),
  ('AB','rent','다운타운 1베드 콘도 렌트 — 2월 1일 입주','벨트라인 지역 1베드룸 콘도. C-Train 역 도보 5분, 세탁기·건조기 인유닛.','$1,650/월'),
  ('AB','homestay','NW 홈스테이 — 식사 제공','가구 완비 개인 방, 아침·저녁 식사 제공. SAIT·캘거리대 버스 한 번에.','$950/월'),
  ('AB','free','어제 치누크 바람 실화인가요… 하루 만에 15도','패딩 입고 출근했는데 퇴근길엔 반팔 입은 사람이 있더라고요.',null),
  ('AB','qna','SIN 번호 발급, 캘거리 어디서 빨리 되나요?','어제 입국한 워홀러입니다. 덜 붐비는 Service Canada 지점이 있을까요?',null),
  ('AB','life','한국 운전면허 → 앨버타 면허 교환 후기','영사관 서류 준비부터 레지스트리 방문까지 정리해 둡니다.',null),
  ('BC','rent','리치먼드 룸렌트 — 스카이트레인 도보 7분','조용한 주택가 룸렌트입니다. 유틸·인터넷 포함, 가구 완비.','$850/월'),
  ('ON','market','이케아 책상+의자 세트 나눔합니다','이사 가면서 무료로 드립니다. 미시사가 픽업.','무료나눔')
) as v(prov, board, title, body, price);
