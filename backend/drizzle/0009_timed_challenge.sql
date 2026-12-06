CREATE TYPE "public"."answer_correctness" AS ENUM('yes', 'partially', 'no');--> statement-breakpoint
ALTER TYPE "public"."game_mode" ADD VALUE 'timed_challenge';--> statement-breakpoint
CREATE TABLE "timed_challenge_games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"deadline_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"result_id" uuid,
	CONSTRAINT "timed_challenge_games_result_id_unique" UNIQUE("result_id")
);
--> statement-breakpoint
CREATE TABLE "timed_challenge_rounds" (
	"game_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_id" integer NOT NULL,
	"answer_lng" double precision,
	"answer_lat" double precision,
	"points" integer,
	"correctness" "answer_correctness",
	"answered_at" timestamp with time zone,
	CONSTRAINT "timed_challenge_rounds_game_id_position_pk" PRIMARY KEY("game_id","position")
);
--> statement-breakpoint
ALTER TABLE "timed_challenge_games" ADD CONSTRAINT "timed_challenge_games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timed_challenge_games" ADD CONSTRAINT "timed_challenge_games_result_id_game_results_id_fk" FOREIGN KEY ("result_id") REFERENCES "public"."game_results"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timed_challenge_rounds" ADD CONSTRAINT "timed_challenge_rounds_game_id_timed_challenge_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."timed_challenge_games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timed_challenge_rounds" ADD CONSTRAINT "timed_challenge_rounds_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "timed_challenge_games_user_idx" ON "timed_challenge_games" USING btree ("user_id","finished_at");--> statement-breakpoint
CREATE UNIQUE INDEX "timed_challenge_rounds_game_question_idx" ON "timed_challenge_rounds" USING btree ("game_id","question_id");