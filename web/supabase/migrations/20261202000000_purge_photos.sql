-- Hoko : purge des photos des annonces terminées (SPEC.md, section 4 quinquies).
--
-- Les photos d'une annonce terminée sont effacées 30 jours après la fin :
--   vendue ou retirée → date de fin (termine_le) ;
--   expirée           → date d'expiration (expire_le) ;
--   refusée           → date du refus (modere_le).
-- Une fois par jour, le serveur du site (clé secrète) demande la liste à photos_a_purger,
-- efface les fichiers du stockage, puis retire les lignes avec retirer_photos_purgees.
-- Le stockage ne s'efface pas en SQL : seul le site, par l'API de stockage, efface les fichiers.

/** Date de fin d'une annonce terminée ; null si elle est en ligne ou en attente. */
create function private.fin_annonce(statut text, termine_le timestamptz, expire_le timestamptz, modere_le timestamptz)
returns timestamptz
language sql stable set search_path = ''
as $$
  select case
    when statut in ('vendue', 'retiree') then termine_le
    when statut = 'refusee' then modere_le
    when statut = 'active' and expire_le <= now() then expire_le
  end;
$$;

/** Photos à effacer (les plus anciennes d'abord), au plus `nombre`. */
create function public.photos_a_purger(nombre int default 200)
returns table (id bigint, chemin text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.chemin
    from public.photos p
    join public.listings l on l.id = p.listing_id
   where private.fin_annonce(l.statut, l.termine_le, l.expire_le, l.modere_le) < now() - interval '30 days'
   order by p.id
   limit least(greatest(nombre, 1), 1000);
$$;

/**
 * Retire les lignes des photos dont les fichiers viennent d'être effacés. Revérifie la règle :
 * une annonce republiée entre-temps garde ses photos. Renvoie le nombre de lignes retirées.
 */
create function public.retirer_photos_purgees(ids bigint[])
returns int
language plpgsql security definer set search_path = ''
as $$
declare
  retirees int;
begin
  delete from public.photos p
   using public.listings l
   where l.id = p.listing_id
     and p.id = any (ids)
     and private.fin_annonce(l.statut, l.termine_le, l.expire_le, l.modere_le) < now() - interval '30 days';
  get diagnostics retirees = row_count;
  return retirees;
end;
$$;

revoke execute on function private.fin_annonce(text, timestamptz, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.photos_a_purger(int) from public, anon, authenticated;
revoke execute on function public.retirer_photos_purgees(bigint[]) from public, anon, authenticated;
grant execute on function public.photos_a_purger(int) to service_role;
grant execute on function public.retirer_photos_purgees(bigint[]) to service_role;
