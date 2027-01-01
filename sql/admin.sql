begin;
create table public.course_files(
 id bigint generated always as identity primary key,
 course bigint not null references public.courses,
 title text not null check(length(trim(title)) between 1 and 160),
 path text not null unique, created_at timestamptz not null default now()
);
alter table public.course_files enable row level security;
revoke all on public.course_files from public,anon,authenticated;
grant select,insert,update,delete on public.course_files to authenticated;
create policy file_manager on public.course_files for all to authenticated using((select academy.manager())) with check((select academy.manager()));
create policy file_student on public.course_files for select to authenticated using(exists(select 1 from public.orders o join public.students s on s.id=o.student where s.id=(select auth.uid()) and s.approved and o.paid and o.course=course_files.course));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('materiales','materiales',false,20000000,array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation']);
create policy docs_manager on storage.objects for all to authenticated using(bucket_id='materiales' and (select academy.manager())) with check(bucket_id='materiales' and (select academy.manager()));
create policy docs_student on storage.objects for select to authenticated using(bucket_id='materiales' and exists(select 1 from public.course_files f where f.path=objects.name));
alter table public.lessons add column sort_index integer not null default 0;
alter table public.orders add column confirmed_amount numeric(10,2), add column confirmed_at timestamptz;
grant update(confirmed_amount,confirmed_at) on public.orders to authenticated;
create table public.admin_events(id bigint generated always as identity primary key,actor uuid,entity text,record_id text,operation text,occurred_at timestamptz default now());
alter table public.admin_events enable row level security;
revoke all on public.admin_events from public,anon,authenticated;
grant select on public.admin_events to authenticated;
create policy view_events on public.admin_events for select to authenticated using((select academy.manager()));
create function academy.log_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if academy.manager() then
 insert into public.admin_events(actor,entity,record_id,operation) values(auth.uid(),tg_table_name,coalesce(new.id::text,old.id::text),tg_op);
 end if;
 return null;
end $$;
revoke all on function academy.log_change() from public,anon,authenticated;
create trigger log_admin after insert or update or delete on public.students for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.lessons for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.courses for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.course_files for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.services for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.orders for each row execute function academy.log_change();
create trigger log_admin after insert or update or delete on public.site_menu for each row execute function academy.log_change();
commit;
select count(*) as biblioteca from public.course_files;
