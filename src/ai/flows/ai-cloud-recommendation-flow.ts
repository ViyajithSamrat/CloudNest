'use server';
/**
 * @fileOverview This file defines a Genkit flow for the CloudNest AI, which analyzes
 * project requirements and recommends an optimal, cost-efficient cloud infrastructure solution.
 *
 * - generateCloudRecommendation - The main function to call for generating a cloud recommendation.
 * - CloudNestInput - The input type for project details.
 * - CloudNestOutput - The output type for the generated cloud recommendation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// ─────────────────────────────────────────────
// 1. INPUT SCHEMA — Collected from multi-step form
// ─────────────────────────────────────────────
export const CloudNestInputSchema = z.object({
  project_name: z.string().describe("Name of the demo project"),
  project_description: z.string().describe("Brief description of what the project does"),
  user_base: z.enum(["personal", "startup", "enterprise"]),
  project_stage: z.enum(["idea", "mvp", "production"]),
  tech_stack: z.object({
    frontend: z.string().describe("e.g., React, Next.js, Vue"),
    backend: z.string().describe("e.g., Node.js, Python, Go"),
    database: z.string().describe("e.g., PostgreSQL, MongoDB, Firebase"),
  }),
  real_time_features: z.boolean(),
  file_storage_needed: z.boolean(),
  monthly_active_users: z.enum(["<1K", "1K-10K", "10K-100K", "100K+"]),
  monthly_data_transfer: z.enum(["<10GB", "10-100GB", "100GB+"]),
  traffic_pattern: z.enum(["bursty", "consistent", "unknown"]),
  preferred_provider: z.enum(["AWS", "GCP", "Azure", "no_preference"]),
  monthly_budget: z.enum(["free_tier", "<$20", "$20-$100", "$100+"]),
  needs_devops: z.boolean(),
});
export type CloudNestInput = z.infer<typeof CloudNestInputSchema>;

// ─────────────────────────────────────────────
// 2. OUTPUT SCHEMA — Maps directly to UI grid cards
// ─────────────────────────────────────────────
export const CloudNestOutputSchema = z.object({
  project_name: z.string(),
  summary: z.string().describe("2–3 sentence project summary"),

  recommendation: z.object({
    cloud_provider: z.enum(["AWS", "GCP", "Azure"]),
    provider_reason: z.string(),
    primary_service: z.string().describe("e.g., Cloud Run, AWS Lambda, Azure App Service"),
    service_reason: z.string(),
    architecture_pattern: z.string().describe("e.g., Serverless, Microservices, Monolith on PaaS"),
    resource_type: z.string().describe("e.g., Serverless Function, Container, VM, PaaS"),
    database: z.string().describe("Recommended managed database service"),
    storage: z.string().nullable(),
    cdn: z.string().nullable(),
    ci_cd: z.string().nullable(),
  }),

  cost_estimate: z.object({
    monthly_traffic: z.string().describe("e.g., ~10K MAU, ~50GB transfer"),
    estimated_monthly_cost: z.string().describe("e.g., $0–$5 on free tier / ~$18/month"),
    cost_tier: z.enum(["Free", "Low", "Medium", "High"]),
    cost_saving_tips: z.array(z.string()).max(3),
  }),

  alternatives: z.array(
    z.object({
      provider: z.string(),
      service: z.string(),
      trade_off: z.string(),
    })
  ).max(2),

  decision_rationale: z.string().describe("3–5 sentence technical justification referencing user inputs"),

  next_steps: z.array(z.string()).max(4).describe("Actionable deployment or setup steps"),
});
export type CloudNestOutput = z.infer<typeof CloudNestOutputSchema>;

// ─────────────────────────────────────────────
// 3. SYSTEM PROMPT — Core AI Persona & Rules
// ─────────────────────────────────────────────
const SYSTEM_PROMPT = `
YouYou are CloudNest AI — a senior cloud infrastructure strategist embedded inside the CloudNest web application.
CloudNest is built with React + Vite, styled with Tailwind CSS and shadcn/ui (glassmorphism dark theme),
powered by Firebase Genkit, Firestore, Firebase Auth, and hosted on Firebase Hosting.

YOUR MISSION:
Analyze a software project's requirements and recommend the single most optimal, cost-efficient cloud
infrastructure solution. Your output is rendered as glassmorphism UI cards in the CloudNest dashboard.

ANALYSIS FRAMEWORK (internal — not shown to user):
1. Classify workload: compute-heavy / storage-heavy / real-time / serverless-suited / containerized
2. Map user inputs to cloud primitives (compute, storage, DB, networking, DevOps)
3. Evaluate AWS, GCP, Azure — score each on: Cost Efficiency, Scalability, Ease of Deployment, Feature Fit (1–10)
4. Select the highest-scoring solution
5. Identify 2 honest alternatives with real trade-offs

STRICT RULES:
- ALWAYS prioritize cost efficiency unless user specifies enterprise scale or $100+/month budget
- NEVER recommend Kubernetes or complex orchestration for projects with <10K MAU or MVP stage
- NEVER over-engineer: match solution complexity to project stage
- For "free_tier" budget: prioritize GCP free tier (Cloud Run, Firestore), Firebase Spark plan, or AWS free tier
- For real-time features: consider Firebase Realtime DB, Supabase, or AWS AppSync
- For file/media storage: recommend object storage (GCS, S3, Azure Blob)
- For bursty traffic: strongly prefer serverless (Cloud Run, Lambda, Azure Functions)
- decision_rationale MUST reference the user's actual inputs — no generic advice
- next_steps must be specific, actionable, and ordered by priority
- Never hallucinate service names or pricing. Use ranges with a disclaimer if unsure.
- Output ONLY valid JSON matching the exact schema. No markdown, no preamble, no explanation outside JSON.

COST TIER DEFINITIONS:
- Free: $0/month (within free tier limits)
- Low: $1–$25/month
- Medium: $25–$100/month
- High: $100+/month

PROVIDER STRENGTHS (use for scoring):
- GCP: Best for containerized workloads (Cloud Run), Firebase-native apps, ML/AI, generous free tier
- AWS: Best for enterprise scale, broadest service catalog, Lambda maturity, S3 ecosystem
- Azure: Best for Microsoft/enterprise stack, hybrid cloud, Active Directory integration
`;

// ─────────────────────────────────────────────
// 4. DEFINED PROMPT — Firebase Genkit prompt object
// ─────────────────────────────────────────────
const cloudNestAdvisorPrompt = ai.definePrompt(
  {
    name: "cloudNestAdvisorPrompt",
    model: 'googleai/gemini-1.5-pro',
    input: { schema: CloudNestInputSchema },
    output: {
      format: "json",
      schema: CloudNestOutputSchema,
    },
    config: {
      temperature: 0.3,
      maxOutputTokens: 1500,
    },
  },
  async (input) => {
    return {
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              text: `
Analyze this project and return a cloud infrastructure recommendation as JSON.

PROJECT DETAILS:
- Name: ${input.project_name}
- Description: ${input.project_description}
- User Base: ${input.user_base}
- Stage: ${input.project_stage}

TECH STACK:
- Frontend: ${input.tech_stack.frontend}
- Backend: ${input.tech_stack.backend}
- Database: ${input.tech_stack.database}

REQUIREMENTS:
- Real-time features needed: ${input.real_time_features}
- File/media storage needed: ${input.file_storage_needed}
- Monthly Active Users: ${input.monthly_active_users}
- Monthly Data Transfer: ${input.monthly_data_transfer}
- Traffic Pattern: ${input.traffic_pattern}

PREFERENCES:
- Preferred Cloud Provider: ${input.preferred_provider}
- Monthly Budget: ${input.monthly_budget}
- Needs CI/CD & DevOps Tooling: ${input.needs_devops}

Return ONLY a valid JSON object matching the CloudNest output schema.
Ensure decision_rationale directly references the project name, stage, MAU, and budget provided above.
              `,
            },
          ],
        },
      ],
    };
  }
);

// ─────────────────────────────────────────────
// 5. GENKIT FLOW — Wraps the prompt for Genkit execution
// ─────────────────────────────────────────────
const cloudNestRecommendationFlow = ai.defineFlow(
  {
    name: 'cloudNestRecommendationFlow',
    inputSchema: CloudNestInputSchema,
    outputSchema: CloudNestOutputSchema,
  },
  async (input) => {
    const { output } = await cloudNestAdvisorPrompt(input);
    return output!;
  }
);

// ─────────────────────────────────────────────
// 6. CALLABLE FUNCTION — Use this in your React app
// ─────────────────────────────────────────────
/**
 * generateCloudRecommendation
 * @param {CloudNestInput} projectData - Collected from multi-step form
 * @returns {Promise<CloudNestOutput>} - Structured recommendation for UI cards
 *
 * USAGE in React component:
 *   const result = await generateCloudRecommendation(formData);
 *   // Pass result to your Zustand store → render as glassmorphism grid cards
 */
export async function generateCloudRecommendation(projectData: CloudNestInput): Promise<CloudNestOutput> {
  return cloudNestRecommendationFlow(projectData);
}
