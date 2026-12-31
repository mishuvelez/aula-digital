begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('catalogo','catalogo',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy catalog_upload on storage.objects for insert to authenticated
with check (bucket_id='catalogo' and (select academy.manager()) and name ~ '^(cursos|servicios)/[a-z0-9-]+\.(png|jpg|webp)$');
alter table public.courses add column image_path text check(image_path ~ '^(cursos/)?[a-z0-9-]+\.(png|jpg|webp)$');
update public.courses set image_path='cursos.png' where id in (1,2,3,4) and image_path is null;
create table public.services(
 id bigint generated always as identity primary key,
 title text not null check (length(trim(title)) between 1 and 120),
 description text not null check (length(trim(description)) between 1 and 500),
 image_path text not null check(image_path ~ '^(servicios/)?[a-z0-9-]+\.(png|jpg|webp)$'),
 published boolean not null default false);
alter table public.services enable row level security;
revoke all on public.services from anon,authenticated;
grant select on public.services to anon,authenticated;
grant insert(title,description,image_path,published),update(title,description,image_path,published) on public.services to authenticated;
create policy service_catalog on public.services for select to anon,authenticated using(published);
create policy manage_services on public.services for all to authenticated using((select academy.manager())) with check((select academy.manager()));
insert into public.services(title,description,image_path,published) values
('Impulsa tu marca','Cómo podemos impulsar tu marca con sesiones y asesorías online o presenciales','estrategia.jpg',true),
('Asesorías 1:1','Asesorías individuales de 60 minutos para revisar tu marca y comunicación','asesoria-creativa.jpg',true),
('Branding','Identidad de marca, dirección creativa, logotipo y manual de marca','identidad.jpg',true),
('Gestión de redes sociales','Gestión de redes sociales, estrategia digital, calendario y optimización de perfiles','contenido.jpg',true);
commit;
select count(*) as servicios from public.services;
