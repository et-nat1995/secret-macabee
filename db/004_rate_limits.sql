CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT NOT NULL,
  reset_at INTEGER NOT NULL,
  hits INTEGER NOT NULL CHECK (hits > 0),
  PRIMARY KEY (bucket, reset_at)
) STRICT;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS rate_limits_reset_idx ON rate_limits (reset_at);
