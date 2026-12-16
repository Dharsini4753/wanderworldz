create table public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (length(trim(customer_name)) between 2 and 120),
  customer_email text not null check (length(trim(customer_email)) <= 320),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (length(trim(message)) between 10 and 5000),
  created_at timestamptz not null default now(),
  constraint feedbacks_customer_email_format check (position('@' in customer_email) > 1)
);

create index feedbacks_created_at_idx on public.feedbacks (created_at desc);

alter table public.feedbacks enable row level security;

revoke all on public.feedbacks from anon, authenticated;
grant insert (customer_name, customer_email, rating, message)
  on public.feedbacks to anon, authenticated;
grant select, update, delete on public.feedbacks to authenticated;

create policy "Anyone can submit customer feedback"
  on public.feedbacks for insert to anon, authenticated
  with check (true);

create policy "Admins can read customer feedback"
  on public.feedbacks for select to authenticated
  using ((select public.wwz_is_admin()));

create policy "Admins can update customer feedback"
  on public.feedbacks for update to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));

create policy "Admins can delete customer feedback"
  on public.feedbacks for delete to authenticated
  using ((select public.wwz_is_admin()));
