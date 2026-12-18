/*
# Tighten grants on admin_emails and exchange_rates

1. Changes
- REVOKE the overly broad default table privileges that were granted to anon/authenticated
  on `admin_emails` (allowlist table — nobody but service_role / dashboard should touch it).
- REVOKE write privileges from anon/authenticated on `exchange_rates` (public read only;
  writes happen server-side via service_role).

2. Security
- admin_emails: no grants to anon/authenticated at all. RLS is enabled and there are no
  policies, so even a granted SELECT would return nothing — revoking makes it airtight.
- exchange_rates: anon/authenticated keep SELECT only.

3. Notes
- `is_admin()` is SECURITY DEFINER with a locked search_path, so it can still read
  admin_emails for policy evaluation; EXECUTE was already implicitly granted, which is fine
  since it only returns a boolean with no data exposure.
*/
REVOKE ALL ON admin_emails FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON exchange_rates FROM anon, authenticated;
