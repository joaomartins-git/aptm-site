CREATE TABLE "instagram_token_store" (
	"id" varchar(50) PRIMARY KEY DEFAULT 'primary' NOT NULL,
	"encrypted_token" text NOT NULL,
	"encryption_iv" varchar(32) NOT NULL,
	"encryption_auth_tag" varchar(32) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_refreshed_at" timestamp with time zone,
	"last_refresh_attempt_at" timestamp with time zone,
	"last_refresh_error" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
