-- AI 사주 무료 맛보기 클릭 수 세기
-- Supabase > SQL Editor 에 통째로 붙여 넣고 Run. 이미 쓰는 프로젝트에 넣어도 돼요 (표 이름 saju_events).
-- 저장하는 건 이벤트 이름과 들어온 경로 두 가지뿐이에요. 생년월일·시간·결과는 받지 않아요.
-- 공개 키(anon)로는 한 줄 넣기만 돼요. 합계는 saju_counts() 함수로만 봐요.

create table if not exists public.saju_events (
  id         bigint generated always as identity primary key,
  day        date        not null default ((now() at time zone 'Asia/Seoul')::date),
  event      text        not null check (event in ('saju_view','saju_result','saju_share','saju_copy','saju_demand_click')),
  source     text        not null check (source in ('youtube','instagram','direct','other')),
  created_at timestamptz not null default now()
);
alter table public.saju_events enable row level security;
revoke all on public.saju_events from anon, authenticated;
grant insert (event, source) on public.saju_events to anon;
drop policy if exists saju_events_insert_only on public.saju_events;
create policy saju_events_insert_only on public.saju_events for insert to anon with check (true);
create index if not exists saju_events_day_idx on public.saju_events (day, event);

create or replace function public.saju_counts()
returns table (day date, event text, source text, n bigint)
language sql security definer set search_path = public stable as $$
  select day, event, source, count(*)::bigint from public.saju_events group by day, event, source order by day, event;
$$;
revoke all on function public.saju_counts() from public;
grant execute on function public.saju_counts() to anon;

-- 1월 7일 판단용 (SQL Editor): 잠금 버튼 클릭 / 결과 본 수
-- select sum(n) filter (where event='saju_demand_click') as demand, sum(n) filter (where event='saju_result') as results from public.saju_counts();
