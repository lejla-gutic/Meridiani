CREATE TYPE "public"."game_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
DROP INDEX "game_results_leaderboard_idx";--> statement-breakpoint
ALTER TABLE "game_results" ADD COLUMN "difficulty" "game_difficulty" DEFAULT 'medium' NOT NULL;--> statement-breakpoint
CREATE INDEX "game_results_leaderboard_idx" ON "game_results" USING btree ("game_mode","difficulty","user_id","score" DESC NULLS FIRST,"duration_ms","created_at");