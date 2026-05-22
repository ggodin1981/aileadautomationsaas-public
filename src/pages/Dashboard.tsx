import { useEffect, useMemo, useState } from 'react';
import { supabase, supabaseConfigError } from '../lib/supabaseClient';
import { LeadForm } from '../components/LeadForm';
import { LeadTable } from '../components/LeadTable';

type Lead = {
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

export function Dashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [errorMessage, setErrorMessage] = useState<string | null>(
    supabaseConfigError
  );
  const modeLabel =
    (import.meta.env.VITE_DEMO_MODE_LABEL as string | undefined)?.trim() ||
    'Queue Only';

  async function loadLeads() {
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMessage(error.message);
    } else {
      setLeads(data || []);
      setErrorMessage(null);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadLeads();

    const interval = setInterval(() => {
      loadLeads();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const stats = useMemo(() => {
    return {
      total: leads.length,
      high: leads.filter((x) => (x.lead_score || 0) >= 80).length,
      medium: leads.filter(
        (x) => (x.lead_score || 0) >= 50 && (x.lead_score || 0) < 80
      ).length,
      low: leads.filter((x) => (x.lead_score || 0) < 50).length,
      queued: leads.filter((x) => !x.lead_status || x.lead_status === 'new').length,
      processing: leads.filter((x) => x.lead_status === 'processing').length,
    };
  }, [leads]);

  return (
    <main className="dashboard-container">
      <div className="hero-section">
        <div className="hero-copy">
          <span className="hero-badge">AI Workflow Orchestration</span>
          <span className="mode-badge">{modeLabel}</span>

          <h1>AI Lead Automation SaaS</h1>
          <p className="hero-subtitle">
            I build practical AI automation workflows, lead generation systems, and
            internal business tools, and I’m open to long-term opportunities.
          </p>

          <p className="hero-text">
            AI Lead Automation SaaS for capturing inbound company URLs, enriching
            business data, scoring lead quality, and automating CRM workflows through
            Supabase, n8n, Make, Zapier, or custom AI agents.
          </p>

          <div className="provider-strip" aria-label="Supported automation providers">
            <span>n8n</span>
            <span>Make</span>
            <span>Zapier</span>
            <span>Custom AI Agents</span>
          </div>

          <div className="service-strip" aria-label="AI automation services">
            <span>AI Automation Engineer</span>
            <span>n8n Developer</span>
            <span>Lead Generation Automation</span>
            <span>CRM Workflow Builder</span>
            <span>Supabase + OpenAI Integration</span>
          </div>
        </div>

        <div className="hero-actions">
          <button className="refresh-btn" onClick={loadLeads}>
            Refresh Leads
          </button>

          <a className="secondary-btn" href="#contact-demo">
            View Demo Or Connect
          </a>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total Leads</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="stat-card">
          <span>High Quality</span>
          <strong>{stats.high}</strong>
        </div>

        <div className="stat-card">
          <span>Medium Quality</span>
          <strong>{stats.medium}</strong>
        </div>

        <div className="stat-card">
          <span>Low Quality</span>
          <strong>{stats.low}</strong>
        </div>

        <div className="stat-card">
          <span>Queued</span>
          <strong>{stats.queued}</strong>
        </div>

        <div className="stat-card">
          <span>Processing</span>
          <strong>{stats.processing}</strong>
        </div>
      </div>

      {errorMessage ? (
        <div className="error-box">{errorMessage}</div>
      ) : null}

      <LeadForm onLeadCreated={loadLeads} />

      <div className="section-header">
        <h2>Lead Dashboard</h2>

        <span>
          {loading ? 'Refreshing workflow queue...' : `${leads.length} leads loaded`}
        </span>
      </div>

      <LeadTable leads={leads} />

      <section className="marketplace-panel" aria-labelledby="template-heading">
        <div className="marketplace-copy">
          <span className="contact-tag">Workflow Template</span>
          <h2 id="template-heading">A working automation template for lead capture, enrichment, and follow-up</h2>
          <p>
            This project is not only a dashboard. It also shows the automation flow
            behind it: web form submission, Supabase lead queueing, AI enrichment,
            workflow processing, and updates sent across connected tools.
          </p>
        </div>

        <figure className="workflow-figure">
          <img
            className="workflow-image"
            src="/workflow-template.svg"
            alt="Workflow template showing webhook intake, AI enrichment, Slack and email updates, and sync back to Supabase."
          />
          <figcaption className="workflow-caption">
            Example automation design: form submission enters the workflow, enrichment runs,
            notifications are sent, and the updated lead is written back to the dashboard.
          </figcaption>
        </figure>

        <div className="marketplace-grid">
          <div className="marketplace-card">
            <strong>Lead Capture Template</strong>
            <p>
              A reusable setup for collecting company URLs, validating submissions,
              storing leads in Supabase, and preparing records for downstream AI
              processing.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Slack And Email Updates</strong>
            <p>
              The workflow can send lead updates to Slack and email notifications through
              Gmail or compatible email providers when a lead is processed or when a
              team needs to review the result.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Sync Back To The Dashboard</strong>
            <p>
              After enrichment and scoring, the workflow writes the updated lead back to
              Supabase so the dashboard stays current with status, summary, score, and
              processing results.
            </p>
          </div>
        </div>
      </section>

      <section className="marketplace-panel" aria-labelledby="hire-me-heading">
        <div className="marketplace-copy">
          <span className="contact-tag">Work With Me</span>
          <h2 id="hire-me-heading">Looking for help with AI automation, workflows, or business systems?</h2>
          <p>
            I work with founders, agencies, and teams that need help connecting tools,
            improving manual workflows, and building useful systems around APIs,
            webhooks, and AI features. I’m also open to steady full-time or long-term
            roles if there is a strong fit.
          </p>
        </div>

        <div className="marketplace-grid">
          <div className="marketplace-card">
            <strong>What I Build</strong>
            <p>
              Lead generation flows, n8n workflows, Supabase backends, OpenAI
              integrations, CRM automations, webhook flows, and simple internal tools
              that support day-to-day operations.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Where I Can Help</strong>
            <p>
              Teams that want to reduce manual work, connect software, automate lead
              handling, or build internal systems around APIs, webhooks, and AI-assisted
              processing.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Engagement Options</strong>
            <p>
              MVP automation setups, lead pipeline improvements, workflow cleanup,
              custom integrations for growth, sales, recruiting, and operations, plus
              longer-term support when needed.
            </p>
          </div>
        </div>

        <div className="marketplace-grid">
          <div className="marketplace-card">
            <strong>Relevant Work</strong>
            <p>
              AI automation workflows, n8n development, lead generation automation, CRM
              workflow integration, Supabase development, OpenAI-powered enrichment, and
              internal business automation.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Remote Delivery</strong>
            <p>
              Available for remote collaboration on startup MVPs, internal automation
              support, and ongoing workflow improvements for teams that need practical
              implementation.
            </p>
          </div>

          <div className="marketplace-card">
            <strong>Role Fit</strong>
            <p>
              A good fit for workflow-focused builds, technical operations systems, API
              integrations, and applied AI work where practical implementation matters
              more than hype. I’m open to stable roles with teams that value reliable
              execution and clear communication.
            </p>
          </div>
        </div>
      </section>

      <section id="contact-demo" className="contact-panel">
        <div className="contact-copy">
          <span className="contact-tag">Demo Or Connect</span>
          <h2>If this looks useful for your business, I can help build something similar.</h2>
          <p>
            I work on practical AI and automation systems for lead generation, CRM
            workflows, recruiting pipelines, internal operations, and business processes
            across n8n, Make, Zapier, Supabase, OpenAI, and related tools.
          </p>
        </div>

        <div className="contact-cards">
          <div className="contact-card">
            <strong>Use Cases</strong>
            <p>
              Lead enrichment, contact discovery, CRM qualification, recruiting
              pipelines, support triage, and document-based AI workflows.
            </p>
          </div>

          <div className="contact-card">
            <strong>Platform Fit</strong>
            <p>
              This approach works with Supabase as the queue layer and with automation
              tools that can read, process, and write back results.
            </p>
          </div>

          <div className="contact-card">
            <strong>Work With Me</strong>
            <p>
              Book a walkthrough if you want to see the demo, or reach out if you want
              help building a custom workflow for your team, agency, startup, or
              internal project.
            </p>
            <div className="contact-actions">
              <a
                className="contact-link contact-link-primary"
                href="mailto:gregorio.godin@ggodin?subject=Automation%20Workflow%20Demo"
              >
                Book A Demo
              </a>

              <a
                className="contact-link"
                href="mailto:gregorio.godin@ggodin?subject=AI%20Automation%20Project%20Inquiry"
              >
                Get In Touch
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
