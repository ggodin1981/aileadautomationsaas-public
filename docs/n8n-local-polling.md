## Local n8n polling flow

Use Supabase as the handoff point between the deployed app and your local n8n instance.

### Submission flow

1. The frontend submits to `/api/lead-submit`.
2. The protected API verifies Turnstile and inserts a row into `public.leads`.
3. New rows are created with:
   - `website_url`
   - `lead_status = 'new'`
4. No webhook is fired from the app.

### Recommended n8n workflow

1. Add a `Schedule Trigger` node that runs every 1 to 5 minutes.
2. Query Supabase for rows where `lead_status = 'new'`.
3. For each row, immediately update:
   - `lead_status = 'processing'`
4. Run your enrichment/scoring steps.
5. Update the same row with fields such as:
   - `company_name`
   - `industry`
   - `summary`
   - `lead_score`
   - `lead_status = 'done'`
6. On failure, update:
   - `lead_status = 'failed'`
   - optionally `summary` or another error field with a short failure note

### Why this is the preferred setup

- Netlify can always write to Supabase.
- Local n8n can always read from Supabase.
- Your local machine does not need a public webhook URL.
- Leads keep queueing safely in Supabase while your laptop is offline.
