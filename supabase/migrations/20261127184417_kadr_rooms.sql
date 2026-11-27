create schema if not exists kadr_private;

create table kadr_private.rooms (
  id uuid primary key,
  owner_token uuid not null,
  video jsonb,
  messages jsonb not null default '[]'::jsonb,
  members jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null
);

alter table kadr_private.rooms enable row level security;
grant usage on schema kadr_private to service_role;
grant select, insert, update, delete on table kadr_private.rooms to service_role;
create index kadr_rooms_expires_at on kadr_private.rooms(expires_at);

create function public.kadr_room_exchange(
  room_id uuid,
  member_id uuid,
  owner_id uuid,
  action text,
  payload jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_room kadr_private.rooms%rowtype;
  current_time_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  active_count int;
begin
  if action = 'create' and owner_id is not null then
    delete from kadr_private.rooms where expires_at < now();
    insert into kadr_private.rooms (id, owner_token, expires_at)
    values (room_id, owner_id, now() + interval '12 hours')
    on conflict (id) do nothing;
  end if;

  select * into current_room from kadr_private.rooms
  where id = room_id and expires_at > now()
  for update;

  if not found then return jsonb_build_object('error', 'unavailable'); end if;
  if action in ('create', 'video') and owner_id is distinct from current_room.owner_token then
    return jsonb_build_object('error', 'forbidden');
  end if;

  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb), count(*)
    into current_room.members, active_count
    from jsonb_each(current_room.members)
    where (value::text)::bigint >= current_time_ms - 45000;

  if not current_room.members ? member_id::text then
    if active_count >= 13 and owner_id is distinct from current_room.owner_token then
      return jsonb_build_object('error', 'full');
    end if;
    active_count := active_count + 1;
  end if;

  if action = 'video' then
    current_room.video := payload || jsonb_build_object('updatedAt', current_time_ms);
  elsif action = 'chat' and not exists (
    select from jsonb_array_elements(current_room.messages) as message
    where message->>'id' = payload->>'id'
  ) then
    if jsonb_array_length(current_room.messages) >= 80 then
      current_room.messages := current_room.messages - 0;
    end if;
    current_room.messages := current_room.messages || jsonb_build_array(payload);
  end if;

  update kadr_private.rooms set
    video = current_room.video,
    messages = current_room.messages,
    members = current_room.members || jsonb_build_object(member_id::text, current_time_ms)
  where id = room_id;

  return jsonb_build_object('video', current_room.video, 'history', current_room.messages,
    'count', active_count, 'now', current_time_ms);
end
$$;

revoke all on function public.kadr_room_exchange(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.kadr_room_exchange(uuid, uuid, uuid, text, jsonb) to service_role;
