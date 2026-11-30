-- Hoko : site web d'une vitrine pro, vérifié par l'administrateur (SPEC.md, section 4 sexies).
--
-- - shops.site_web : le lien vérifié, seul affiché au public.
-- - shop_private.site_propose : le lien proposé par le pro, en attente ; lu par le pro et
--   l'administrateur seulement (règles existantes de shop_private).
-- Le pro propose par proposer_site ; l'administrateur valide ou refuse par decider_vitrine.

alter table public.shops
  add column site_web text
  constraint shops_site_web_format check (site_web is null or (char_length(site_web) <= 300 and site_web ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]{1,5})?(/[^\s<>"]*)?$'));

alter table public.shop_private
  add column site_propose text
  constraint shop_private_site_propose_format check (site_propose is null or (char_length(site_propose) <= 300 and site_propose ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]{1,5})?(/[^\s<>"]*)?$'));

/**
 * Le pro connecté propose le lien de sa vitrine. Vide : le lien est effacé aussitôt.
 * Même lien que celui déjà vérifié ou proposé : rien ne change. Sinon, le lien affiché est
 * retiré et le nouveau attend la vérification de l'administrateur.
 */
create function public.proposer_site(lien text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  s public.shops%rowtype;
  propose text;
  net text := trim(coalesce(lien, ''));
begin
  select * into s from public.shops where user_id = (select auth.uid()) for update;
  if not found then
    raise exception 'Vitrine introuvable.' using errcode = 'P0002';
  end if;
  select sp.site_propose into propose from public.shop_private sp where sp.shop_id = s.id;

  if net = '' then
    update public.shops set site_web = null where id = s.id;
    update public.shop_private set site_propose = null where shop_id = s.id;
    return;
  end if;
  if net is not distinct from s.site_web or net is not distinct from propose then
    return;
  end if;
  if char_length(net) > 300 or net !~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(:[0-9]{1,5})?(/[^\s<>"]*)?$' then
    raise exception 'Adresse invalide.' using errcode = '22023', hint = 'lien';
  end if;
  update public.shops set site_web = null where id = s.id;
  update public.shop_private set site_propose = net where shop_id = s.id;
end;
$$;
revoke execute on function public.proposer_site(text) from public, anon;
grant execute on function public.proposer_site(text) to authenticated;

-- Décision de l'administrateur : gestes existants, plus « valider_lien » et « refuser_lien ».
create or replace function public.decider_vitrine(vitrine_id uuid, geste text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  propose text;
begin
  if not private.is_admin() then
    raise exception 'Réservé à l''administrateur.' using errcode = '42501';
  end if;

  if geste = 'verifier' then
    update public.shops set verifie = true where id = vitrine_id;
  elsif geste = 'retirer_badge' then
    update public.shops set verifie = false where id = vitrine_id;
  elsif geste = 'activer' then
    update public.shops set statut = 'actif' where id = vitrine_id;
  elsif geste = 'suspendre' then
    update public.shops set statut = 'suspendu' where id = vitrine_id;
  elsif geste = 'valider_lien' then
    select sp.site_propose into propose from public.shop_private sp where sp.shop_id = vitrine_id for update;
    if propose is null then
      raise exception 'Aucun lien en attente.' using errcode = 'P0002';
    end if;
    update public.shops set site_web = propose where id = vitrine_id;
    update public.shop_private set site_propose = null where shop_id = vitrine_id;
  elsif geste = 'refuser_lien' then
    update public.shop_private set site_propose = null where shop_id = vitrine_id and site_propose is not null;
  else
    raise exception 'Geste inconnu : %', geste using errcode = '22023';
  end if;

  if not found then
    raise exception 'Vitrine introuvable.' using errcode = 'P0002';
  end if;
end;
$$;

-- Liste de l'administrateur : avec le lien affiché et le lien en attente, ces derniers en tête.
drop function public.vitrines_admin();
create function public.vitrines_admin()
returns table (
  id uuid,
  slug text,
  nom text,
  secteur text,
  ile text,
  commune text,
  statut text,
  verifie boolean,
  numero_tahiti text,
  telephone text,
  email text,
  annonces_en_ligne integer,
  creee_le timestamptz,
  site_web text,
  site_propose text
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Réservé à l''administrateur.' using errcode = '42501';
  end if;
  return query
    select s.id, s.slug, s.nom, s.secteur, s.ile, s.commune, s.statut, s.verifie,
           sp.numero_tahiti, sp.telephone, u.email::text,
           (select count(*)::integer from public.listings l where l.shop_id = s.id and l.statut = 'active'),
           s.created_at, s.site_web, sp.site_propose
      from public.shops s
      left join public.shop_private sp on sp.shop_id = s.id
      left join auth.users u on u.id = s.user_id
     order by (sp.site_propose is not null) desc, (s.statut = 'en_attente_paiement') desc, s.created_at desc
     limit 200;
end;
$$;
revoke execute on function public.vitrines_admin() from public, anon;
grant execute on function public.vitrines_admin() to authenticated;
