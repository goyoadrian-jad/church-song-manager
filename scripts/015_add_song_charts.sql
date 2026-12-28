-- Archivo adjunto (chart en imagen o PDF) por canción, almacenado en Supabase Storage
begin;

alter table public.songs
  add column if not exists chart_file_path text,
  add column if not exists chart_file_name text,
  add column if not exists chart_file_type text,
  add column if not exists chart_file_size bigint;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'song-charts',
  'song-charts',
  false,
  10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "song_charts_select" on storage.objects;
drop policy if exists "song_charts_insert" on storage.objects;
drop policy if exists "song_charts_update" on storage.objects;
drop policy if exists "song_charts_delete" on storage.objects;

-- Cualquier usuario autenticado puede leer los charts (igual que la tabla songs)
create policy "song_charts_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'song-charts');

-- Solo el creador de la canción o un Admin pueden subir/reemplazar/eliminar su chart
-- Ruta esperada: <song_id>/<archivo>
create policy "song_charts_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'song-charts'
    and exists (
      select 1 from public.songs s
      where s.id::text = (storage.foldername(storage.objects.name))[1]
        and (
          s.created_by = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.user_id = auth.uid() and p.role = 'Admin'
          )
        )
    )
  );

create policy "song_charts_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'song-charts'
    and exists (
      select 1 from public.songs s
      where s.id::text = (storage.foldername(storage.objects.name))[1]
        and (
          s.created_by = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.user_id = auth.uid() and p.role = 'Admin'
          )
        )
    )
  )
  with check (
    bucket_id = 'song-charts'
    and exists (
      select 1 from public.songs s
      where s.id::text = (storage.foldername(storage.objects.name))[1]
        and (
          s.created_by = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.user_id = auth.uid() and p.role = 'Admin'
          )
        )
    )
  );

create policy "song_charts_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'song-charts'
    and exists (
      select 1 from public.songs s
      where s.id::text = (storage.foldername(storage.objects.name))[1]
        and (
          s.created_by = auth.uid()
          or exists (
            select 1 from public.profiles p
            where p.user_id = auth.uid() and p.role = 'Admin'
          )
        )
    )
  );

commit;
