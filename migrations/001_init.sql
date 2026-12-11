-- KenCademy schema v1 (Stage 1: cohorts, classroom, payments, scorecards)

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,             -- always stored lower-case
  name text not null,
  phone text,
  password_hash text not null,
  role text not null default 'member',    -- member | admin
  marketing_opt_in boolean not null default false,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists password_resets (
  token_hash text primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists cohorts (
  id serial primary key,
  slug text not null unique,
  name text not null,
  starts_on date not null,                -- Monday of week 1
  weeks int not null default 12,
  enrol_opens_at timestamptz not null,
  enrol_closes_at timestamptz not null,
  price_cents int not null,
  founding_price_cents int,
  founding_seats int not null default 0,
  founding_until timestamptz,
  seat_cap int not null default 50,
  whatsapp_link text,
  call_link text,
  call_time text,
  created_at timestamptz not null default now()
);

create table if not exists modules (
  id serial primary key,
  cohort_id int not null references cohorts(id) on delete cascade,
  week int not null,                      -- 0 = welcome week
  title text not null,
  summary text,
  body text,                              -- plain text: blank line = paragraph, "- " = bullet
  video_url text,
  call_topic text,
  proof_prompt text,
  unlock_at timestamptz,                  -- optional override (e.g. Sunday evening before a holiday)
  unique (cohort_id, week)
);

create table if not exists tasks (
  id serial primary key,
  module_id int not null references modules(id) on delete cascade,
  position int not null default 0,
  text text not null
);

create table if not exists task_done (
  user_id uuid not null references users(id) on delete cascade,
  task_id int not null references tasks(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

create table if not exists files (
  id serial primary key,
  cohort_id int not null references cohorts(id) on delete cascade,
  module_id int references modules(id) on delete set null,
  title text not null,
  storage_key text not null,
  size_bytes int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists enrolments (
  id serial primary key,
  user_id uuid not null references users(id) on delete cascade,
  cohort_id int not null references cohorts(id) on delete cascade,
  status text not null default 'pending', -- pending | active | refunded | cancelled
  ref text not null unique,               -- our m_payment_id sent to PayFast
  price_cents int not null,
  is_founding boolean not null default false,
  pf_payment_id text,
  paid_at timestamptz,
  refund_requested_at timestamptz,
  refund_reason text,
  refunded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists enrolments_user on enrolments(user_id);
create index if not exists enrolments_cohort on enrolments(cohort_id, status);

create table if not exists payment_events (
  id serial primary key,
  enrolment_id int references enrolments(id) on delete set null,
  source text not null,                   -- itn | dev
  valid boolean not null,
  note text,
  payload jsonb,
  received_at timestamptz not null default now()
);

create table if not exists scorecards (
  user_id uuid not null references users(id) on delete cascade,
  cohort_id int not null references cohorts(id) on delete cascade,
  week int not null,
  hours numeric(6,1),
  spent_cents int,
  earned_cents int,
  outreach int,
  replies int,
  videos int,
  sales int,
  best text,
  change text,
  updated_at timestamptz not null default now(),
  primary key (user_id, cohort_id, week)
);

create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now());
