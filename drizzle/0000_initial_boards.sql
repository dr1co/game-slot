CREATE TABLE "boards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(64) NOT NULL,
	"management_token_hash" varchar(64) NOT NULL,
	"title" varchar(100) NOT NULL,
	"description" varchar(280),
	"capacity" integer DEFAULT 12 NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "boards_public_id_unique" UNIQUE("public_id"),
	CONSTRAINT "boards_capacity_positive" CHECK ("boards"."capacity" > 0),
	CONSTRAINT "boards_title_nonblank" CHECK (length(trim("boards"."title")) > 0),
	CONSTRAINT "boards_expiry_after_creation" CHECK ("boards"."expires_at" > "boards"."created_at")
);
--> statement-breakpoint
CREATE TABLE "picks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"board_id" uuid NOT NULL,
	"slot_index" integer NOT NULL,
	"provider" varchar(32) NOT NULL,
	"provider_game_id" varchar(128) NOT NULL,
	"game_title" varchar(255) NOT NULL,
	"cover_url" text,
	"nickname" varchar(40) NOT NULL,
	"note" varchar(280),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "picks_board_slot_unique" UNIQUE("board_id","slot_index"),
	CONSTRAINT "picks_board_game_unique" UNIQUE("board_id","provider","provider_game_id"),
	CONSTRAINT "picks_slot_nonnegative" CHECK ("picks"."slot_index" >= 0),
	CONSTRAINT "picks_nickname_nonblank" CHECK (length(trim("picks"."nickname")) > 0)
);
--> statement-breakpoint
ALTER TABLE "picks" ADD CONSTRAINT "picks_board_id_boards_id_fk" FOREIGN KEY ("board_id") REFERENCES "public"."boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "boards_expires_at_idx" ON "boards" USING btree ("expires_at");