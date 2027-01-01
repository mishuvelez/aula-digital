begin;
create table public.site_menu (
 id bigint generated always as identity primary key,
 label text not null check(char_length(trim(label)) between 1 and 55),
 target text not null default '' check(char_length(target)<=1500),
 position double precision not null default 0,
 visible boolean not null default false,
 parent bigint,
 root_item boolean generated always as (parent is null) stored,
 needs_root boolean generated always as (true) stored,
 unique(id,root_item),
 foreign key(parent,needs_root) references public.site_menu(id,root_item) on delete restrict,
 slug text unique check(slug ~ '^[a-z0-9][a-z0-9-]{0,74}$'),
 heading text not null default '', body text not null default '',
 photo text not null default '', alt_text text not null default '',
 cta text not null default '', cta_url text not null default '',
 seo_title text not null default '', seo_description text not null default '',
 check((slug is null and target<>'') or (slug is not null and target='' and heading<>'')),
 check(id<>1 or (visible and parent is null and target='index.html'))
);
insert into public.site_menu(label,target,position,visible) values
('Inicio','index.html',10,true),('Servicios','html/servicios.html',20,true),('Cursos','html/cursos.html',30,true),('Próximos lanzamientos','html/lanzamientos.html',40,true);
alter table public.site_menu enable row level security;
revoke all on public.site_menu from public,anon,authenticated;
grant select on public.site_menu to anon,authenticated;
grant insert,update,delete on public.site_menu to authenticated;
create function academy.menu_parent_visible(p bigint) returns boolean language sql stable security definer set search_path='' as $$
 select p is null or exists(select 1 from public.site_menu where id=p and visible and parent is null)
$$;
revoke all on function academy.menu_parent_visible(bigint) from public;
grant execute on function academy.menu_parent_visible(bigint) to anon,authenticated;
create policy menu_public on public.site_menu for select to anon,authenticated using(visible and academy.menu_parent_visible(parent));
create policy menu_read on public.site_menu for select to authenticated using((select academy.manager()));
create policy menu_insert on public.site_menu for insert to authenticated with check((select academy.manager()));
create policy menu_update on public.site_menu for update to authenticated using((select academy.manager())) with check((select academy.manager()));
create policy menu_delete on public.site_menu for delete to authenticated using(id<>1 and (select academy.manager()));
commit;
select count(*) as menu_inicial from public.site_menu;
