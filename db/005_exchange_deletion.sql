-- Remove the child records in the same transaction without replacing the original tables.
CREATE TRIGGER delete_exchange_participants
BEFORE DELETE ON exchanges
BEGIN
  DELETE FROM participants WHERE exchange_id = OLD.id;
END;
