CREATE TABLE lipsync_characters (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 20),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  media_id text NOT NULL UNIQUE,
  media_type text NOT NULL,
  media_size integer NOT NULL CHECK (media_size BETWEEN 12 AND 16777216),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, slot)
);

CREATE INDEX lipsync_characters_owner_created_idx ON lipsync_characters (owner_id, created_at, id);
