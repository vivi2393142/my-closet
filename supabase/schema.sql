-- My Closet: Supabase Postgres + pgvector + Storage Schema
-- Run this in Supabase SQL Editor

-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Garments table
create table if not exists garments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,          -- 上衣 / 下身 / 外套 / 連身 / 鞋履 / 包袋 / 配件
  sub_category text,               -- 襯衫 / 牛仔褲 / 風衣...
  colors jsonb not null default '[]', -- [{ "hex": "#f5f4f2", "name": "米白" }]
  seasons text[] not null default '{}',
  styles text[] not null default '{}',
  occasions text[] not null default '{}',
  material text,
  brand text,
  notes text,
  image_url text not null,         -- 去背後主圖 (WebP)
  thumb_url text not null,         -- 列表縮圖 (WebP)
  original_url text,               -- 選填：原始照片
  embedding vector(512),           -- CLIP 視覺特徵向量，供相似搜尋使用
  wear_count integer not null default 0,
  last_worn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Vector similarity index (ivfflat; works well once you have >= 20 items, or use hnsw)
create index if not exists garments_embedding_idx
  on garments using hnsw (embedding vector_cosine_ops);

-- 4. RPC function for visual similarity search (Top K)
create or replace function match_garments(
  query_embedding vector(512),
  match_count int default 5,
  exclude_id uuid default null
)
returns table (
  id uuid,
  name text,
  category text,
  sub_category text,
  colors jsonb,
  seasons text[],
  styles text[],
  occasions text[],
  material text,
  brand text,
  notes text,
  image_url text,
  thumb_url text,
  wear_count integer,
  last_worn_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  similarity float
)
language sql stable
as $$
  select
    g.id,
    g.name,
    g.category,
    g.sub_category,
    g.colors,
    g.seasons,
    g.styles,
    g.occasions,
    g.material,
    g.brand,
    g.notes,
    g.image_url,
    g.thumb_url,
    g.wear_count,
    g.last_worn_at,
    g.created_at,
    g.updated_at,
    1 - (g.embedding <=> query_embedding) as similarity
  from garments g
  where g.embedding is not null
    and (exclude_id is null or g.id <> exclude_id)
  order by g.embedding <=> query_embedding
  limit match_count;
$$;

-- 5. OOTD Outfit Logs table
create table if not exists outfit_logs (
  id uuid primary key default gen_random_uuid(),
  worn_date date not null default current_date,
  garment_ids uuid[] not null,
  occasion text,
  weather_summary text,            -- e.g. "Taipei 21°C Cloudy"
  memo text,
  created_at timestamptz not null default now()
);

create index if not exists outfit_logs_worn_date_idx
  on outfit_logs (worn_date desc);

-- 6. Storage Bucket for garment images (Public read, Service-Role write)
insert into storage.buckets (id, name, public)
values ('garments', 'garments', true)
on conflict (id) do nothing;

-- Allow public read on garments bucket
create policy "Public read access for garments bucket"
  on storage.objects for select
  using (bucket_id = 'garments');
