alter table kadr_private.rooms
  add column video_queue jsonb not null default '[]'::jsonb;

create or replace function public.kadr_room_exchange(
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
  queue_head jsonb;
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
  if action in ('create', 'video', 'take') and owner_id is distinct from current_room.owner_token then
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

  if action = 'enqueue' then
    if not exists (
      select from jsonb_array_elements(current_room.video_queue) as item
      where item->>'id' = payload->>'id'
    ) then
      if jsonb_array_length(current_room.video_queue) >= 20 then
        return jsonb_build_object('error', 'queueFull');
      end if;
      current_room.video_queue := current_room.video_queue || jsonb_build_array(payload);
    end if;
  elsif action = 'take' then
    queue_head := current_room.video_queue->0;
    if current_room.video->>'sourceId' is distinct from payload->>'id' then
      if queue_head->>'id' is distinct from payload->>'id' then
        return jsonb_build_object('error', 'queueChanged');
      end if;
      current_room.video_queue := current_room.video_queue - 0;
      current_room.video := jsonb_build_object(
        'url', queue_head->>'url', 'sourceId', queue_head->>'id',
        'time', 0, 'paused', true, 'updatedAt', current_time_ms
      );
    end if;
  elsif action = 'video' then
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
    video_queue = current_room.video_queue,
    members = current_room.members || jsonb_build_object(member_id::text, current_time_ms)
  where id = room_id;

  return jsonb_build_object('video', current_room.video, 'history', current_room.messages,
    'count', active_count, 'now', current_time_ms, 'queue', current_room.video_queue);
end
$$;

revoke all on function public.kadr_room_exchange(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.kadr_room_exchange(uuid, uuid, uuid, text, jsonb) to service_role;
