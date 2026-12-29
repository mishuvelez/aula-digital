begin;
create table public.student_progress (
 student uuid not null default auth.uid() references public.students(id) on delete cascade,
 lesson bigint not null references public.lessons(id) on delete cascade,
 seconds integer not null default 0 check (seconds between 0 and 86400),
 completed boolean not null default false,
 primary key(student,lesson)
);
create index progress_by_lesson on public.student_progress(lesson);
alter table public.student_progress enable row level security;
revoke all on public.student_progress from anon, authenticated;
grant select,insert,update on public.student_progress to authenticated;
create policy own_progress on public.student_progress for all to authenticated
using (student=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson))
with check (student=(select auth.uid()) and exists(select 1 from public.lessons l where l.id=lesson));
select has_table_privilege('anon','public.student_progress','select') as public_read, relrowsecurity as protected from pg_class where oid='public.student_progress'::regclass;
commit;
