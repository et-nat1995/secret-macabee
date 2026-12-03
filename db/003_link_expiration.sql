ALTER TABLE exchanges ADD COLUMN host_expires_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE exchanges ADD COLUMN invite_expires_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE participants ADD COLUMN token_expires_at INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE exchanges SET host_expires_at = unixepoch() + 30 * 86400;
--> statement-breakpoint
UPDATE participants SET token_expires_at = unixepoch() + 30 * 86400;
