-- Website revision (Dec 2026): frame color, Spanish, promo codes, product options.
-- Safe to run more than once. The site keeps working before this is applied
-- (the new columns are simply not saved); promo codes need it.

-- Quote: what the customer chose
ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS frame_color text CHECK (frame_color IN ('white', 'bronze')),
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'es')),
  ADD COLUMN IF NOT EXISTS quote_mode text CHECK (quote_mode IN ('quick', 'detailed')),
  ADD COLUMN IF NOT EXISTS promo_code text,
  ADD COLUMN IF NOT EXISTS discount_amount numeric NOT NULL DEFAULT 0;

-- Quote item: per-unit option such as the 3-panel slider configuration (1/3-1/3-1/3 or 1/4-1/2-1/4)
ALTER TABLE public.quote_items
  ADD COLUMN IF NOT EXISTS config text;

-- Promo codes. Managed by the owner; read only by the apply-promo edge function
-- (service role). No public policy on purpose: codes are never sent to the browser.
CREATE TABLE IF NOT EXISTS public.promo_codes (
  code text PRIMARY KEY CHECK (code = upper(code)),
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  active boolean NOT NULL DEFAULT true,
  starts_at timestamptz,
  expires_at timestamptz,
  max_uses integer,
  uses integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percent' OR discount_value <= 100)
);

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin full access promo_codes" ON public.promo_codes;
CREATE POLICY "Admin full access promo_codes" ON public.promo_codes
  FOR ALL USING (is_admin()) WITH CHECK (is_admin());

-- Example (not run): 10% off, expires end of January
-- INSERT INTO public.promo_codes (code, description, discount_type, discount_value, expires_at)
-- VALUES ('WELCOME10', '10% off launch promo', 'percent', 10, '2027-01-31');
