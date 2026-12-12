ALTER TABLE "video_segments" ADD COLUMN "role" text DEFAULT 'main' NOT NULL;--> statement-breakpoint
ALTER TABLE "video_segments" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "channel" text;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "unavailable" boolean DEFAULT false NOT NULL;