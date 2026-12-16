-- WanderWorld persistence baseline.
-- Destination catalogs, travel rates used for calculations, and UI seed content
-- stay in src/data until the application is explicitly migrated to database reads.

create or replace function public.wwz_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  phone_country_code text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.wwz_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger wwz_on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.wwz_handle_new_user();

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.wwz_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.wwz_is_admin() from public, anon;
grant execute on function public.wwz_is_admin() to authenticated;

create policy "Admins can view their own allowlist row"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  user_id uuid not null references auth.users (id) on delete restrict,
  destination_id text,
  destination text not null,
  package_title text not null,
  travel_date date not null,
  guests integer not null check (guests > 0),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  phone_country_code text,
  status text not null default 'Upcoming'
    check (status in ('Confirmed', 'Upcoming', 'Completed', 'Cancelled')),
  payment_status text not null default 'advance_pending'
    check (payment_status in ('advance_pending', 'advance_submitted', 'advance_received', 'fully_paid')),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  advance_amount numeric(12,2) not null default 0 check (advance_amount >= 0),
  balance_amount numeric(12,2) not null default 0 check (balance_amount >= 0),
  currency text not null default 'INR',
  nights integer check (nights is null or nights >= 0),
  trip_days integer check (trip_days is null or trip_days > 0),
  rooms integer check (rooms is null or rooms > 0),
  stay_option_id text,
  stay_snapshot jsonb not null default '{}'::jsonb,
  selected_nearby text[] not null default '{}',
  estimate_snapshot jsonb not null default '{}'::jsonb,
  rates_snapshot jsonb not null default '{}'::jsonb,
  meal_preference jsonb not null default '{}'::jsonb,
  quote jsonb not null default '{}'::jsonb,
  quote_history jsonb not null default '[]'::jsonb,
  status_history jsonb not null default '[]'::jsonb,
  policy_accepted_at timestamptz,
  booked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index bookings_user_created_idx on public.bookings (user_id, created_at desc);
create index bookings_travel_date_idx on public.bookings (travel_date);
create index bookings_status_idx on public.bookings (status, payment_status);

