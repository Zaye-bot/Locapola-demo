-- Support guest checkout without exposing orders through public table reads.
-- The server stores only a SHA-256 hash of the one-time guest access token.
alter table public.orders alter column user_id drop not null;
alter table public.orders add column if not exists access_token_hash text;

create unique index if not exists orders_access_token_hash_idx
on public.orders(access_token_hash)
where access_token_hash is not null;
