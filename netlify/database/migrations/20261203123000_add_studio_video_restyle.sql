ALTER TABLE imaginia_video_jobs
  DROP CONSTRAINT imaginia_video_jobs_model_check,
  ADD CONSTRAINT imaginia_video_jobs_model_check CHECK (model IN (
    'seedance-2.5', 'kling-4', 'magi-2', 'smart-shot', 'resize-video', 'dub-video',
    'replace-background', 'relight-video', 'lip-sync', 'studio-restyle'
  ));
