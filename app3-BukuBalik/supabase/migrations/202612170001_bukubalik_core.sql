-- BukuBalik core schema. Apply in Supabase SQL Editor or with Supabase CLI.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  campus text not null default '',
  major text not null default '',
  city text not null default '',
  whatsapp text,
  bio text,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, campus)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.raw_user_meta_data->>'campus',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.protect_profile_role()
returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user not in ('postgres','service_role') and not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ) then raise exception 'Only administrators can change roles'; end if;
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger before update on public.profiles
for each row execute procedure public.protect_profile_role();

create table if not exists public.book_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  subtitle text,
  author text not null,
  publisher text not null,
  edition text,
  year integer not null check (year between 1950 and 2100),
  isbn text,
  category text not null,
  condition text not null check (condition in ('seperti-baru','baik','cukup')),
  listing_type text not null check (listing_type in ('jual','tukar','jual-tukar')),
  price integer not null default 0 check (price >= 0),
  original_price integer,
  exchange_wish text,
  city text not null,
  campus text not null,
  description text not null,
  condition_notes text,
  image_url text,
  cover jsonb,
  whatsapp text,
  status text not null default 'aktif' check (status in ('aktif','terjual')),
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists book_listings_search_idx on public.book_listings using gin (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(author,'') || ' ' || coalesce(publisher,'')));
create index if not exists book_listings_category_idx on public.book_listings(category);
create index if not exists book_listings_price_idx on public.book_listings(price);
create index if not exists book_listings_seller_idx on public.book_listings(seller_id);

