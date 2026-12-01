BEGIN;

ALTER TABLE public.account_deletion_requests
  ALTER COLUMN user_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS subject_user_id uuid,
  ADD COLUMN IF NOT EXISTS requester_email text,
  ADD COLUMN IF NOT EXISTS transfer_to_user_id uuid,
  ADD COLUMN IF NOT EXISTS transfer_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_error text;

UPDATE public.account_deletion_requests
SET subject_user_id = user_id
WHERE subject_user_id IS NULL;

ALTER TABLE public.account_deletion_requests
  DROP CONSTRAINT IF EXISTS account_deletion_requests_user_id_fkey,
  ADD CONSTRAINT account_deletion_requests_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.account_deletion_requests
  DROP CONSTRAINT IF EXISTS check_deletion_status,
  ADD CONSTRAINT check_deletion_status
    CHECK (status IN ('pending', 'confirmed', 'processing', 'completed', 'rejected'));

CREATE OR REPLACE FUNCTION public.transfer_account_deletion_workspace(
  p_request_id uuid,
  p_target_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  deletion_request public.account_deletion_requests%ROWTYPE;
  source_user_id uuid;
BEGIN
  SELECT *
  INTO deletion_request
  FROM public.account_deletion_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND
    OR deletion_request.status <> 'processing'
    OR p_target_user_id IS NULL
  THEN
    RAISE EXCEPTION 'Deletion request is not ready for workspace transfer';
  END IF;

  IF deletion_request.transfer_completed_at IS NOT NULL THEN
    RETURN;
  END IF;

  source_user_id := COALESCE(deletion_request.subject_user_id, deletion_request.user_id);

  IF source_user_id IS NULL
    OR deletion_request.tenant_id <> source_user_id
    OR deletion_request.transfer_to_user_id IS DISTINCT FROM p_target_user_id
    OR source_user_id = p_target_user_id
  THEN
    RAISE EXCEPTION 'Invalid account deletion workspace transfer';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.tenant_members
    WHERE tenant_id = p_target_user_id
      AND user_id = p_target_user_id
      AND active
      AND role = 'owner'
  ) THEN
    RAISE EXCEPTION 'Selected member already owns another workspace';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.tenant_members
    WHERE tenant_id = source_user_id
      AND user_id = source_user_id
      AND active
      AND role = 'owner'
  ) THEN
    RAISE EXCEPTION 'Workspace owner membership was not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.tenant_members
    WHERE tenant_id = source_user_id
      AND user_id = p_target_user_id
      AND active
      AND role <> 'owner'
  ) THEN
    RAISE EXCEPTION 'Selected member is not an active member of this workspace';
  END IF;

  DELETE FROM public.tenant_members
  WHERE tenant_id = source_user_id
    AND user_id = source_user_id
    AND role = 'owner';

  UPDATE public.tenant_members
  SET tenant_id = p_target_user_id,
      role = CASE WHEN user_id = p_target_user_id THEN 'owner' ELSE role END
  WHERE tenant_id = source_user_id;

  UPDATE public.activity_logs SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.products SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.sales SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.categories SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.custom_fields SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.business_settings SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.debts SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.inventory_takes SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.tenant_subscriptions SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.debt_payment_records SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.sale_idempotency SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.waafipay_subscription_payments SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.data_export_requests SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;
  UPDATE public.account_deletion_requests SET tenant_id = p_target_user_id WHERE tenant_id = source_user_id;

  UPDATE public.account_deletion_requests
  SET transfer_completed_at = now(),
      last_error = NULL
  WHERE id = p_request_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.transfer_account_deletion_workspace(uuid, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_account_deletion_workspace(uuid, uuid)
  TO service_role;

COMMIT;
