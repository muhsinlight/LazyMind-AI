CREATE TABLE "daily_activity_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" timestamp NOT NULL,
	"app_name" text NOT NULL,
	"category" text,
	"total_duration" integer DEFAULT 0 NOT NULL,
	"session_count" integer DEFAULT 0 NOT NULL,
	"first_seen" timestamp,
	"last_seen" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "daily_summaries_user_date_app_unique" UNIQUE("user_id","date","app_name")
);
--> statement-breakpoint
ALTER TABLE "daily_activity_summaries" ADD CONSTRAINT "daily_activity_summaries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "daily_summaries_user_id_date_idx" ON "daily_activity_summaries" USING btree ("user_id","date");--> statement-breakpoint
CREATE INDEX "daily_summaries_user_category_date_idx" ON "daily_activity_summaries" USING btree ("user_id","category","date");