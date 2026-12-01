CREATE OR REPLACE FUNCTION public.notify_poll_votes_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM new_rows) THEN
    PERFORM realtime.send('{}'::jsonb, 'poll_updated', 'poll:results', false);
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_poll_votes_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM new_rows) OR EXISTS (SELECT 1 FROM old_rows) THEN
    PERFORM realtime.send('{}'::jsonb, 'poll_updated', 'poll:results', false);
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_poll_votes_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM old_rows) THEN
    PERFORM realtime.send('{}'::jsonb, 'poll_updated', 'poll:results', false);
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_poll_votes_insert() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_poll_votes_update() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.notify_poll_votes_delete() FROM PUBLIC;

DROP TRIGGER IF EXISTS poll_votes_realtime_insert ON public.poll_votes;
CREATE TRIGGER poll_votes_realtime_insert
  AFTER INSERT ON public.poll_votes
  REFERENCING NEW TABLE AS new_rows
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_poll_votes_insert();

DROP TRIGGER IF EXISTS poll_votes_realtime_update ON public.poll_votes;
CREATE TRIGGER poll_votes_realtime_update
  AFTER UPDATE ON public.poll_votes
  REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_poll_votes_update();

DROP TRIGGER IF EXISTS poll_votes_realtime_delete ON public.poll_votes;
CREATE TRIGGER poll_votes_realtime_delete
  AFTER DELETE ON public.poll_votes
  REFERENCING OLD TABLE AS old_rows
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_poll_votes_delete();