ALTER TABLE imaginia_video_jobs
  DROP CONSTRAINT imaginia_video_jobs_model_check,
  ADD CONSTRAINT imaginia_video_jobs_model_check CHECK (model IN (
    'seedance-2.5', 'kling-4', 'smart-shot', 'resize-video', 'dub-video',
    'replace-background', 'relight-video', 'lip-sync'
  )),
  ADD COLUMN background_id text,
  ADD COLUMN composition_started_at timestamptz,
  ADD COLUMN composition_failed boolean NOT NULL DEFAULT false,
  ADD COLUMN result_id text;
