-- =====================================================================
--  Planificación semanal incubación · Lago Sofía
--  Base de datos en Supabase
--
--  CÓMO USARLO: Supabase > SQL Editor > New query > pegar TODO > Run.
--  Al terminar, abajo aparece la CLAVE DEL EQUIPO. Anótala: no se vuelve
--  a mostrar (la base solo guarda una huella, no la clave).
--
--  SEGURIDAD: ninguna tabla se puede leer ni escribir desde internet.
--  La página solo puede llamar a dos funciones:
--    plan_entrar        cambia la clave del equipo por un pase del teléfono
--    plan_sincronizar   lee y guarda actividades; exige ese pase
--
--  Se puede ejecutar más de una vez: no borra datos ni cambia la clave.
-- =====================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- 1) Tablas ----------
create table if not exists public.plan_clave (
  id     int primary key default 1 check (id = 1),
  huella text not null,
  creada timestamptz not null default now()
);

create table if not exists public.plan_dispositivos (
  huella     text primary key,             -- huella del pase, nunca el pase
  nombre     text not null,
  creado     timestamptz not null default now(),
  ultimo_uso timestamptz not null default now()
);

create table if not exists public.plan_intentos (
  momento timestamptz not null default now()
);

-- Una fila por actividad (m = 'tasks') y una por cada despacho (m = 'done')
create table if not exists public.plan_filas (
  m     text   not null check (m in ('tasks','done')),
  k     text   not null,
  d     jsonb  not null,
  rev   bigint not null,
  primary key (m, k)
);
create index if not exists plan_filas_rev on public.plan_filas (rev);
create sequence if not exists public.plan_rev;

-- Quién cambió qué y cuándo. Se puede mirar en Table Editor.
create table if not exists public.plan_historial (
  id        bigint generated always as identity primary key,
  momento   timestamptz not null default now(),
  quien     text not null,
  accion    text not null,
  actividad text not null,
  m         text not null,
  k         text not null,
  antes     jsonb,
  despues   jsonb not null
);
create index if not exists plan_historial_fila on public.plan_historial (m, k, id desc);

-- ---------- 2) Cerrar todo ----------
alter table public.plan_clave        enable row level security;
alter table public.plan_dispositivos enable row level security;
alter table public.plan_intentos     enable row level security;
alter table public.plan_filas        enable row level security;
alter table public.plan_historial    enable row level security;
revoke all on public.plan_clave, public.plan_dispositivos, public.plan_intentos,
              public.plan_filas, public.plan_historial from public, anon, authenticated;
revoke all on sequence public.plan_rev from public, anon, authenticated;

-- ---------- 3) Funciones internas (no se pueden llamar desde la página) ----------

-- "Trucha  Bruma Coral 4821" y "trucha-bruma-coral-4821" son la misma clave
create or replace function public.plan_normaliza(p text)
returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(translate(lower(coalesce(p, '')), 'áéíóúü', 'aeiouu'), '[^a-z0-9]+', '-', 'g'), '-');
$$;

create or replace function public.plan_huella(p text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(coalesce(p, ''), 'sha256'), 'hex');
$$;

