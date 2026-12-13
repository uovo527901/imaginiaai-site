CREATE TABLE "imaginia_home_card_overrides" (
	"card_id" text PRIMARY KEY,
	"title" text,
	"description" text,
	"photo" text,
	"hidden" boolean DEFAULT false NOT NULL,
	"label" text
);
