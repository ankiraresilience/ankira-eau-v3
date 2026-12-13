-- À exécuter une fois dans Supabase SQL Editor après les migrations existantes V28/V29.
begin;
do $$ begin if to_regclass('public.ankira_support_applications') is null then raise exception 'Installer le circuit accompagnement V28/V29 existant avant ce complément.';end if;end $$;
update public.ankira_support_applications set request_types=request_types || '["water_advice"]'::jsonb where id='eau' and not request_types ? 'water_advice';
commit;
