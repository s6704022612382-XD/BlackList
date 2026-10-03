drop policy if exists "Users can insert appeals" on public.appeals;
drop policy if exists "Authenticated users can insert own appeals" on public.appeals;

create policy "Authenticated users can insert own appeals"
on public.appeals for insert
to authenticated
with check (appellant_user_id = auth.uid());