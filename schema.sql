begin;
create schema academy;
create table public.students(id uuid primary key references auth.users on delete cascade,email text not null,approved boolean default false not null,admin boolean default false not null);
create function academy.register() returns trigger language plpgsql security definer set search_path='' as $$
begin
if new.email_confirmed_at is not null then
insert into public.students(id,email) values(new.id,new.email) on conflict(id) do update set email=excluded.email;
end if;
return new;
end $$;
create trigger verified after insert or update of email_confirmed_at,email on auth.users for each row execute function academy.register();
create function academy.manager() returns boolean stable language sql security definer set search_path='' as $$
select exists(select from public.students where id=auth.uid() and admin) $$;
create table public.courses(id bigint generated always as identity primary key,title text not null,category text not null,description text not null,price numeric(10,2) not null check(price>0),payment text default '' not null, published boolean default false not null);
create table public.lessons(id bigint generated always as identity primary key,course bigint not null references public.courses,title text not null,summary text not null check(length(trim(summary))>0),path text unique not null);
create table public.orders(id bigint generated always as identity primary key,student uuid default auth.uid() not null references public.students on delete cascade,course bigint not null references public.courses,reference text not null check(length(trim(reference)) between 3 and 150),paid boolean default false not null,created timestamptz default now(),unique(student,course));
create index on public.orders(course);
create index on public.lessons(course);
alter table public.students enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.orders enable row level security;
revoke all on public.students,public.courses,public.lessons,public.orders from anon,authenticated;
grant select on public.courses to anon,authenticated;
grant select on public.students,public.lessons,public.orders to authenticated;
grant update(approved) on public.students to authenticated;
grant insert,update on public.courses,public.lessons to authenticated;
grant insert(course,reference),update(paid),delete on public.orders to authenticated;
create policy roster on public.students for select to authenticated using(id=(select auth.uid()) or (select academy.manager()));
create policy approve on public.students for update to authenticated using((select academy.manager()));
create policy catalog on public.courses for select to anon,authenticated using(published);
create policy edit on public.courses to authenticated using((select academy.manager()));
create policy receipts on public.orders for select to authenticated using(student=(select auth.uid()));
create policy review on public.orders to authenticated using((select academy.manager()));
create policy buy on public.orders for insert to authenticated with check(student=(select auth.uid()) and not paid and exists(select from public.students where id=(select auth.uid()) and approved) and exists(select from public.courses where id=course and published and payment<>''));
create policy teach on public.lessons to authenticated using((select academy.manager()));
create policy learn on public.lessons for select to authenticated using(exists(select from public.orders o join public.students s on s.id=o.student where s.id=(select auth.uid()) and s.approved and o.paid and o.course=lessons.course));
insert into storage.buckets(id,name,public,allowed_mime_types) values('classes','classes',false,array['video/mp4','video/webm']);
create policy upload on storage.objects for insert to authenticated with check(bucket_id='classes' and (select academy.manager()));
create policy stream on storage.objects for select to authenticated using(bucket_id='classes' and exists(select from public.lessons where path=objects.name));
insert into public.courses(title,category,description,price,published) values
('Redes sociales','Contenido','Define tu audiencia, crea un calendario editorial y mide qué publicaciones generan conversaciones.',29,true),
('Pauta en redes sociales','Publicidad','Segmenta públicos, distribuye tu presupuesto y compara anuncios según su costo por resultado.',39,true),
('Plan de marketing','Estrategia','Convierte el diagnóstico de tu marca en objetivos, canales y acciones para los próximos 90 días.',49,true),
('Big Data','Datos','Explora grandes conjuntos de datos y transforma patrones de consumo en decisiones de negocio.',59,true);
commit;
