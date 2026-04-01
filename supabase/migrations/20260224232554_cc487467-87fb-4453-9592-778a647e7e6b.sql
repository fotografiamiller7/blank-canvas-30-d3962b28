
CREATE TABLE public.page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL,
  referrer text,
  user_agent text,
  ip_hash text,
  country text,
  device_type text,
  browser text,
  os text,
  is_bot boolean DEFAULT false,
  session_id text,
  user_id uuid,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

-- Admins can read all page views
CREATE POLICY "Admins can read all page_views"
ON public.page_views
FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Anyone can insert (tracking is public, no auth required for visitors)
CREATE POLICY "Anyone can insert page_views"
ON public.page_views
FOR INSERT
WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_page_views_created_at ON public.page_views (created_at DESC);
CREATE INDEX idx_page_views_path ON public.page_views (path);
CREATE INDEX idx_page_views_is_bot ON public.page_views (is_bot);
CREATE INDEX idx_page_views_ip_hash_created ON public.page_views (ip_hash, created_at);
