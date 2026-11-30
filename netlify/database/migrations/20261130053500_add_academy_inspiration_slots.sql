ALTER TABLE academy_card_videos
  ADD COLUMN inspiration_slot integer UNIQUE,
  ADD CONSTRAINT academy_inspiration_slot_requires_video
    CHECK (inspiration_slot IS NULL OR (inspiration_slot > 0 AND video_id IS NOT NULL));
