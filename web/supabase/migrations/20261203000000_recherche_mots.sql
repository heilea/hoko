-- Hoko : recherche plus tolérante (tour UX du 3 décembre 2026).
--
-- Avant : la phrase entière devait se trouver dans le titre, la commune, l'île ou le nom de la
-- catégorie. « voiture » ne trouvait pas un pick-up (catégorie « Véhicules »), « moto » ne
-- trouvait pas une Talaria, « scooter papeete » ne trouvait rien.
-- Maintenant :
--   - chaque mot est cherché séparément, et tous doivent être trouvés ;
--   - dans le titre, la description, la commune, l'île, et le nom ou la description de la catégorie ;
--   - les annonces qui contiennent elles-mêmes les mots passent avant celles trouvées
--     seulement par leur catégorie, puis les plus récentes d'abord.

-- Description de la catégorie Véhicules : les motos y sont aussi.
update public.categories
   set description = 'Voitures, motos, scooters, pick-up et pièces détachées.'
 where slug = 'vehicules';

-- L'index couvre maintenant aussi la description de l'annonce.
drop index if exists public.listings_recherche_idx;
create index listings_recherche_idx on public.listings
  using gin (private.sans_accents(titre || ' ' || description || ' ' || commune || ' ' || ile) extensions.gin_trgm_ops)
  where statut = 'active' and shop_id is null;

create or replace function public.rechercher_annonces(recherche text)
returns setof public.listings
language sql stable security invoker set search_path = ''
as $$
  with mots as (
    -- 6 mots au plus ; % et _ cherchés tels quels
    select array_agg('%' || replace(replace(replace(m, '\', '\\'), '%', '\%'), '_', '\_') || '%' order by length(m) desc) as motifs
      from (
        select m from unnest(regexp_split_to_array(private.sans_accents(trim(recherche)), '\s+')) as m
         where m <> '' limit 6
      ) x
  ),
  categories as (
    select c.id, private.sans_accents(c.nom || ' ' || c.description) as texte from public.categories c
  ),
  -- Candidates : le mot le plus long (le plus rare) se trouve dans l'annonce ou dans sa catégorie.
  -- Chercher les deux séparément puis les réunir garde l'index utilisable.
  candidates as (
    select a.id
      from public.listings a, mots
     where a.statut = 'active' and a.shop_id is null
       and private.sans_accents(a.titre || ' ' || a.description || ' ' || a.commune || ' ' || a.ile) like mots.motifs[1]
    union
    select a.id
      from public.listings a, mots
     where a.statut = 'active' and a.shop_id is null
       and a.category_id in (select c.id from categories c where c.texte like mots.motifs[1])
  ),
  notees as (
    select l.id,
           -- Chaque mot doit être dans l'annonce ou dans sa catégorie
           bool_and(t.annonce like p or c.texte like p) as trouvee,
           -- Tous les mots dans l'annonce elle-même : passe en premier
           bool_and(t.annonce like p) as directe
      from public.listings l
      join candidates k on k.id = l.id
      join categories c on c.id = l.category_id
      cross join lateral (select private.sans_accents(l.titre || ' ' || l.description || ' ' || l.commune || ' ' || l.ile) as annonce) t
      cross join mots
      cross join lateral unnest(mots.motifs) as p
     group by l.id
  )
  select l.*
    from public.listings l
    join notees n on n.id = l.id
   where n.trouvee
     and (l.expire_le is null or l.expire_le > now())
   order by n.directe desc, l.created_at desc
   limit 100;
$$;
