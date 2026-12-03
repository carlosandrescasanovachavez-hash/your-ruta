-- Planificación semanal incubación · Lago Sofía
-- Pegar completo en Supabase > SQL Editor > Run (una sola vez).
-- Las tablas NO son accesibles desde internet. Solo se puede leer o guardar
-- llamando a las funciones de abajo con el código del equipo.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.plan_config (
  id int primary key default 1 check (id = 1),
  code_hash text not null
);
create table if not exists public.plan_data (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  version bigint not null default 0,
  updated_at timestamptz not null default now()
);
create table if not exists public.plan_attempts (
  at timestamptz not null default now()
);
insert into public.plan_data (id) values (1) on conflict do nothing;

alter table public.plan_config   enable row level security;
alter table public.plan_data     enable row level security;
alter table public.plan_attempts enable row level security;
revoke all on public.plan_config, public.plan_data, public.plan_attempts from anon, authenticated;

-- Verifica el código. Tras 20 intentos fallidos en 10 minutos bloquea temporalmente.
create or replace function public.plan_auth(p_code text)
returns boolean language plpgsql security definer
set search_path = public, extensions as $$
declare ok boolean;
begin
  if (select count(*) from plan_attempts where at > now() - interval '10 minutes') >= 20 then
    raise exception 'DEMASIADOS_INTENTOS';
  end if;
  select exists(select 1 from plan_config where code_hash = crypt(coalesce(p_code,''), code_hash)) into ok;
  if not ok then
    -- se devuelve false (sin error) para que el intento fallido quede registrado
    insert into plan_attempts default values;
    delete from plan_attempts where at < now() - interval '1 day';
  end if;
  return ok;
end $$;

-- Crea el código del equipo solo si todavía no existe.
create or replace function public.set_code(p_new text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
begin
  if length(coalesce(p_new,'')) < 4 then raise exception 'CODIGO_INVALIDO'; end if;
  if exists(select 1 from plan_config) then raise exception 'CODIGO_YA_EXISTE'; end if;
  insert into plan_config (id, code_hash) values (1, crypt(p_new, gen_salt('bf')));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.get_plan(p_code text)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare r plan_data;
begin
  if not exists(select 1 from plan_config) then
    return jsonb_build_object('no_code', true);
  end if;
  if not plan_auth(p_code) then return jsonb_build_object('error', 'CODIGO_INVALIDO'); end if;
  select * into r from plan_data where id = 1;
  return jsonb_build_object('data', r.data, 'version', r.version, 'empty', r.version = 0);
end $$;

create or replace function public.save_plan(p_code text, p_data jsonb, p_version bigint)
returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare n bigint;
begin
  if not plan_auth(p_code) then return jsonb_build_object('error', 'CODIGO_INVALIDO'); end if;
  update plan_data set data = p_data, version = version + 1, updated_at = now()
   where id = 1 and version = p_version
   returning version into n;
  if n is null then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'version', n);
end $$;

revoke all on function public.plan_auth(text) from public, anon, authenticated;
revoke all on function public.set_code(text), public.get_plan(text),
                       public.save_plan(text, jsonb, bigint) from public;
grant execute on function public.set_code(text), public.get_plan(text),
                          public.save_plan(text, jsonb, bigint) to anon, authenticated;

-- Para cambiar el código más adelante, ejecutar en SQL Editor:
-- update public.plan_config set code_hash = extensions.crypt('NUEVO CODIGO', extensions.gen_salt('bf'));
