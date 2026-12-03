-- Freezes each team's size within a minute of an event's check-in closing.
CREATE OR REPLACE FUNCTION public.snapshot_team_sizes() RETURNS void
LANGUAGE sql SET search_path = '' AS $$
  UPDATE public.event_teams et
  SET team_size_snapshot = (
    SELECT count(*)
    FROM public.team_memberships tm
    JOIN public.users u ON u.id = tm.user_id AND u.deactivated_at IS NULL
    WHERE tm.team_id = et.team_id
  )
  FROM public.events e
  WHERE e.id = et.event_id
    AND e.deleted_at IS NULL
    AND e.checkin_closes_at <= now()
    AND et.team_size_snapshot IS NULL;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.snapshot_team_sizes() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_cron;--> statement-breakpoint
SELECT cron.schedule('snapshot-team-sizes', '* * * * *', 'SELECT public.snapshot_team_sizes()');
