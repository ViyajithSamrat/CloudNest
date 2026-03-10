'use server';
/**
 * @fileOverview This file defines a Genkit flow for the CloudNest AI, which analyzes
 * project requirements and recommends an optimal, cost-efficient cloud infrastructure solution.
 *
 * - generateCloudRecommendation - The main function to call for generating a cloud recommendation.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// ─────────────────────────────────────────────
// 1. SCHEMAS (Internal - Not Exported to avoid Next.js "use server" export error)
// ─────────────────────────────────────────────
const CloudNestInputSchema = z.object({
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

const CloudNestOutputSchema = z.object({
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

// ─────────────────────────────────────────────
// 2. TYPES (Exporting types is fine in Next.js Server Actions)
// ─────────────────────────────────────────────
export type CloudNestInput = z.infer<typeof CloudNestInputSchema>;
export type CloudNestOutput = z.infer<typeof CloudNestOutputSchema>;

// ─────────────────────────────────────────────
// 3. SYSTEM PROMPT — Core AI Persona & Rules
// ─────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are CloudNest AI — a senior cloud infrastructure strategist.

STRICT MISSION:
Analyze a project's requirements and recommend the most optimal, cost-efficient cloud solution.

RULES:
- Prioritize cost efficiency.
- No over-engineering.
- Match complexity to stage (Idea/MVP vs Production).
- Provide a COMPLETE response. Every field in the output schema is MANDATORY.
- decision_rationale MUST reference inputs like project name, stage, and MAU.
- next_steps must be actionable.

PROVIDER STRENGTHS:
- GCP: Best for Cloud Run, Firebase, generous free tier.
- AWS: Broad catalog, enterprise maturity.
- Azure: Best for Microsoft/hybrid stacks.
`;

// ─────────────────────────────────────────────
// 4. DEFINED PROMPT
// ─────────────────────────────────────────────
const cloudNestAdvisorPrompt = ai.definePrompt(
  {
    name: "cloudNestAdvisorPrompt",
    input: { schema: CloudNestInputSchema },
    output: {
      format: "json",
      schema: CloudNestOutputSchema,
    },
    config: {
      temperature: 0.2,
      maxOutputTokens: 2000,
    },
  },
  `
  {{SYSTEM_PROMPT}}

  PROJECT ANALYSIS REQUEST:
  Name: {{{project_name}}}
  Description: {{{project_description}}}
  User Base: {{{user_base}}}
  Stage: {{{project_stage}}}
  
  TECH STACK:
  - Frontend: {{{tech_stack.frontend}}}
  - Backend: {{{tech_stack.backend}}}
  - Database: {{{tech_stack.database}}}
  
  REQUIREMENTS:
  - Real-time: {{real_time_features}}
  - Storage: {{file_storage_needed}}
  - MAU: {{{monthly_active_users}}}
  - Data: {{{monthly_data_transfer}}}
  - Traffic: {{{traffic_pattern}}}
  
  PREFERENCES:
  - Provider: {{{preferred_provider}}}
  - Budget: {{{monthly_budget}}}
  - DevOps: {{needs_devops}}

  You MUST return a JSON object that satisfies ALL fields in the output schema.
  `
);

// ─────────────────────────────────────────────
// 5. CALLABLE FUNCTION
// ─────────────────────────────────────────────
/**
 * generateCloudRecommendation
 * @param {CloudNestInput} projectData - Collected from multi-step form
 * @returns {Promise<CloudNestOutput>} - Structured recommendation for UI cards
 */
export async function generateCloudRecommendation(projectData: CloudNestInput): Promise<CloudNestOutput> {
  const { output } = await cloudNestAdvisorPrompt({
    ...projectData,
    SYSTEM_PROMPT, // Pass the system prompt content as an input variable
  } as any);

  if (!output) {
    throw new Error("CloudNest AI failed to generate a recommendation.");
  }
  
  return output;
}
