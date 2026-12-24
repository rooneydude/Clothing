create table if not exists profile (
  id integer primary key default 1,
  owner_name text not null default '',
  notes text not null default '',
  tops text not null default '[]',
  bottoms text not null default '[]',
  bottoms_preferred text not null default '',
  outer_uk text not null default '',
  outer_notes text not null default '',
  exclude_shoes boolean not null default false,
  exclude_rise text not null default '[]',
  updated_at timestamptz not null default now(),
  constraint profile_singleton check (id = 1)
);

insert into profile (id) values (1) on conflict do nothing;

create table if not exists brands (
  id serial primary key,
  name text not null unique,
  aliases text not null default '[]',
  size_up boolean not null default false
);

create table if not exists garments (
  id serial primary key,
  name text not null,
  brand text not null default '',
  category text not null default 'unknown',
  size text not null default '',
  status text not null default 'owned',
  fit_overall text not null default '',
  fit_notes text not null default '',
  chest real,
  shoulder real,
  sleeve real,
  length real,
  waist real,
  rise real,
  inseam real,
  thigh real,
  source_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fit_checks (
  id serial primary key,
  query_text text not null,
  result_json text not null,
  created_at timestamptz not null default now()
);
