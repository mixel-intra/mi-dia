-- Mi día · esquema inicial (30 nov 2026)
--
-- Sale de db/schema.sql (la propuesta de Eyder) con tres ajustes para Supabase:
--   1. users.id es el mismo id de la cuenta en Supabase Auth (auth.users). Cada persona
--      entra con su cuenta; su fila en users guarda nombre, zona horaria y vista.
--   2. Sin la extensión pgcrypto: gen_random_uuid() ya viene en PostgreSQL.
--   3. RLS activado en TODAS las tablas y sin políticas todavía: nadie lee ni escribe
--      desde la app hasta que la Fase 1 agregue los permisos de docs/05-modelo-de-datos.md.
--
-- Convención: *_at = instante (timestamptz, UTC). *_on y local_day = fecha en la zona
-- horaria del usuario. Reglas en docs/02-reglas-de-negocio.md.

create type task_col      as enum ('inbox', 'todo', 'doing', 'review', 'done');
create type task_priority as enum ('baja', 'media', 'alta');
create type board_view    as enum ('full', 'compact');
create type log_kind      as enum ('status', 'progress');
create type comment_kind  as enum ('message', 'nudge');
create type plan_outcome  as enum ('pending', 'done', 'progressed', 'carry', 'later');
create type notif_kind    as enum ('nudge', 'done', 'new', 'comment', 'reply', 'status');

-- ── Equipo y personas ──────────────────────────────────────────────
create table workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  timezone    text not null default 'America/Merida',   -- IANA
  close_from  time not null default '17:00',            -- desde qué hora se puede cerrar el día
  day_start   time not null default '06:00',            -- el reloj y el cielo: inicio del día
  day_end     time not null default '19:00',            -- y fin (después es de noche)
  created_at  timestamptz not null default now()
);

create table users (
  id            uuid primary key references auth.users(id) on delete cascade,
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  name          text not null,
  email         text not null unique,
  timezone      text,                                   -- nulo = la del equipo
  view          board_view not null default 'full',
  created_at    timestamptz not null default now()
);
create index on users (workspace_id);

create table tags (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  name          text not null,
  color         text not null,                          -- hex, p. ej. #0a84ff
  unique (workspace_id, name)
);

-- ── Fichas ─────────────────────────────────────────────────────────
create table tasks (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspaces(id) on delete cascade,
  owner_id      uuid not null references users(id),     -- en el tablero de quién vive
  col           task_col not null default 'todo',
  position      double precision not null,              -- orden dentro de la columna (fraccionario)
  title         text not null check (length(btrim(title)) > 0),
  notes         text not null default '',
  tag_id        uuid references tags(id) on delete set null,
  priority      task_priority not null default 'media',
  due_on        date,
  prev_col      task_col,                               -- de dónde venía al marcarse hecha
  done_at       timestamptz,
  done_on       date,
  since_on      date not null,                          -- cuándo entró a la columna actual
  sent_by       uuid references users(id),              -- remitente; nulo si es propia
  sent_at       timestamptz,
  is_new        boolean not null default false,         -- llegó a Recibidos y no se ha abierto ni movido
  status_text   text not null default '',
  status_at     timestamptz,
  progress      smallint check (progress between 0 and 100 and progress % 5 = 0),
  progress_on   date,                                   -- último día en que SUBIÓ
  created_by    uuid not null references users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check ((col = 'done') = (done_at is not null)),
  check (col <> 'inbox' or sent_by is not null)         -- Recibidos solo recibe por envío
);
create index on tasks (owner_id, col, position);
create index on tasks (sent_by) where sent_by is not null;

create table task_log (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks(id) on delete cascade,
  kind        log_kind not null,
  text        text not null,                            -- el estatus, o "Avance 55%"
  progress    smallint,
  col         task_col,
  author_id   uuid not null references users(id),
  created_at  timestamptz not null default now()
);
create index on task_log (task_id, created_at);