create table if not exists public.wishlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.book_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table if not exists public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  offered_book_id uuid not null references public.book_listings(id) on delete cascade,
  requested_book_id uuid not null references public.book_listings(id) on delete cascade,
  note text not null default '',
  status text not null default 'menunggu' check (status in ('menunggu','diterima','ditolak','dibatalkan','selesai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> owner_id)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  book_id uuid not null references public.book_listings(id),
  amount integer not null check (amount >= 0),
  method text not null default 'cod' check (method in ('cod','transfer','qris')),
  status text not null default 'menunggu-pembayaran' check (status in ('menunggu-pembayaran','diproses','selesai','dibatalkan')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.book_listings enable row level security;
alter table public.wishlists enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "Profiles are visible to authenticated users" on public.profiles;
drop policy if exists "Users read own profile and admins read all" on public.profiles;
create policy "Users read own profile and admins read all" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

 drop policy if exists "Active listings are public" on public.book_listings;
create policy "Active listings are public" on public.book_listings for select using (status = 'aktif' or seller_id = auth.uid() or public.is_admin());
drop policy if exists "Authenticated users create own listings" on public.book_listings;
create policy "Authenticated users create own listings" on public.book_listings for insert to authenticated with check (seller_id = auth.uid());
drop policy if exists "Owners update listings" on public.book_listings;
create policy "Owners update listings" on public.book_listings for update to authenticated using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());
drop policy if exists "Owners delete listings" on public.book_listings;
create policy "Owners delete listings" on public.book_listings for delete to authenticated using (seller_id = auth.uid() or public.is_admin());

create policy "Users manage own wishlist" on public.wishlists for all to authenticated using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy "Participants view exchange requests" on public.exchange_requests for select to authenticated using (requester_id = auth.uid() or owner_id = auth.uid() or public.is_admin());
create policy "Users create exchange requests" on public.exchange_requests for insert to authenticated with check (requester_id = auth.uid() and owner_id <> auth.uid());
create policy "Participants update exchange requests" on public.exchange_requests for update to authenticated using (requester_id = auth.uid() or owner_id = auth.uid() or public.is_admin()) with check (requester_id = auth.uid() or owner_id = auth.uid() or public.is_admin());

create or replace function public.guard_exchange_request_update()
returns trigger language plpgsql as $$
begin
  if (new.requester_id, new.owner_id, new.offered_book_id, new.requested_book_id) is distinct from
     (old.requester_id, old.owner_id, old.offered_book_id, old.requested_book_id) then
    raise exception 'Exchange participants and books cannot be changed';
  end if;
  if new.status is distinct from old.status and not public.is_admin() then
    if old.status <> 'menunggu' and new.status <> 'selesai' then
      raise exception 'This exchange request is already closed';
    elsif new.status = 'dibatalkan' and (auth.uid() <> old.requester_id or old.status <> 'menunggu') then
      raise exception 'Only the requester can cancel a pending request';
    elsif new.status in ('diterima','ditolak') and (auth.uid() <> old.owner_id or old.status <> 'menunggu') then
      raise exception 'Only the listing owner can accept or reject a pending request';
    elsif new.status = 'selesai' and (auth.uid() not in (old.requester_id, old.owner_id) or old.status <> 'diterima') then
      raise exception 'Only participants can complete an accepted exchange';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists guard_exchange_request_update_trigger on public.exchange_requests;
create trigger guard_exchange_request_update_trigger before update on public.exchange_requests
for each row execute procedure public.guard_exchange_request_update();
create policy "Participants view transactions" on public.transactions for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());
create policy "Buyer creates transaction" on public.transactions for insert to authenticated with check (buyer_id = auth.uid());
create policy "Participants update transactions" on public.transactions for update to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin()) with check (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.book_listings to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.wishlists, public.exchange_requests, public.transactions to authenticated;
grant insert, update, delete on public.book_listings to authenticated;

-- Validate that both books really belong to the exchange participants.
create or replace function public.validate_exchange_request_insert()
returns trigger language plpgsql as $$
begin
  if new.requester_id <> auth.uid() and not public.is_admin() then
    raise exception 'Requester must be the authenticated user';
  end if;
  if not exists (select 1 from public.book_listings b where b.id = new.offered_book_id and b.seller_id = new.requester_id and b.status = 'aktif') then
    raise exception 'Offered book must be an active listing owned by the requester';
  end if;
  if not exists (select 1 from public.book_listings b where b.id = new.requested_book_id and b.seller_id = new.owner_id and b.status = 'aktif') then
    raise exception 'Requested book must be an active listing owned by the recipient';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_exchange_request_insert_trigger on public.exchange_requests;
create trigger validate_exchange_request_insert_trigger before insert on public.exchange_requests
for each row execute procedure public.validate_exchange_request_insert();

-- Protect transaction participants and amounts from client-side tampering.
create or replace function public.guard_transaction_write()
returns trigger language plpgsql as $$
declare listing_seller uuid;
declare listing_price integer;
declare listing_status text;
begin
  if tg_op = 'INSERT' then
    if new.buyer_id <> auth.uid() and not public.is_admin() then
      raise exception 'Buyer must be the authenticated user';
    end if;
    select seller_id, price, status into listing_seller, listing_price, listing_status
      from public.book_listings where id = new.book_id;
    if listing_seller is null or listing_seller <> new.seller_id or listing_status <> 'aktif' or listing_price <> new.amount then
      raise exception 'Transaction details do not match an active book listing';
    end if;
    return new;
  end if;
  if (new.buyer_id, new.seller_id, new.book_id, new.amount, new.method) is distinct from
     (old.buyer_id, old.seller_id, old.book_id, old.amount, old.method) then
    raise exception 'Transaction parties, book, amount, and method are immutable';
  end if;
  if new.status is distinct from old.status and not public.is_admin() then
    if new.status = 'dibatalkan' and (auth.uid() <> old.buyer_id or old.status not in ('menunggu-pembayaran','diproses')) then
      raise exception 'Only the buyer can cancel a pending transaction';
    elsif new.status = 'diproses' and (auth.uid() <> old.seller_id or old.status <> 'menunggu-pembayaran') then
      raise exception 'Only the seller can process a pending transaction';
    elsif new.status = 'selesai' and (auth.uid() not in (old.buyer_id, old.seller_id) or old.status <> 'diproses') then
      raise exception 'Only transaction participants can complete a processed transaction';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists guard_transaction_write_trigger on public.transactions;
create trigger guard_transaction_write_trigger before insert or update on public.transactions
for each row execute procedure public.guard_transaction_write();
