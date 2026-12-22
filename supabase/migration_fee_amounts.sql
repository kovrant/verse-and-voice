-- 2026-12-22 security/schema audit, item 6: remember what was actually paid.
--
-- fee_payments only stored "paid / not paid". The amount on screen came from the
-- student's CURRENT fee, so raising a fee from 30 to 40 silently rewrote every
-- past month to 40. Now a payment keeps its own amount and currency.
--
-- A trigger fills them in the moment a month is marked paid (all paths: Fees
-- page, student page, SQL). Marking it unpaid clears them, so a mistake can be
-- corrected: fix the fee, then mark it paid again.
--
-- Months already paid stay NULL = "amount not recorded"; the app falls back to
-- the student's current fee for those, exactly as before.
--
-- Also allows more fee currencies: CAD, AUD, EUR, AED, QAR, KWD, OMR.
--
-- Additive: changes no existing row. Idempotent. Runs as one transaction.

BEGIN;

ALTER TABLE public.fee_payments
  ADD COLUMN IF NOT EXISTS amount numeric,
  ADD COLUMN IF NOT EXISTS currency text;

ALTER TABLE public.fee_payments DROP CONSTRAINT IF EXISTS fee_payments_amount_check;
ALTER TABLE public.fee_payments ADD CONSTRAINT fee_payments_amount_check
  CHECK (amount >= 0 AND (amount IS NULL) = (currency IS NULL));

ALTER TABLE public.students DROP CONSTRAINT IF EXISTS students_fee_currency_check;
ALTER TABLE public.students ADD CONSTRAINT students_fee_currency_check
  CHECK (fee_currency IN ('PKR', 'USD', 'GBP', 'SAR', 'BHD',
                          'CAD', 'AUD', 'EUR', 'AED', 'QAR', 'KWD', 'OMR'));

CREATE OR REPLACE FUNCTION public.stamp_fee_amount()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.is_paid IS NOT TRUE THEN
    NEW.amount := NULL;
    NEW.currency := NULL;
  ELSIF NEW.amount IS NULL AND (TG_OP = 'INSERT' OR OLD.is_paid IS NOT TRUE) THEN
    SELECT s.fee, s.fee_currency INTO NEW.amount, NEW.currency
    FROM public.students s WHERE s.id = NEW.student_id;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.stamp_fee_amount() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS fee_payments_stamp_amount ON public.fee_payments;
CREATE TRIGGER fee_payments_stamp_amount
  BEFORE INSERT OR UPDATE ON public.fee_payments
  FOR EACH ROW EXECUTE FUNCTION public.stamp_fee_amount();

-- Record that this script ran (see okf/database/migration-pipeline.md).
INSERT INTO supabase_migrations.schema_migrations (version, name)
SELECT '20261222000001', 'fee_amounts'
WHERE NOT EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '20261222000001');

COMMIT;
