-- F33 (rename to Ghonslo): new codes start with GN- instead of HZ-.
--   next_hz_code()      enquiry and hold codes: GN-5123
--   issue_invoices()    owner invoices: GN-INV-1101
--   (partner codes GN-PART-n: f28_add_hostels.sql, replayed by the bundle)
-- Old HZ- codes stay valid: rows are not changed, the app and the r/ page
-- accept both prefixes, and Fair Play matches by phone, not by code.
-- The function and sequence names keep "hz" (internal, never shown).
-- Safe to run again.

create or replace function public.next_hz_code() returns text
language sql volatile security definer set search_path = ''
as $$ select 'GN-' || nextval('public.hz_code_seq') $$;

create or replace function public.issue_invoices(p_month date default current_date) returns int
language plpgsql security definer set search_path = ''
as $$
declare
  m date := date_trunc('month', p_month)::date;
  r record;
  beds int;
  amt int;
  n int := 0;
begin
  for r in
    select o.* from public.owner_plans o join public.hostels h on h.id = o.hostel_id
    where h.status = 'live' and o.status <> 'paused' and coalesce(o.trial_ends, m) <= m + 4
      and not exists (select 1 from public.invoices i where i.hostel_id = o.hostel_id and date_trunc('month', i.due) = m)
  loop
    select count(*) into beds from public.beds b where b.hostel_id = r.hostel_id;
    amt := greatest(public.plan_price(beds) - r.credit, 0);
    insert into public.invoices (ref, hostel_id, beds, amount, due)
    values ('GN-INV-' || nextval('public.invoice_seq'), r.hostel_id, beds, amt, m + 4);
    update public.owner_plans set credit = greatest(credit - public.plan_price(beds), 0),
      status = case when status = 'trial' then 'active' else status end
    where hostel_id = r.hostel_id;
    n := n + 1;
  end loop;
  return n;
end $$;
