CREATE TABLE IF NOT EXISTS exchanges (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  budget TEXT,
  date TEXT,
  host_token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'drawn')),
  roster_version INTEGER NOT NULL DEFAULT 0,
  assignments TEXT,
  CHECK ((status = 'open' AND assignments IS NULL)
      OR (status = 'drawn' AND assignments IS NOT NULL AND json_valid(assignments)))
) STRICT;

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS participants (
  id TEXT NOT NULL,
  exchange_id TEXT NOT NULL REFERENCES exchanges(id),
  name TEXT NOT NULL,
  wishlist TEXT,
  token_hash TEXT NOT NULL UNIQUE,
  PRIMARY KEY (exchange_id, id)
) STRICT;

--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS bump_exchange_roster
AFTER INSERT ON participants
BEGIN
  UPDATE exchanges SET roster_version = roster_version + 1 WHERE id = NEW.exchange_id;
END;
