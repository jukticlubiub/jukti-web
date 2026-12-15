-- Know Your Flag, the Victory Day game at /know-your-flag: its players, scores and limits.
-- For the game's OWN Supabase project (see README.md here), not the site's. Run it once in the SQL editor.
--
-- Players only pick a username. One try each: the site remembers the device with a cookie. Only the
-- site's server can call these functions (with the project's secret key); nothing is open to browsers.

-- The limits. Change them any time in the table editor; they apply at once.
create table public.flag_settings (
  id boolean primary key default true check (id),
  -- Players from one IP address. Not 1: a campus Wi-Fi, or a mobile network, shares one address among everyone.
  players_per_ip int not null default 100,
  -- Attempts to start, failed ones included.
  attempts_per_minute_per_ip int not null default 30,
  attempts_per_minute_per_device int not null default 5,
  attempts_per_hour_per_device int not null default 20
);
insert into public.flag_settings default values;

-- One row per player (device).
create table public.flag_players (
  id uuid primary key default gen_random_uuid(),
  device uuid not null unique,
  name text not null check (char_length(name) between 2 and 24),
  -- Scrambled by the site, never the real address.
  ip_hash text not null,
  browser_hash text not null,
  -- How many had already played from the same address with the same browser. Above 0 can be the same
  -- person again (private window, cleared cookies), or a friend with the same phone: worth a look before prizes.
  same_browser_before int not null default 0,
  -- 2 if the page closed mid-game and they began again (allowed once).
  starts int not null default 1,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Points for the five flag levels, and for the 1971 bonus round.
  levels int[],
  quiz int,
  -- Fair play: times they left the tab, for how long, and the points it cost.
  away int,
  away_seconds int,
  penalty int,
  total int,
  -- Start to finish, by the database's clock.
  seconds int,
  -- Set to true to take someone off the scoreboard.
  hidden boolean not null default false
);
create unique index flag_players_name_key on public.flag_players (lower(name));
create index flag_players_ip_idx on public.flag_players (ip_hash);

create table public.flag_attempts (
  who text not null, -- 'ip:…' or 'device:…'
  at timestamptz not null default now()
);
create index flag_attempts_idx on public.flag_attempts (who, at desc);

alter table public.flag_settings enable row level security;
alter table public.flag_players enable row level security;
alter table public.flag_attempts enable row level security;
revoke all on public.flag_settings, public.flag_players, public.flag_attempts from anon, authenticated;

-- Everyone on the scoreboard, best first: most points, then the faster run, then whoever got there first.
create function public.flag_ranking()
returns table (rank bigint, device uuid, name text, total int, seconds int)
language sql stable set search_path = ''
as $$
  select row_number() over (order by p.total desc, p.seconds, p.finished_at, p.id), p.device, p.name, p.total, p.seconds
  from public.flag_players p
  where p.finished_at is not null and not p.hidden;
$$;

-- What a device may do: 'new' (hasn't played), 'unfinished' (closed mid-game, may begin again),
-- 'locked' (did that already) or 'finished'. `key` marks their row on the scoreboard.
create function public.flag_player(p_device uuid)
returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object(
      'status', case when p.finished_at is not null then 'finished' when p.starts >= 2 then 'locked' else 'unfinished' end,
      'name', p.name, 'key', left(md5('flag:' || p.device::text), 12), 'total', p.total, 'rank', r.rank
    )
    from public.flag_players p
    left join public.flag_ranking() r on r.device = p.device
    where p.device = p_device
  ), '{"status": "new"}'::jsonb);
$$;

-- Starts the clock. Returns {"status": "ok", "run": id}, or why not: 'rate_limited', 'already_played',
-- 'name_taken', 'ip_full'. (Returned, not raised: an error would undo the count of attempts.)
create function public.flag_start(p_device uuid, p_name text, p_ip_hash text, p_browser_hash text)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_limits public.flag_settings;
  v_player public.flag_players;
  v_ip text := 'ip:' || p_ip_hash;
  v_device text := 'device:' || p_device::text;
  v_id uuid;
