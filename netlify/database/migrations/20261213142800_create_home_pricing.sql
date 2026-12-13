CREATE TABLE imaginia_home_pricing (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  config jsonb NOT NULL CHECK (jsonb_typeof(config) = 'object')
);
