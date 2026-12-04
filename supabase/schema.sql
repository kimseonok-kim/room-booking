-- 회의실 예약 테이블 (Supabase SQL Editor에서 한 번 실행)
-- 작성자: kimseonok

create extension if not exists btree_gist;

create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  room_id     text not null check (room_id in ('large', 'medium', 'small-a', 'small-b')),
  date        date not null,
  start_time  time not null,
  end_time    time not null,
  title       text not null check (char_length(btrim(title)) between 1 and 50),
  booker_name text not null check (char_length(btrim(booker_name)) between 1 and 20),
  created_at  timestamptz not null default now(),

  constraint valid_range check (end_time > start_time),
  constraint within_hours check (start_time >= '09:00' and end_time <= '19:00'),
  constraint half_hour_steps check (
    extract(minute from start_time) in (0, 30) and extract(second from start_time) = 0 and
    extract(minute from end_time)   in (0, 30) and extract(second from end_time)   = 0
  ),
  -- 같은 회의실에서 시간이 겹치는 예약을 DB가 거부한다 (동시 예약 방어)
  constraint no_overlap exclude using gist (
    room_id with =,
    tsrange(date + start_time, date + end_time) with &&
  )
);

create index if not exists bookings_date_idx on public.bookings (date);

-- 로그인 없이 사용: 누구나 조회·예약·수정·취소 가능
-- 최근 Supabase 프로젝트는 새 테이블에 API 역할 권한을 자동으로 주지 않으므로 명시한다
grant select, insert, delete on public.bookings to anon, authenticated;
-- 수정은 시간·제목·예약자만 (회의실·날짜·id는 바꿀 수 없음)
grant update (start_time, end_time, title, booker_name) on public.bookings to anon, authenticated;

alter table public.bookings enable row level security;

drop policy if exists "anyone can read"   on public.bookings;
drop policy if exists "anyone can insert" on public.bookings;
drop policy if exists "anyone can delete" on public.bookings;
drop policy if exists "anyone can update" on public.bookings;

create policy "anyone can read"   on public.bookings for select to anon, authenticated using (true);
create policy "anyone can insert" on public.bookings for insert to anon, authenticated with check (true);
create policy "anyone can delete" on public.bookings for delete to anon, authenticated using (true);
create policy "anyone can update" on public.bookings for update to anon, authenticated using (true) with check (true);

-- 실시간 반영
do $$
begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null;
end $$;