begin
  select * into v_limits from public.flag_settings;
  -- One at a time per address, so several requests at once can't slip past the limits.
  perform pg_advisory_xact_lock(hashtextextended(v_ip, 0));

  delete from public.flag_attempts a where a.at < now() - interval '1 hour';
  if (select count(*) from public.flag_attempts a where a.who = v_ip and a.at > now() - interval '1 minute') >= v_limits.attempts_per_minute_per_ip
    or (select count(*) from public.flag_attempts a where a.who = v_device and a.at > now() - interval '1 minute') >= v_limits.attempts_per_minute_per_device
    or (select count(*) from public.flag_attempts a where a.who = v_device) >= v_limits.attempts_per_hour_per_device then
    return '{"status": "rate_limited"}';
  end if;
  insert into public.flag_attempts (who) values (v_ip), (v_device);

  select * into v_player from public.flag_players p where p.device = p_device for update;
  if found then
    if v_player.finished_at is not null or v_player.starts >= 2 then return '{"status": "already_played"}'; end if;
    update public.flag_players p set starts = p.starts + 1, started_at = now() where p.id = v_player.id;
    return jsonb_build_object('status', 'ok', 'run', v_player.id);
  end if;

  if (select count(*) from public.flag_players p where p.ip_hash = p_ip_hash) >= v_limits.players_per_ip then
    return '{"status": "ip_full"}';
  end if;
  insert into public.flag_players (device, name, ip_hash, browser_hash, same_browser_before)
  values (p_device, p_name, p_ip_hash, p_browser_hash,
    (select count(*) from public.flag_players p where p.ip_hash = p_ip_hash and p.browser_hash = p_browser_hash))
  on conflict do nothing
  returning id into v_id;
  if v_id is null then return '{"status": "name_taken"}'; end if;
  return jsonb_build_object('status', 'ok', 'run', v_id);
end;
$$;

-- Saves the finished run and returns the player (see flag_player), or null if it can't be accepted.
-- The total is added up here, from points no higher than the game can give. Saving again changes
-- nothing, so the game can safely retry.
create function public.flag_finish(p_device uuid, p_run uuid, p_levels int[], p_quiz int, p_away int, p_away_seconds int, p_penalty int)
returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_player public.flag_players;
  v_seconds int;
begin
  select * into v_player from public.flag_players p where p.id = p_run and p.device = p_device for update;
  if not found then return null; end if;
  if v_player.finished_at is not null then return public.flag_player(p_device); end if;

  -- Each level: 100 for accuracy + 20 for speed, + 10 for a streak from the second level on. Quiz: 5 x 25.
  if p_levels is null or array_ndims(p_levels) <> 1 or cardinality(p_levels) <> 5 or array_position(p_levels, null) is not null
    or p_levels[1] > 120 or 130 < any (p_levels) or 0 > any (p_levels)
    or p_quiz is null or p_quiz not between 0 and 125
    or p_away is null or p_away not between 0 and 10000
    or p_away_seconds is null or p_away_seconds not between 0 and 1000000
    or p_penalty is null or p_penalty not between 0 and 250000 then
    return null;
  end if;
  -- Nobody gets through ten rounds this fast.
  v_seconds := floor(extract(epoch from now() - v_player.started_at));
  if v_seconds < 15 then return null; end if;

  update public.flag_players p
  set finished_at = now(), levels = p_levels, quiz = p_quiz, away = p_away, away_seconds = p_away_seconds, penalty = p_penalty,
      total = greatest(0, (select sum(l) from unnest(p_levels) l) + p_quiz - p_penalty), seconds = v_seconds
  where p.id = p_run;
  return public.flag_player(p_device);
end;
$$;

-- The public scoreboard: the top 50 and how many have played.
create function public.flag_scoreboard()
returns jsonb
language sql stable set search_path = ''
as $$
  with ranking as materialized (select * from public.flag_ranking())
  select jsonb_build_object(
    'players', (select count(*) from ranking),
    'top', coalesce((
      select jsonb_agg(jsonb_build_object(
        'rank', t.rank, 'key', left(md5('flag:' || t.device::text), 12), 'name', t.name, 'total', t.total, 'seconds', t.seconds
      ) order by t.rank)
      from ranking t where t.rank <= 50
    ), '[]'::jsonb)
  );
$$;

-- Only the site's server (the secret key's role).
revoke execute on function public.flag_ranking(), public.flag_player(uuid), public.flag_start(uuid, text, text, text),
  public.flag_finish(uuid, uuid, int[], int, int, int, int), public.flag_scoreboard() from public, anon, authenticated;
grant execute on function public.flag_ranking(), public.flag_player(uuid), public.flag_start(uuid, text, text, text),
  public.flag_finish(uuid, uuid, int[], int, int, int, int), public.flag_scoreboard() to service_role;
grant select, insert, update, delete on public.flag_settings, public.flag_players, public.flag_attempts to service_role;
