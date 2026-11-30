ALTER TABLE imaginia_video_jobs
  DROP CONSTRAINT imaginia_video_jobs_quota_day_quota_slot_key,
  ALTER COLUMN quota_slot DROP NOT NULL,
  ADD COLUMN quota_scope text,
  ADD UNIQUE (quota_day, quota_scope, quota_slot);
