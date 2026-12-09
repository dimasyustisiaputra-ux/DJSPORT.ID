-- Pop-up form data pengunjung djsport.id -> lead Konvexa.
-- ID landing page / lead magnet Konvexa yang menerima data. NULL = pop-up tidak tampil.
alter table public.site_settings add column if not exists konvexa_lead_id text;
