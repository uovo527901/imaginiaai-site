CREATE TABLE "imaginia_home_audio_community_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"browser_id" uuid NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "home_audio_community_browser_idx" ON "imaginia_home_audio_community_cards" ("browser_id","created_at");