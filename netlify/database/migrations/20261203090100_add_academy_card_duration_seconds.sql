ALTER TABLE academy_card_videos
  ADD COLUMN duration_seconds integer CHECK (duration_seconds BETWEEN 1 AND 86400),
  DROP CONSTRAINT academy_video_requires_duration_and_ratio,
  ADD CONSTRAINT academy_video_requires_duration_and_ratio
    CHECK (video_id IS NULL OR ((duration_seconds IS NOT NULL OR minutes IS NOT NULL) AND ratio IS NOT NULL));