create table public.booking_payment_submissions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reference text not null,
  amount numeric(12,2) check (amount is null or amount >= 0),
  status text not null default 'submitted'
    check (status in ('submitted', 'received', 'rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  admin_note text,
  created_at timestamptz not null default now()
);

create index booking_payment_submissions_booking_idx
  on public.booking_payment_submissions (booking_id, submitted_at desc);

create table public.booking_cancellation_requests (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null,
  days_before_travel integer not null check (days_before_travel >= 0),
  refund_eligible boolean not null default false,
  refund_amount numeric(12,2) not null default 0 check (refund_amount >= 0),
  status text not null default 'requested'
    check (status in ('requested', 'approved', 'rejected', 'refund_sent')),
  refund_reference text,
  refund_sent_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  booking_id uuid references public.bookings (id) on delete set null,
  destination_id text,
  destination text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null check (length(trim(comment)) > 0),
  helpful_count integer not null default 0 check (helpful_count >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reviews_public_created_idx on public.reviews (is_published, created_at desc);

create table public.user_favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('destination', 'explore_place')),
  target_id text not null,
  target_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table public.user_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  destination_id text not null,
  start_date date not null,
  end_date date not null,
  travellers integer not null check (travellers > 0),
  status text not null default 'upcoming' check (status in ('visited', 'upcoming')),
  rating integer check (rating is null or rating between 1 and 5),
  feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index user_trips_user_start_date_idx on public.user_trips (user_id, start_date desc);

create table public.business_settings (
  id boolean primary key default true check (id),
  business_name text not null default 'WanderWorld',
  advance_percent integer not null default 75 check (advance_percent between 10 and 100),
  upi_id text not null default '',
  free_cancellation_cutoff_days integer not null default 3 check (free_cancellation_cutoff_days between 0 and 30),
  refund_percent integer not null default 100 check (refund_percent between 0 and 100),
  reminder_days integer[] not null default array[7, 3, 1],
  cancellation_policy text not null default '',
  notifications jsonb not null default '{"newBooking":true,"advanceSubmitted":true,"cancellationRequests":true,"tripReminders":true,"quoteSent":true}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.business_settings (id) values (true) on conflict (id) do nothing;

create table public.package_rates (
  id boolean primary key default true check (id),
  rates jsonb not null default '{"vegMealsPerPersonPerDay":{"Budget":500,"Comfort":900,"Premium":1800},"nonVegPremiumPercent":20,"sightseeingPerPersonPerDay":400,"localVehiclePerDay":2500,"serviceChargePercent":0}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.package_rates (id) values (true) on conflict (id) do nothing;

create table public.stay_overrides (
  destination_id text primary key,
  options jsonb not null,
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute procedure public.wwz_set_updated_at();
create trigger bookings_set_updated_at before update on public.bookings
  for each row execute procedure public.wwz_set_updated_at();
create trigger booking_cancellation_requests_set_updated_at before update on public.booking_cancellation_requests
  for each row execute procedure public.wwz_set_updated_at();
create trigger reviews_set_updated_at before update on public.reviews
  for each row execute procedure public.wwz_set_updated_at();
create trigger business_settings_set_updated_at before update on public.business_settings
  for each row execute procedure public.wwz_set_updated_at();
create trigger package_rates_set_updated_at before update on public.package_rates
  for each row execute procedure public.wwz_set_updated_at();
create trigger stay_overrides_set_updated_at before update on public.stay_overrides
  for each row execute procedure public.wwz_set_updated_at();
create trigger user_trips_set_updated_at before update on public.user_trips
  for each row execute procedure public.wwz_set_updated_at();

alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_payment_submissions enable row level security;
alter table public.booking_cancellation_requests enable row level security;
alter table public.reviews enable row level security;
alter table public.user_favorites enable row level security;
alter table public.user_trips enable row level security;
alter table public.business_settings enable row level security;
alter table public.package_rates enable row level security;
alter table public.stay_overrides enable row level security;

revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;
grant select, insert, update on public.booking_payment_submissions to authenticated;
grant select, insert, update on public.booking_cancellation_requests to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.user_favorites to authenticated;
grant select, insert, update, delete on public.user_trips to authenticated;
grant select on public.business_settings, public.package_rates, public.stay_overrides to anon, authenticated;
grant insert, update, delete on public.business_settings, public.package_rates, public.stay_overrides to authenticated;

create policy "Users read their profile; admins read all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.wwz_is_admin()));
create policy "Users update their profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users read their bookings; admins read all"
  on public.bookings for select to authenticated
  using (user_id = (select auth.uid()) or (select public.wwz_is_admin()));
create policy "Users create their own unconfirmed bookings"
  on public.bookings for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'Upcoming'
    and payment_status = 'advance_pending'
  );
create policy "Admins update bookings"
  on public.bookings for update to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));
create policy "Admins delete bookings"
  on public.bookings for delete to authenticated
  using ((select public.wwz_is_admin()));

create policy "Users read their payment submissions; admins read all"
  on public.booking_payment_submissions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.wwz_is_admin()));
create policy "Users submit payment references for their bookings"
  on public.booking_payment_submissions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.user_id = (select auth.uid())
    )
  );
create policy "Admins review payment submissions"
  on public.booking_payment_submissions for update to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));

create policy "Users read their cancellation requests; admins read all"
  on public.booking_cancellation_requests for select to authenticated
  using (user_id = (select auth.uid()) or (select public.wwz_is_admin()));
create policy "Users request cancellation for their bookings"
  on public.booking_cancellation_requests for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'requested'
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.user_id = (select auth.uid())
    )
  );
create policy "Admins review cancellation requests"
  on public.booking_cancellation_requests for update to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));

create policy "Anyone can read published reviews"
  on public.reviews for select to anon, authenticated
  using (is_published);
create policy "Authors and admins can read unpublished reviews"
  on public.reviews for select to authenticated
  using (user_id = (select auth.uid()) or (select public.wwz_is_admin()));
create policy "Users submit unpublished reviews"
  on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and is_published = false);
create policy "Admins moderate reviews"
  on public.reviews for update to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));
create policy "Admins delete reviews"
  on public.reviews for delete to authenticated
  using ((select public.wwz_is_admin()));

create policy "Users manage their favorites"
  on public.user_favorites for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users manage their own trips"
  on public.user_trips for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Anyone can read business settings"
  on public.business_settings for select to anon, authenticated using (true);
create policy "Admins manage business settings"
  on public.business_settings for all to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));

create policy "Anyone can read package rates"
  on public.package_rates for select to anon, authenticated using (true);
create policy "Admins manage package rates"
  on public.package_rates for all to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));

create policy "Anyone can read stay overrides"
  on public.stay_overrides for select to anon, authenticated using (true);
create policy "Admins manage stay overrides"
  on public.stay_overrides for all to authenticated
  using ((select public.wwz_is_admin()))
  with check ((select public.wwz_is_admin()));
