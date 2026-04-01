
ALTER TABLE public.support_tickets 
  ADD COLUMN priority text NOT NULL DEFAULT 'normal',
  ADD COLUMN category text DEFAULT NULL;

ALTER TABLE public.support_tickets DROP CONSTRAINT support_tickets_status_check;
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_status_check 
  CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed'));
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_priority_check 
  CHECK (priority IN ('low', 'normal', 'high', 'urgent'));
ALTER TABLE public.support_tickets ADD CONSTRAINT support_tickets_category_check 
  CHECK (category IS NULL OR category IN ('bug', 'duvida', 'pagamento', 'extensao', 'conta', 'outro'));
