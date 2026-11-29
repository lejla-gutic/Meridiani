CREATE TYPE "public"."game_mode" AS ENUM('cities', 'countries', 'guess_country');--> statement-breakpoint
CREATE TABLE "game_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"game_mode" "game_mode" NOT NULL,
	"score" integer NOT NULL,
	"correct_answers" integer NOT NULL,
	"duration_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_results_score_check" CHECK ("game_results"."score" >= 0),
	CONSTRAINT "game_results_correct_answers_check" CHECK ("game_results"."correct_answers" >= 0),
	CONSTRAINT "game_results_duration_ms_check" CHECK ("game_results"."duration_ms" >= 0)
);
--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;