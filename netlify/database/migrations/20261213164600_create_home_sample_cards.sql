CREATE TABLE imaginia_home_sample_cards (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  cards jsonb CHECK (jsonb_typeof(cards) = 'array' AND jsonb_array_length(cards) <= 4),
  version integer NOT NULL DEFAULT 0
);

INSERT INTO imaginia_home_sample_cards DEFAULT VALUES;
