
-- Create notifications table
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can read their own notifications
CREATE POLICY "Users can read own notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can update (mark as read) their own notifications
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

-- Service role / trigger can insert
CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Trigger function: auto-create notification when admin replies
CREATE OR REPLACE FUNCTION public.notify_on_admin_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ticket_user_id uuid;
  v_ticket_subject text;
BEGIN
  IF NEW.is_admin = true THEN
    SELECT user_id, subject INTO v_ticket_user_id, v_ticket_subject
    FROM support_tickets WHERE id = NEW.ticket_id;

    IF v_ticket_user_id IS NOT NULL THEN
      INSERT INTO notifications (user_id, ticket_id, message)
      VALUES (
        v_ticket_user_id,
        NEW.ticket_id,
        'Nova resposta no ticket: ' || COALESCE(v_ticket_subject, 'Sem assunto')
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Attach trigger
CREATE TRIGGER trg_notify_on_admin_reply
  AFTER INSERT ON public.support_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_admin_reply();

-- Index for performance
CREATE INDEX idx_notifications_user_unread ON public.notifications (user_id, read) WHERE read = false;
