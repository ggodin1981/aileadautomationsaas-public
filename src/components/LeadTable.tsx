export type Lead = {
  id: string;
  website_url: string;
  company_name: string | null;
  industry: string | null;
  summary: string | null;
  lead_score: number | null;
  lead_status: string | null;
  automation_provider?: string | null;
  processed_at?: string | null;
  last_error?: string | null;
  created_at: string;
};

function getScoreClass(score: number) {
  if (score >= 80) return 'badge-high';
  if (score >= 50) return 'badge-medium';
  return 'badge-low';
}

function normalizeWorkflowStatus(status: string | null | undefined) {
  const normalized = status?.trim().toLowerCase();

  if (!normalized) return 'new';
  if (['new', 'queued', 'pending'].includes(normalized)) return 'new';
  if (['processing', 'running', 'in_progress'].includes(normalized)) return 'processing';
  if (['done', 'completed', 'complete', 'success'].includes(normalized)) return 'done';
  if (['failed', 'error'].includes(normalized)) return 'failed';

  return 'done';
}

function formatWorkflowStatus(status: string | null | undefined) {
  const normalized = normalizeWorkflowStatus(status);
  if (normalized === 'new') return 'Queued';
  if (normalized === 'processing') return 'Processing';
  if (normalized === 'failed') return 'Failed';
  return 'Done';
}

function getStatusClass(status: string | null | undefined) {
  const normalized = normalizeWorkflowStatus(status);
  return `status-badge status-${normalized}`;
}

function formatProvider(
  provider: string | null | undefined,
  status: string | null | undefined,
) {
  const normalizedStatus = normalizeWorkflowStatus(status);

  if (!provider) {
    if (normalizedStatus === 'new') return 'Queued';
    if (normalizedStatus === 'processing') return 'Running';
    if (normalizedStatus === 'failed') return 'Needs Review';
    return null;
  }

  return provider
    .split(/[_-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function LeadTable({ leads }: { leads: Lead[] }) {
  if (leads.length === 0) {
    return (
      <div className="empty-state">
        No leads yet. Submit a website URL to trigger the AI workflow.
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="lead-table">
        <thead>
          <tr>
            <th>Company</th>
            <th>Industry</th>
            <th>Website</th>
            <th>Score</th>
            <th>Status</th>
            <th>Summary</th>
          </tr>
        </thead>

        <tbody>
          {leads.map((lead) => {
            const score = lead.lead_score || 0;
            const workflowStatus = formatWorkflowStatus(lead.lead_status);
            const providerLabel = formatProvider(
              lead.automation_provider,
              lead.lead_status,
            );
            const showMetaRow =
              Boolean(providerLabel) ||
              Boolean(lead.processed_at) ||
              Boolean(lead.last_error);

            return (
              <tr key={lead.id}>
                <td>
                  <div className="company-cell">
                    <strong>
                      {lead.company_name || 'Processing AI...'}
                    </strong>

                    <span>
                      {new Date(lead.created_at).toLocaleString()}
                    </span>
                  </div>
                </td>

                <td>{lead.industry || '-'}</td>

                <td>
                  <a
                    href={lead.website_url}
                    target="_blank"
                    rel="noreferrer"
                    className="website-link"
                  >
                    {lead.website_url}
                  </a>
                </td>

                <td>
                  <div className="score-stack">
                    <span className={`score-badge ${getScoreClass(score)}`}>
                      {score}
                    </span>
                    <span className="quality-label">
                      {score >= 80 ? 'High' : score >= 50 ? 'Medium' : 'Low'}
                    </span>
                  </div>
                </td>

                <td>
                  <span className={getStatusClass(lead.lead_status)}>
                    {workflowStatus}
                  </span>
                </td>

                <td className="summary-cell">
                  <div className="summary-stack">
                    <span>
                      {lead.summary || 'Queued for automation processing...'}
                    </span>

                    {showMetaRow ? (
                      <div className="lead-meta-row">
                        {providerLabel ? (
                          <span className="provider-pill">
                            {providerLabel}
                          </span>
                        ) : null}

                        {lead.processed_at ? (
                          <span className="meta-note">
                            Processed {new Date(lead.processed_at).toLocaleString()}
                          </span>
                        ) : null}

                        {lead.last_error ? (
                          <span className="meta-note meta-error">
                            {lead.last_error}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
