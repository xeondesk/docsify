export interface DocFile {
  id: string;
  name: string;
  path: string;
  content: string;
  icon?: string;
}

export interface DocFolder {
  id: string;
  name: string;
  icon?: string;
  children: (DocFile | DocFolder)[];
}

export type DocItem = DocFile | DocFolder;

export function isFolder(item: DocItem): item is DocFolder {
  return 'children' in item;
}

export const sampleDocs: DocItem[] = [
  {
    id: "getting-started",
    name: "Getting Started",
    icon: "rocket",
    children: [
      {
        id: "introduction",
        name: "Introduction",
        path: "getting-started/introduction",
        content: `# Introduction

Welcome to **Acme Docs** — the developer platform that makes building APIs effortless.

## Why Acme?

Acme provides a unified interface for building, deploying, and monitoring APIs at scale. Our platform handles the complexity so you can focus on what matters.

### Key Features

- **Instant Deployments** — Push code and see changes live in seconds
- **Auto-scaling** — Your APIs scale automatically with demand
- **Built-in Auth** — OAuth 2.0, API keys, and JWT out of the box
- **Real-time Analytics** — Monitor performance and usage in real-time

## Quick Start

\`\`\`bash
npm install @acme/cli -g
acme init my-project
cd my-project
acme deploy
\`\`\`

> **Note:** You'll need Node.js 18+ installed on your machine.

That's it! Your API is now live at \`https://my-project.acme.dev\`.
`,
      },
      {
        id: "installation",
        name: "Installation",
        path: "getting-started/installation",
        content: `# Installation

Get started with Acme in under 2 minutes.

## Prerequisites

| Requirement | Version |
|-------------|---------|
| Node.js | 18.0+ |
| npm | 9.0+ |
| Git | 2.30+ |

## Install the CLI

\`\`\`bash
npm install -g @acme/cli
\`\`\`

## Verify Installation

\`\`\`bash
acme --version
# acme v3.2.1
\`\`\`

## Authentication

Login to your Acme account:

\`\`\`bash
acme login
\`\`\`

This will open your browser for OAuth authentication.
`,
      },
    ],
  },
  {
    id: "api-reference",
    name: "API Reference",
    icon: "code",
    children: [
      {
        id: "endpoints",
        name: "Endpoints",
        path: "api-reference/endpoints",
        content: `# API Endpoints

All API endpoints are available at \`https://api.acme.dev/v1\`.

## Authentication

Include your API key in the \`Authorization\` header:

\`\`\`bash
curl -H "Authorization: Bearer YOUR_API_KEY" \\
  https://api.acme.dev/v1/projects
\`\`\`

## Projects

### List Projects

\`\`\`
GET /v1/projects
\`\`\`

**Response:**

\`\`\`json
{
  "data": [
    {
      "id": "proj_abc123",
      "name": "my-project",
      "status": "active",
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1
  }
}
\`\`\`

### Create Project

\`\`\`
POST /v1/projects
\`\`\`

**Body:**

\`\`\`json
{
  "name": "new-project",
  "region": "us-east-1"
}
\`\`\`
`,
      },
      {
        id: "webhooks",
        name: "Webhooks",
        path: "api-reference/webhooks",
        content: `# Webhooks

Receive real-time notifications when events happen in your project.

## Setting Up Webhooks

1. Navigate to **Settings → Webhooks** in your dashboard
2. Click **Add Endpoint**
3. Enter your endpoint URL
4. Select the events you want to subscribe to

## Event Types

- \`project.created\` — A new project was created
- \`deploy.started\` — A deployment has started
- \`deploy.completed\` — A deployment finished successfully
- \`deploy.failed\` — A deployment failed

## Payload Format

\`\`\`json
{
  "id": "evt_123",
  "type": "deploy.completed",
  "data": {
    "project_id": "proj_abc",
    "deploy_id": "dpl_xyz",
    "duration_ms": 4200
  },
  "created_at": "2024-01-15T10:35:00Z"
}
\`\`\`

## Verifying Signatures

All webhook payloads include an \`X-Acme-Signature\` header. Verify it to ensure the request came from Acme.

\`\`\`javascript
import { verify } from '@acme/webhooks';

const isValid = verify(payload, signature, secret);
\`\`\`
`,
      },
    ],
  },
  {
    id: "guides",
    name: "Guides",
    icon: "book",
    children: [
      {
        id: "deployment",
        name: "Deployment",
        path: "guides/deployment",
        content: `# Deployment Guide

Learn how to deploy your application with zero downtime.

## Deployment Strategies

### Blue-Green Deployment

Acme uses blue-green deployments by default. This means:

1. Your new version is deployed alongside the current version
2. Health checks run against the new version
3. Traffic is switched atomically
4. The old version is kept as a rollback target

### Preview Deployments

Every pull request gets its own preview URL:

\`\`\`
https://pr-42--my-project.acme.dev
\`\`\`

## Configuration

Create an \`acme.config.js\` file in your project root:

\`\`\`javascript
export default {
  build: {
    command: "npm run build",
    output: "dist",
  },
  routes: [
    { path: "/api/*", handler: "api/index.js" },
    { path: "/*", static: "public" },
  ],
};
\`\`\`

## Environment Variables

Set environment variables via the CLI:

\`\`\`bash
acme env set DATABASE_URL="postgres://..."
acme env set API_SECRET="sk_live_..."
\`\`\`

> **Security:** Secrets are encrypted at rest and only available to your functions at runtime.
`,
      },
    ],
  },
];

export function findDocById(items: DocItem[], id: string): DocFile | null {
  for (const item of items) {
    if (isFolder(item)) {
      const found = findDocById(item.children, id);
      if (found) return found;
    } else if (item.id === id) {
      return item;
    }
  }
  return null;
}

export function getAllDocs(items: DocItem[]): DocFile[] {
  const docs: DocFile[] = [];
  for (const item of items) {
    if (isFolder(item)) {
      docs.push(...getAllDocs(item.children));
    } else {
      docs.push(item);
    }
  }
  return docs;
}
