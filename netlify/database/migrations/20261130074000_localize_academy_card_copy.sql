ALTER TABLE academy_card_videos
  ADD COLUMN copy_key text GENERATED ALWAYS AS ('academy.card.' || card_id) STORED UNIQUE;

CREATE TABLE academy_card_copy (
  copy_key text PRIMARY KEY REFERENCES academy_card_videos (copy_key) ON DELETE CASCADE,
  translations jsonb NOT NULL CHECK (jsonb_typeof(translations) = 'object'),
  retry_after timestamptz
);

INSERT INTO academy_card_copy (copy_key, translations)
SELECT copy_key, jsonb_build_object('pending', jsonb_build_object('title', title, 'description', description))
FROM academy_card_videos;

ALTER TABLE academy_card_videos DROP COLUMN title, DROP COLUMN description;