-- ── Conversación ───────────────────────────────────────────────────
create table comments (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks(id) on delete cascade,
  author_id   uuid not null references users(id),
  kind        comment_kind not null default 'message',  -- 'nudge' = la línea "dio un toque"; no cuenta como mensaje
  body        text not null default '',
  created_at  timestamptz not null default now()
);
create index on comments (task_id, created_at);

create table comment_reads (
  task_id       uuid not null references tasks(id) on delete cascade,
  user_id       uuid not null references users(id) on delete cascade,
  last_read_at  timestamptz not null,
  primary key (task_id, user_id)
);

-- ── Toque ("esto urge") ────────────────────────────────────────────
create table nudges (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks(id) on delete cascade,
  from_user   uuid not null references users(id),
  to_user     uuid not null references users(id),
  local_day   date not null,                            -- día local del remitente
  seen_at     timestamptz,                              -- el destinatario abrió la ficha
  cleared_at  timestamptz,                              -- la ficha cambió de columna: se apaga "Urge"
  created_at  timestamptz not null default now(),
  unique (task_id, from_user, local_day)                -- uno por pendiente por día
);
create index on nudges (to_user) where cleared_at is null;

-- ── El día: plan, cierre, racha ────────────────────────────────────
create table day_plans (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  local_day    date not null,
  prompted_at  timestamptz,                             -- ya se le abrió solo hoy (aunque dijera "Ahora no")
  started_at   timestamptz,                             -- nulo = no ha empezado el día
  closed_at    timestamptz,
  planned      int,                                     -- resumen al cerrar
  done         int,
  extra        int,                                     -- terminadas fuera del plan
  unique (user_id, local_day)
);

create table day_plan_items (
  plan_id   uuid not null references day_plans(id) on delete cascade,
  task_id   uuid not null references tasks(id) on delete cascade,
  outcome   plan_outcome not null default 'pending',    -- 'carry' = "Mañana": sale primero al día siguiente
  primary key (plan_id, task_id)
);

create table activity_days (
  user_id    uuid not null references users(id) on delete cascade,
  local_day  date not null,                             -- día en que terminó o avanzó algo
  primary key (user_id, local_day)
);

-- ── Bitácora y avisos ──────────────────────────────────────────────
create table task_events (
  id          uuid primary key default gen_random_uuid(),
  task_id     uuid not null references tasks(id) on delete cascade,
  actor_id    uuid not null references users(id),
  type        text not null,          -- created, moved, done, reopened, sent, retracted, status, progress, commented, nudged, deleted
  from_col    task_col,
  to_col      task_col,
  to_user     uuid references users(id),
  payload     jsonb not null default '{}',
  local_day   date not null,
  created_at  timestamptz not null default now()
);
create index on task_events (task_id, created_at);

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  kind        notif_kind not null,
  task_id     uuid not null references tasks(id) on delete cascade,
  actor_id    uuid not null references users(id),
  body        text,                                     -- el mensaje, para comment / reply
  to_col      task_col,                                 -- para status
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on notifications (user_id, created_at desc) where read_at is null;

create table sent_views (
  user_id   uuid not null references users(id) on delete cascade,   -- el remitente
  task_id   uuid not null references tasks(id) on delete cascade,
  seen_col  task_col not null,                                      -- última columna que vio en Enviados
  seen_at   timestamptz not null default now(),
  primary key (user_id, task_id)
);

-- ── Cerrado por defecto ────────────────────────────────────────────
-- RLS activo y sin políticas: la llave pública no puede leer ni escribir nada.
-- La Fase 1 agrega las políticas (cada quien su tablero; el remitente solo lee lo que envió).
alter table workspaces     enable row level security;
alter table users          enable row level security;
alter table tags           enable row level security;
alter table tasks          enable row level security;
alter table task_log       enable row level security;
alter table comments       enable row level security;
alter table comment_reads  enable row level security;
alter table nudges         enable row level security;
alter table day_plans      enable row level security;
alter table day_plan_items enable row level security;
alter table activity_days  enable row level security;
alter table task_events    enable row level security;
alter table notifications  enable row level security;
alter table sent_views     enable row level security;
