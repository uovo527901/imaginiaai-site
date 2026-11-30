ALTER TABLE academy_card_videos
  ALTER COLUMN minutes DROP NOT NULL,
  DROP CONSTRAINT academy_card_videos_check,
  ADD CONSTRAINT academy_video_requires_duration_and_ratio
    CHECK (video_id IS NULL OR (minutes IS NOT NULL AND ratio IS NOT NULL));
