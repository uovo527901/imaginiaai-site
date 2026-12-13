CREATE TABLE imaginia_video_studio_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  settings jsonb NOT NULL CHECK (jsonb_typeof(settings) = 'object')
);
