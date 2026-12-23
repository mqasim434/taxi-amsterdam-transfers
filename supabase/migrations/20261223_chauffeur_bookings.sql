create table if not exists public.chauffeur_bookings (
  id uuid primary key default gen_random_uuid(),
  status text not null,
  email text not null,
  amount numeric not null,
  pay_online boolean not null default false,
  class_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.chauffeur_bookings enable row level security;
