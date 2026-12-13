CREATE TABLE imaginia_home_academy_showcase (
  card_id text PRIMARY KEY,
  title text CHECK (char_length(title) BETWEEN 1 AND 100),
  photo text,
  hidden boolean NOT NULL DEFAULT false
);
