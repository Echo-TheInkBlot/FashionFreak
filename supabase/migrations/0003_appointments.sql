-- Service appointments: repairs, alterations, pressing, lettering, embroidery and drop-offs.
create type appointment_status as enum ('requested', 'confirmed', 'ready', 'picked_up', 'cancelled');

create table appointments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (length(name) between 1 and 120),
  email text not null check (length(email) between 3 and 200),
  phone text,
  services text[] not null check (array_length(services, 1) >= 1),
  details text not null check (length(details) <= 2000),
  needs_try_on boolean not null default false,
  dropoff_date date not null,
  dropoff_time time not null,
  pickup_earliest date not null,
  pickup_latest date not null,
  pickup_requested date,
  status appointment_status not null default 'requested',
  email_sent_at timestamptz,
  email_error text
);
create index appointments_dropoff_idx on appointments (dropoff_date, dropoff_time);

alter table appointments enable row level security;
-- Customers don't log in: the booking form writes with the service-role key on the server (bypasses RLS).
create policy "staff read appointments" on appointments for select using (is_staff());
create policy "staff update appointments" on appointments for update using (is_staff()) with check (is_staff());
