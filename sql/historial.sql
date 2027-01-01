begin;
create or replace function public.clear_admin_history(through_id bigint, expected_count bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare removed bigint;
begin
 if not exists (select 1 from public.students where id=auth.uid() and admin and approved) then
  raise exception 'Acceso restringido' using errcode='42501';
 end if;
 if through_id is null or expected_count is null or through_id<0 or expected_count<0 then
  raise exception 'Parámetros inválidos';
 end if;
 delete from public.admin_events where id<=through_id;
 get diagnostics removed = row_count;
 if removed<>expected_count then
  raise exception 'El historial cambió. Actualiza y vuelve a intentarlo.';
 end if;
 return removed;
end $$;
revoke all on function public.clear_admin_history(bigint,bigint) from public,anon,authenticated;
grant execute on function public.clear_admin_history(bigint,bigint) to authenticated;
commit;
select count(*) as registros,has_function_privilege('anon','public.clear_admin_history(bigint,bigint)','execute') as anonimo from public.admin_events;
