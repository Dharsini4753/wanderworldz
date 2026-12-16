create or replace function public.wwz_accept_booking_quote(booking_row_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_quote jsonb;
begin
  select quote into current_quote
  from public.bookings
  where id = booking_row_id
    and user_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Booking not found for this customer.';
  end if;

  if current_quote ->> 'status' <> 'sent' then
    raise exception 'This quote is no longer waiting for acceptance.';
  end if;

  update public.bookings
  set quote = jsonb_set(
    jsonb_set(current_quote, '{status}', '"accepted"'::jsonb),
    '{acceptedAt}',
    to_jsonb(now()::text),
    true
  )
  where id = booking_row_id;
end;
$$;

revoke all on function public.wwz_accept_booking_quote(uuid) from public, anon;
grant execute on function public.wwz_accept_booking_quote(uuid) to authenticated;
