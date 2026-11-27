-- Account deletion (GDPR, PENDURA.md §4.9): a learner can erase their own account and every row
-- that hangs off it. Deleting from auth.users needs elevated rights, so it goes through a narrow
-- security-definer function that can only ever delete the caller.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();   -- cascades to profiles and all learner data
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
