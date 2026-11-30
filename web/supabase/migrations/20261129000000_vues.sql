-- Hoko : vues d'une annonce (SPEC.md, section 4 nonies).
--
-- Un seul compteur par annonce, sans date ni visiteur. Chaque affichage de la page dans un
-- navigateur ajoute une vue (un rechargement aussi). Seul le serveur du site (clé secrète)
-- appelle compter_vue ; l'annonceur lit les vues de ses annonces.

create table public.listing_vues (
  listing_id bigint primary key references public.listings (id) on delete cascade,
  vues bigint not null default 0 check (vues >= 0)
);

alter table public.listing_vues enable row level security;
create policy "vues : lecture par l'annonceur" on public.listing_vues
  for select to authenticated
  using (
    exists (select 1 from public.listings l where l.id = listing_id and l.user_id = (select auth.uid()))
    or private.is_admin()
  );

-- Ajoute une vue à une annonce en ligne (même règle que « Voir le numéro »). Rien sinon.
create function public.compter_vue(annonce_id bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.listings l
      left join public.shops s on s.id = l.shop_id
     where l.id = annonce_id
       and l.statut = 'active'
       and (l.expire_le is null or l.expire_le > now())
       and (l.shop_id is null or (s.statut = 'actif' and s.verifie))
  ) then
    return;
  end if;
  insert into public.listing_vues (listing_id, vues) values (annonce_id, 1)
    on conflict (listing_id) do update set vues = public.listing_vues.vues + 1;
end;
$$;
revoke execute on function public.compter_vue(bigint) from public, anon, authenticated;
grant execute on function public.compter_vue(bigint) to service_role;
