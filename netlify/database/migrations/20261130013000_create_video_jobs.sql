CREATE TABLE imaginia_video_jobs (
  id uuid PRIMARY KEY,
  quota_day date NOT NULL,
  quota_slot smallint NOT NULL CHECK (quota_slot BETWEEN 1 AND 3),
  model text NOT NULL CHECK (model IN ('seedance-2.5', 'kling-4')),
  provider_id text,
  UNIQUE (quota_day, quota_slot)
);
