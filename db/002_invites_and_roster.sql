ALTER TABLE exchanges ADD COLUMN invite_token_hash TEXT;
--> statement-breakpoint
ALTER TABLE participants ADD COLUMN status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved'));
--> statement-breakpoint
UPDATE participants SET status = 'approved'
WHERE exchange_id IN (SELECT id FROM exchanges WHERE status = 'drawn');
--> statement-breakpoint
CREATE TRIGGER bump_exchange_roster_on_approval
AFTER UPDATE OF status ON participants
WHEN OLD.status != NEW.status
BEGIN
  UPDATE exchanges SET roster_version = roster_version + 1 WHERE id = NEW.exchange_id;
END;
--> statement-breakpoint
CREATE TRIGGER bump_exchange_roster_on_removal
AFTER DELETE ON participants
BEGIN
  UPDATE exchanges SET roster_version = roster_version + 1 WHERE id = OLD.exchange_id;
END;
