CREATE TABLE academy_card_videos (
  card_id text PRIMARY KEY,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 1000),
  minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  category text NOT NULL CHECK (category IN ('marketing', 'film')),
  video_id uuid,
  ratio text CHECK (ratio IN ('16:9', '9:16')),
  CHECK ((video_id IS NULL) = (ratio IS NULL))
);
