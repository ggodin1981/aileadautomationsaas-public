# AI Lead Automation SaaS - n8n + OpenAI + Supabase + React

An AI-powered lead automation SaaS that scrapes company websites, summarizes business details, scores lead quality, stores leads in a CRM dashboard, and triggers automated email and Slack follow-ups using n8n, OpenAI, Supabase, and React.




## Demo Live
https://aileadautomation.netlify.app

## UI Preview 
![img1](docs/img1.png)
![img2](docs/img2.png)

## Overview

This project is designed as a real business workflow, not a generic starter app. It combines AI enrichment, SaaS-style lead handling, CRM visibility, and automated outreach in one end-to-end system.

This is a strong portfolio project for AI Automation Engineer roles because it combines:

- AI data extraction with OpenAI
- workflow orchestration with n8n
- lead storage with Supabase/Postgres
- dashboard delivery with React
- automated follow-up via email and Slack

## MVP Scope

- Submit website URL
- n8n scrapes website content
- OpenAI extracts business info
- AI summary and lead score are generated
- Save lead data to Supabase/Postgres
- React dashboard shows leads
- Send email follow-up
- Send Slack alert for high-quality leads

## End-to-End Workflow

1. A user submits a company website URL from the React app.
2. The request is passed into an n8n workflow.
3. n8n scrapes and cleans website content.
4. OpenAI extracts business details from the content.
5. The workflow generates an AI summary and lead score.
6. Lead records are stored in Supabase/Postgres.
7. The React dashboard displays the leads in a CRM-style interface.
8. Qualified leads trigger automated email follow-up and Slack alerts.

## Core Stack

- Frontend: React + TypeScript + Vite
- Database: Supabase + Postgres
- Automation: n8n
- AI: OpenAI
- Notifications: Email + Slack

## Project Direction

This repository is intentionally aligned with:

- AI automation
- SaaS product workflow
- CRM lead management
- real business operations

## Why This Project Matters

This project demonstrates how to connect:

- user input
- web scraping
- AI summarization
- lead scoring
- CRM storage
- workflow automation
- outbound follow-up

That makes it a credible project reference for AI automation jobs, SaaS prototyping, and client automation use cases.

## Local Development

Run locally:

```bash
npm install
npm run dev
```

Run checks:

```bash
npm run build
npm run lint
```

## Environment

The app expects Supabase environment variables in `.env`:

```env
VITE_SUPABASE_URL=your-project-url-or-project-ref
VITE_SUPABASE_ANON_KEY=your-anon-key
```

If only a Supabase project reference is provided, the app will normalize it into the standard `https://<project-ref>.supabase.co` format.

For Netlify:

- The dashboard build can use `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, plain `SUPABASE_URL` / `SUPABASE_ANON_KEY`, or Supabase's `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- The lead submission API now runs as a Netlify Function at `/api/lead-submit`.
- Production submissions should also set `SUPABASE_SERVICE_ROLE_KEY` and `TURNSTILE_SECRET_KEY` in Netlify environment variables.
