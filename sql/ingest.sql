-- 자료를 올릴 때만 잠깐 만드는 함수. 다 올리면 반드시 맨 아래 줄로 지운다.
-- TOKEN_SHA256 자리에 tools/upload.py가 찍어 주는 해시를 넣는다. 토큰 원문은 어디에도 적지 않는다.
create or replace function public.phys_ingest(token text, kind text, key text, payload text, mime text default null)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if encode(extensions.digest(token, 'sha256'), 'hex') <> 'TOKEN_SHA256' then
    raise exception 'no';
  end if;
  if kind = 'topic' then
    insert into public.phys_topics (id, v, data) values (key, (payload::jsonb ->> 'v')::int, payload::jsonb)
    on conflict (id) do update set v = excluded.v, data = excluded.data, updated_at = now();
  elsif kind = 'file' then
    insert into public.phys_files (path, mime, body) values (key, mime, payload)
    on conflict (path) do update set mime = excluded.mime, body = excluded.body, updated_at = now();
  else
    raise exception 'kind';
  end if;
  return 'ok';
end $$;
revoke all on function public.phys_ingest(text, text, text, text, text) from public;
grant execute on function public.phys_ingest(text, text, text, text, text) to anon;

-- 다 올린 뒤:
-- drop function if exists public.phys_ingest(text, text, text, text, text);