-- Revisa una actividad o despacho y devuelve solo los campos permitidos.
-- Si algo no calza devuelve null y el cambio se rechaza.
create or replace function public.plan_limpia(p_m text, p_k text, p_d jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare
  hora  constant text := '^([01][0-9]|2[0-3]):[0-5][0-9]$|^24:00$';
  ahora constant bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  ts bigint;
begin
  if p_k is null or p_k !~ '^[A-Za-z0-9:_-]{1,80}$' or jsonb_typeof(p_d) is distinct from 'object'
     or coalesce(p_d ->> 'ts', '') !~ '^[0-9]{1,15}$' then
    return null;
  end if;
  ts := least((p_d ->> 'ts')::bigint, ahora);      -- un teléfono con la hora adelantada no gana siempre

  if p_m = 'done' then
    if jsonb_typeof(p_d -> 'v') is distinct from 'boolean' then return null; end if;
    return jsonb_build_object('v', p_d -> 'v', 'ts', ts);
  elsif p_m = 'tasks' then
    if p_d ? 'del' then return jsonb_build_object('del', 1, 'ts', ts); end if;
    if coalesce(p_d ->> 'day', '') !~ '^[0-6]$' or coalesce(p_d ->> 'a', '') !~ '^[1-7]$'
       or coalesce(p_d ->> 's', '') !~ hora or coalesce(p_d ->> 'e', '') !~ hora
       or length(btrim(coalesce(p_d ->> 't', ''))) not between 1 and 200 then
      return null;
    end if;
    return jsonb_build_object('day', (p_d ->> 'day')::int, 's', p_d ->> 's', 'e', p_d ->> 'e',
                              't', btrim(p_d ->> 't'), 'a', (p_d ->> 'a')::int, 'ts', ts);
  end if;
  return null;
end $$;

-- Guarda una fila y deja constancia en el historial
create or replace function public.plan_guarda(p_quien text, p_m text, p_k text, p_d jsonb)
returns void language plpgsql set search_path = '' as $$
declare
  antes  jsonb;
  accion text;
  nombre text;
begin
  select f.d into antes from public.plan_filas f where f.m = p_m and f.k = p_k;
  insert into public.plan_filas as f (m, k, d, rev)
  values (p_m, p_k, p_d, nextval('public.plan_rev'))
  on conflict (m, k) do update set d = excluded.d, rev = excluded.rev;

  if p_m = 'tasks' then
    accion := case when p_d ? 'del' then 'Elimina'
                   when antes is null or antes ? 'del' then 'Agrega' else 'Edita' end;
    nombre := coalesce(p_d ->> 't', antes ->> 't', p_k);
  else
    accion := case when (p_d ->> 'v')::boolean then 'Despacha' else 'Reabre' end;
    -- la clave es "2026-12-28:id": semana + actividad
    select coalesce(t.d ->> 't', (select h.antes ->> 't' from public.plan_historial h
                                   where h.m = 'tasks' and h.k = t.k and h.antes ? 't'
                                   order by h.id desc limit 1))
      into nombre from public.plan_filas t where t.m = 'tasks' and t.k = split_part(p_k, ':', 2);
    nombre := coalesce(nombre, split_part(p_k, ':', 2)) || ' (semana ' || split_part(p_k, ':', 1) || ')';
  end if;
  insert into public.plan_historial (quien, accion, actividad, m, k, antes, despues)
  values (p_quien, accion, nombre, p_m, p_k, antes, p_d);
end $$;

-- ---------- 4) Funciones que usa la página ----------

-- Entrar: clave del equipo + nombre -> pase para ese teléfono.
-- Tras 20 claves malas en 10 minutos se pausa el ingreso de teléfonos NUEVOS;
-- los que ya entraron siguen trabajando.
create or replace function public.plan_entrar(p_clave text, p_nombre text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  pase   text;
  nombre text := left(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), 40);
begin
  perform pg_advisory_xact_lock(7421001);        -- de a uno: no se pueden probar claves en paralelo
  delete from public.plan_intentos where momento < now() - interval '1 day';
  if (select count(*) from public.plan_intentos where momento > now() - interval '10 minutes') >= 20 then
    return jsonb_build_object('error', 'ESPERA');
  end if;
  if length(nombre) < 2 then return jsonb_build_object('error', 'NOMBRE'); end if;
  if length(coalesce(p_clave, '')) > 100 or not exists (
       select 1 from public.plan_clave c
        where c.huella = extensions.crypt(public.plan_normaliza(p_clave), c.huella)) then
    insert into public.plan_intentos default values;
    return jsonb_build_object('error', 'CLAVE');
  end if;
  pase := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.plan_dispositivos (huella, nombre) values (public.plan_huella(pase), nombre);
  return jsonb_build_object('pase', pase, 'nombre', nombre);
end $$;

-- Sincronizar: recibe los cambios del teléfono y devuelve lo que cambió desde la revisión p_desde.
-- En cada actividad gana el cambio más reciente.
create or replace function public.plan_sincronizar(p_pase text, p_cambios jsonb default '[]', p_desde bigint default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  disp   public.plan_dispositivos;
  c      jsonb;
  limpio jsonb;
  actual jsonb;
  malos  jsonb := '[]';
  salida jsonb;
begin
  select * into disp from public.plan_dispositivos where huella = public.plan_huella(p_pase);
  if not found then return jsonb_build_object('error', 'PASE'); end if;
  if disp.ultimo_uso < now() - interval '10 minutes' then
    update public.plan_dispositivos set ultimo_uso = now() where huella = disp.huella;
  end if;

  if jsonb_typeof(p_cambios) is distinct from 'array' or jsonb_array_length(p_cambios) > 500 then
    return jsonb_build_object('error', 'CAMBIOS');
  end if;

  if jsonb_array_length(p_cambios) > 0 then
    perform pg_advisory_xact_lock(7421002);      -- los cambios se guardan de a uno, sin pisarse
    for c in select value from jsonb_array_elements(p_cambios) loop
      limpio := public.plan_limpia(c ->> 'm', c ->> 'k', c -> 'd');
      if limpio is null then
        malos := malos || jsonb_build_array(jsonb_build_object('m', c -> 'm', 'k', c -> 'k'));
        continue;
      end if;
      select f.d into actual from public.plan_filas f where f.m = c ->> 'm' and f.k = c ->> 'k';
      if not found then
        if (select count(*) from public.plan_filas) >= 50000 then return jsonb_build_object('error', 'LLENO'); end if;
        perform public.plan_guarda(disp.nombre, c ->> 'm', c ->> 'k', limpio);
      elsif (limpio ->> 'ts')::bigint > (actual ->> 'ts')::bigint then
        perform public.plan_guarda(disp.nombre, c ->> 'm', c ->> 'k', limpio);
      end if;
    end loop;
  end if;

  -- Lo nuevo para este teléfono, más el estado final de lo que acaba de enviar
  select jsonb_build_object(
           'rev',   greatest(coalesce(max(f.rev), 0), coalesce(p_desde, 0)),
           'filas', coalesce(jsonb_agg(jsonb_build_object('m', f.m, 'k', f.k, 'd', f.d)), '[]'),
           'malos', malos)
    into salida
    from public.plan_filas f
   where f.rev > coalesce(p_desde, 0)
      or (f.m, f.k) in (select x.value ->> 'm', x.value ->> 'k' from jsonb_array_elements(p_cambios) x);
  return salida;
end $$;

-- ---------- 5) Herramientas del administrador (solo desde el SQL Editor) ----------

