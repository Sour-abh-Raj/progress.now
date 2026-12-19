-- Migration 004: Google Play subscriptions
-- Stores one row per Google Play purchase token. Rows are written only by the
-- server (service role) after the token has been verified with the Google Play
-- Developer API. Users can read their own rows but never write them.

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL DEFAULT 'google_play' CHECK (platform IN ('google_play')),
  product_id TEXT NOT NULL,
  base_plan_id TEXT,
  purchase_token TEXT NOT NULL UNIQUE,
  linked_purchase_token TEXT,
  state TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE,
  auto_renewing BOOLEAN NOT NULL DEFAULT FALSE,
  acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  raw JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_expires_at ON public.subscriptions(expires_at);

DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view own subscriptions"
  ON public.subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- No INSERT/UPDATE/DELETE policies: only the service role (which bypasses RLS)
-- may write, from /api/billing/verify and /api/billing/rtdn.