-- Crea una clave nueva y desconecta todos los teléfonos.   select plan_nueva_clave();
create or replace function public.plan_nueva_clave()
returns text language plpgsql set search_path = '' as $$
declare
  p constant text[] := array['trucha','salmon','alevin','bruma','coral','delta','faro','glaciar',
    'hielo','isla','junco','laguna','marea','nieve','oleaje','puerto','quilla','rio','sauce','timon',
    'viento','yate','bosque','canal','duna','espuma','fiordo','muelle','piedra','red','volcan','roble'];
  b bytea := extensions.gen_random_bytes(7);
  clave text;
begin
  clave := p[1 + get_byte(b,0) % 32] || '-' || p[1 + get_byte(b,1) % 32] || '-' || p[1 + get_byte(b,2) % 32] || '-' ||
           lpad((((get_byte(b,3)::bigint << 24) + (get_byte(b,4) << 16) + (get_byte(b,5) << 8) + get_byte(b,6)) % 10000)::text, 4, '0');
  insert into public.plan_clave (id, huella) values (1, extensions.crypt(clave, extensions.gen_salt('bf', 8)))
  on conflict (id) do update set huella = excluded.huella, creada = now();
  delete from public.plan_dispositivos where true;
  delete from public.plan_intentos where true;
  return clave;
end $$;

-- Vuelve el plan a como estaba en un momento.   select plan_restaurar('2027-01-05 10:00');
-- La hora es la de Chile. También queda en el historial, así que se puede deshacer.
create or replace function public.plan_restaurar(p_hora_chile timestamp)
returns text language plpgsql set search_path = '' as $$
declare
  hasta timestamptz := p_hora_chile at time zone 'America/Santiago';
  ahora bigint := floor(extract(epoch from clock_timestamp()) * 1000);
  f record;
  previo jsonb;
  n int := 0;
begin
  perform pg_advisory_xact_lock(7421002);
  if not exists (select 1 from public.plan_historial h where h.momento <= hasta) then
    return 'No hay historial anterior a esa hora. No se cambió nada.';
  end if;
  for f in select * from public.plan_filas order by m desc, k loop
    select h.despues into previo from public.plan_historial h
     where h.m = f.m and h.k = f.k and h.momento <= hasta order by h.id desc limit 1;
    if not found then previo := case f.m when 'tasks' then '{"del":1}'::jsonb else '{"v":false}'::jsonb end; end if;
    if previo - 'ts' is distinct from f.d - 'ts' then
      perform public.plan_guarda('Restauración', f.m, f.k,
              previo || jsonb_build_object('ts', greatest(ahora, (f.d ->> 'ts')::bigint + 1)));
      n := n + 1;
    end if;
  end loop;
  return 'Listo: ' || n || ' cambios revertidos.';
end $$;

-- ---------- 6) Permisos: solo las dos funciones de la página ----------
revoke all on function public.plan_normaliza(text), public.plan_huella(text),
  public.plan_limpia(text, text, jsonb), public.plan_guarda(text, text, text, jsonb),
  public.plan_nueva_clave(), public.plan_restaurar(timestamp),
  public.plan_entrar(text, text), public.plan_sincronizar(text, jsonb, bigint)
  from public, anon, authenticated;
grant execute on function public.plan_entrar(text, text),
  public.plan_sincronizar(text, jsonb, bigint) to anon, authenticated;

notify pgrst, 'reload schema';

-- ---------- 7) Clave del equipo (el resultado aparece abajo) ----------
select case when exists (select 1 from public.plan_clave)
            then 'La clave ya existía y no cambió. Para crear otra: select plan_nueva_clave();'
            else public.plan_nueva_clave() end as "CLAVE DEL EQUIPO (anótala)";
