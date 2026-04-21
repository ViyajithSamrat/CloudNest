'use server';
/**
 * @fileOverview This file defines the main CloudNest audit flow.
 * The architecture choice is derived from deterministic scoring first,
 * then the LLM is used to generate concise human-readable reasoning.
 *
 * - generateCloudRecommendation - The main function to call for generating a cloud recommendation.
 */

import { ai } from '@/ai/genkit';
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';
import { z } from 'genkit';
import { buildRecommendationFoundation } from '@/ai/flows/cloud-recommendation-engine';

// ─────────────────────────────────────────────
// 1. SCHEMAS
// ─────────────────────────────────────────────
const CloudNestInputSchema = z.object({
  project_name: z.string(),
  project_description: z.string(),
  user_base: z.enum(["personal", "startup", "enterprise"]),
  project_stage: z.enum(["idea", "mvp", "production"]),
  tech_stack: z.object({
    frontend: z.string(),
    backend: z.string(),
    database: z.string(),
  }),
  real_time_features: z.boolean(),
  file_storage_needed: z.boolean(),
  monthly_active_users: z.enum(["<1K", "1K-10K", "10K-100K", "100K+"]),
  monthly_data_transfer: z.enum(["<10GB", "10-100GB", "100GB+"]),
  traffic_pattern: z.enum(["bursty", "consistent", "predictable", "unknown"]),
  preferred_provider: z.enum(["AWS", "GCP", "Azure", "no_preference"]),
  monthly_budget: z.enum(["free_tier", "less_than_20", "20_100", "100_plus"]),
  needs_devops: z.boolean(),
});

const CloudNestOutputSchema = z.object({
  is_valid_input: z.boolean().describe("True if the input project details and tech stack are technically coherent and relevant to software engineering."),
  rejection_reason: z.string().nullable().describe("If is_valid_input is false, provide a professional explanation of why the input (e.g., tech stack) is irrelevant."),
  project_name: z.string(),
  summary: z.string().describe("2–3 sentence project summary"),
  workload_profile: z.object({
    hosting_preference: z.string(),
    scale_profile: z.string(),
    operations_profile: z.string(),
    data_profile: z.string(),
    dominant_constraints: z.array(z.string()).max(5),
  }),
  recommendation: z.object({
    cloud_provider: z.enum(["AWS", "GCP", "Azure"]),
    provider_reason: z.string(),
    primary_service: z.string().describe("e.g., Cloud Run, AWS Lambda, Azure Container Apps"),
    service_reason: z.string(),
    architecture_pattern: z.string().describe("e.g., Serverless, Managed Containers, Microservices on Kubernetes"),
    resource_type: z.string().describe("e.g., Serverless Function, Managed Container, Managed Kubernetes cluster"),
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
  provider_scorecard: z.array(
    z.object({
      provider: z.enum(["AWS", "GCP", "Azure"]),
      score: z.number(),
      verdict: z.enum(["Recommended", "Strong fit", "Conditional"]),
      strengths: z.array(z.string()).max(3),
      concerns: z.array(z.string()).max(2),
    })
  ).length(3),
  alternatives: z.array(
    z.object({
      provider: z.string(),
      service: z.string(),
      trade_off: z.string(),
    })
  ).max(2),
  decision_rationale: z.string().describe("3–5 sentence technical justification referencing user inputs"),
  assumptions: z.array(z.string()).max(5),
  risks: z.array(z.string()).max(4),
  next_steps: z.array(z.string()).max(4).describe("Actionable deployment or setup steps"),
});

// ─────────────────────────────────────────────
// 2. TYPES
// ─────────────────────────────────────────────
export type CloudNestInput = z.infer<typeof CloudNestInputSchema>;
export type CloudNestOutput = z.infer<typeof CloudNestOutputSchema>;

const NarrativeInputSchema = z.object({
  project_name: z.string(),
  project_description: z.string(),
  user_inputs_summary: z.string(),
  workload_profile_summary: z.string(),
  recommendation_summary: z.string(),
  provider_scorecard_summary: z.string(),
  alternatives_summary: z.string(),
  assumptions_summary: z.string(),
  risks_summary: z.string(),
});

const NarrativeOutputSchema = z.object({
  summary: z.string(),
  provider_reason: z.string(),
  service_reason: z.string(),
  decision_rationale: z.string(),
  next_steps: z.array(z.string()).max(4),
  cost_saving_tips: z.array(z.string()).max(3),
});

const narrativePromptTemplate = `You are CloudNest AI, a principal cloud architect writing the final audit narrative.

The provider and primary service have already been selected by deterministic scoring. Do not replace them with a different provider or service.

Your job:
1. Explain why the selected provider and service fit the user's real constraints.
2. Reference the trade-offs versus the alternatives.
3. Keep the language practical, deployment-oriented, and specific to the provided workload.
4. Avoid generic cloud marketing language.

Project: {{{project_name}}}
Description: {{{project_description}}}

User inputs summary:
{{{user_inputs_summary}}}

Workload profile:
{{{workload_profile_summary}}}

Selected recommendation:
{{{recommendation_summary}}}

Provider scorecard:
{{{provider_scorecard_summary}}}

Alternatives:
{{{alternatives_summary}}}

Assumptions:
{{{assumptions_summary}}}

Known risks:
{{{risks_summary}}}

Return JSON only. The summary must be 2-3 sentences. The next steps must be concrete implementation actions, not vague advice.`

const cloudNestNarrativePrompt = ai.definePrompt(
  {
    name: 'cloudNestNarrativePrompt',
    input: { schema: NarrativeInputSchema },
    output: {
      format: 'json',
      schema: NarrativeOutputSchema,
    },
    config: {
      temperature: 0.2,
    },
  },
  narrativePromptTemplate
);

const backupGeminiApiKey =
  process.env.GEMINI_FALLBACK_API_KEY ||
  process.env.GEMINI_API_KEY_BACKUP ||
  process.env.GOOGLE_GENAI_API_KEY_BACKUP ||
  process.env.GEMINI_SECONDARY_API_KEY;

const backupAi = backupGeminiApiKey
  ? genkit({
      plugins: [googleAI({ apiKey: backupGeminiApiKey })],
      model: 'googleai/gemini-2.5-flash',
    })
  : null;

const backupCloudNestNarrativePrompt = backupAi
  ? backupAi.definePrompt(
      {
        name: 'cloudNestNarrativePromptBackup',
        input: { schema: NarrativeInputSchema },
        output: {
          format: 'json',
          schema: NarrativeOutputSchema,
        },
        config: {
          temperature: 0.2,
        },
      },
      narrativePromptTemplate
    )
  : null;

function normalizeTrafficPattern(pattern: CloudNestInput['traffic_pattern']) {
  return pattern === 'unknown' ? 'predictable' : pattern;
}

function isClearlyInvalid(input: CloudNestInput) {
  const nonsenseWords = ['pizza', 'burger', 'cat', 'dog', 'banana', 'car', 'bicycle'];
  const techValues = [
    input.project_description,
    input.tech_stack.frontend,
    input.tech_stack.backend,
    input.tech_stack.database,
  ].join(' ').toLowerCase();

  return nonsenseWords.some((word) => techValues.includes(word));
}

function isRateLimitError(error: unknown) {
  if (!error) return false;
  const message = String((error as any)?.message ?? error).toLowerCase();
  return (
    message.includes('resource_exhausted') ||
    message.includes('too many requests') ||
    message.includes('quota exceeded') ||
    message.includes('rate-limit') ||
    message.includes('rate limit') ||
    message.includes('429')
  );
}

function isRecoverableNarrativeError(error: unknown) {
  if (!error) return false;
  const message = String((error as any)?.message ?? error).toLowerCase();
  return (
    isRateLimitError(error) ||
    message.includes('forbidden') ||
    message.includes('permission denied') ||
    message.includes('unauthorized') ||
    message.includes('api key') ||
    message.includes('disabled') ||
    message.includes('resource exhausted') ||
    message.includes('unavailable') ||
    message.includes('service unavailable') ||
    message.includes('deadline exceeded') ||
    message.includes('timed out') ||
    message.includes('503')
  );
}

function extractRetrySeconds(error: unknown) {
  const message = String((error as any)?.message ?? error);
  const match = message.match(/retry in\s+([\d.]+)s/i);
  if (!match) return null;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? Math.ceil(parsed) : null;
}

let narrativeProviderAvailabilityCache: boolean | null = null;

async function canUseNarrativeProvider() {
  if (narrativeProviderAvailabilityCache !== null) {
    return narrativeProviderAvailabilityCache;
  }

  const primaryKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY;

  if (!primaryKey) {
    narrativeProviderAvailabilityCache = false;
    return false;
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(primaryKey)}`,
      { method: 'GET', cache: 'no-store' }
    );

    narrativeProviderAvailabilityCache = response.ok;
    return narrativeProviderAvailabilityCache;
  } catch {
    narrativeProviderAvailabilityCache = false;
    return false;
  }
}

// ─────────────────────────────────────────────
// 4. CALLABLE FUNCTION
// ─────────────────────────────────────────────
/**
 * generateCloudRecommendation
 * @param {CloudNestInput} projectData - Data from the multi-step form.
 * @returns {Promise<CloudNestOutput>} - Structured recommendation.
 */
export async function generateCloudRecommendation(projectData: CloudNestInput): Promise<CloudNestOutput> {
  const normalizedInput: CloudNestInput = {
    ...projectData,
    traffic_pattern: normalizeTrafficPattern(projectData.traffic_pattern),
  };

  if (isClearlyInvalid(normalizedInput)) {
    return {
      is_valid_input: false,
      rejection_reason: 'The submitted project details contain non-technical or irrelevant stack values. Please provide an actual software stack and workload description.',
      project_name: normalizedInput.project_name,
      summary: 'The audit could not proceed because the supplied project data is not technically coherent.',
      workload_profile: {
        hosting_preference: 'Unavailable',
        scale_profile: 'Unavailable',
        operations_profile: 'Unavailable',
        data_profile: 'Unavailable',
        dominant_constraints: ['Invalid technical input'],
      },
      recommendation: {
        cloud_provider: 'GCP',
        provider_reason: 'Unavailable because the input failed validation.',
        primary_service: 'Unavailable',
        service_reason: 'Unavailable because the input failed validation.',
        architecture_pattern: 'Unavailable',
        resource_type: 'Unavailable',
        database: 'Unavailable',
        storage: null,
        cdn: null,
        ci_cd: null,
      },
      cost_estimate: {
        monthly_traffic: 'Unavailable',
        estimated_monthly_cost: 'Unavailable',
        cost_tier: 'Free',
        cost_saving_tips: ['Provide a valid workload description first.'],
      },
      provider_scorecard: [
        { provider: 'AWS', score: 0, verdict: 'Conditional', strengths: [], concerns: ['Input invalid'] },
        { provider: 'GCP', score: 0, verdict: 'Conditional', strengths: [], concerns: ['Input invalid'] },
        { provider: 'Azure', score: 0, verdict: 'Conditional', strengths: [], concerns: ['Input invalid'] },
      ],
      alternatives: [],
      decision_rationale: 'No recommendation was produced because the technical inputs were not valid.',
      assumptions: ['Valid project details are required before a recommendation can be generated.'],
      risks: ['Invalid project input prevents architecture analysis.'],
      next_steps: ['Replace non-technical stack values with actual frontend, backend, and database technologies.'],
    };
  }

  const foundation = buildRecommendationFoundation(normalizedInput);

  const narrativeInput = {
    project_name: normalizedInput.project_name,
    project_description: normalizedInput.project_description,
    user_inputs_summary: [
      `Stage: ${normalizedInput.project_stage}`,
      `User base: ${normalizedInput.user_base}`,
      `Frontend: ${normalizedInput.tech_stack.frontend}`,
      `Backend: ${normalizedInput.tech_stack.backend}`,
      `Database: ${normalizedInput.tech_stack.database}`,
      `Traffic: ${normalizedInput.monthly_active_users} MAU, ${normalizedInput.monthly_data_transfer} transfer, ${normalizedInput.traffic_pattern} traffic`,
      `Real-time: ${normalizedInput.real_time_features ? 'yes' : 'no'}`,
      `File storage: ${normalizedInput.file_storage_needed ? 'yes' : 'no'}`,
      `DevOps: ${normalizedInput.needs_devops ? 'required' : 'minimal'}`,
      `Provider preference: ${normalizedInput.preferred_provider}`,
      `Budget: ${normalizedInput.monthly_budget}`,
    ].join('\n'),
    workload_profile_summary: [
      `Hosting preference: ${foundation.workload_profile.hosting_preference}`,
      `Scale profile: ${foundation.workload_profile.scale_profile}`,
      `Operations profile: ${foundation.workload_profile.operations_profile}`,
      `Data profile: ${foundation.workload_profile.data_profile}`,
      `Constraints: ${foundation.workload_profile.dominant_constraints.join('; ')}`,
    ].join('\n'),
    recommendation_summary: [
      `Provider: ${foundation.recommendation.cloud_provider}`,
      `Primary service: ${foundation.recommendation.primary_service}`,
      `Architecture pattern: ${foundation.recommendation.architecture_pattern}`,
      `Resource type: ${foundation.recommendation.resource_type}`,
      `Database: ${foundation.recommendation.database}`,
      `Storage: ${foundation.recommendation.storage || 'none'}`,
      `CDN: ${foundation.recommendation.cdn || 'none'}`,
      `CI/CD: ${foundation.recommendation.ci_cd || 'none'}`,
      `Cost baseline: ${foundation.cost_estimate.estimated_monthly_cost}`,
    ].join('\n'),
    provider_scorecard_summary: foundation.provider_scorecard
      .map((entry) => `${entry.provider}: score ${entry.score}, verdict ${entry.verdict}. Strengths: ${entry.strengths.join(' | ') || 'none'}. Concerns: ${entry.concerns.join(' | ') || 'none'}.`)
      .join('\n'),
    alternatives_summary: foundation.alternatives
      .map((alt) => `${alt.provider} via ${alt.service}: ${alt.trade_off}`)
      .join('\n'),
    assumptions_summary: foundation.assumptions.join('\n'),
    risks_summary: foundation.risks.join('\n'),
  };

  let narrativeOutput: z.infer<typeof NarrativeOutputSchema>;

  try {
    if (!(await canUseNarrativeProvider())) {
      throw new Error('Gemini API unavailable for current key configuration.');
    }

    const { output } = await cloudNestNarrativePrompt(narrativeInput);
    if (!output) {
      throw new Error('Narrative output was empty');
    }
    narrativeOutput = output;
  } catch (error) {
    if (!isRecoverableNarrativeError(error)) {
      throw error;
    }

    if (backupCloudNestNarrativePrompt) {
      try {
        const { output: backupOutput } = await backupCloudNestNarrativePrompt(narrativeInput);
        if (backupOutput) {
          narrativeOutput = backupOutput;

          return {
            is_valid_input: true,
            rejection_reason: null,
            project_name: normalizedInput.project_name,
            summary: narrativeOutput.summary,
            workload_profile: foundation.workload_profile,
            recommendation: {
              ...foundation.recommendation,
              provider_reason: narrativeOutput.provider_reason,
              service_reason: narrativeOutput.service_reason,
            },
            cost_estimate: {
              ...foundation.cost_estimate,
              cost_saving_tips: narrativeOutput.cost_saving_tips,
            },
            provider_scorecard: foundation.provider_scorecard,
            alternatives: foundation.alternatives,
            decision_rationale: narrativeOutput.decision_rationale,
            assumptions: foundation.assumptions,
            risks: foundation.risks,
            next_steps: narrativeOutput.next_steps,
          };
        }
      } catch {
        // Fall through to deterministic fallback if backup key also fails.
      }
    }

    const retrySeconds = extractRetrySeconds(error);
    const errorMessage = String((error as any)?.message ?? error).toLowerCase();
    const providerHint =
      errorMessage.includes('disabled') || errorMessage.includes('forbidden')
        ? 'Enable the Generative Language API for your Google Cloud project and verify the API key is authorized for Gemini.'
        : 'Retry AI narrative enrichment later when the provider service is available.';
    const provider = foundation.recommendation.cloud_provider;
    const service = foundation.recommendation.primary_service;
    const scorecard = foundation.provider_scorecard
      .map((entry) => `${entry.provider}: ${entry.score}`)
      .join(', ');

    narrativeOutput = {
      summary: `CloudNest generated this recommendation using deterministic scoring because the AI narrative service is temporarily unavailable. The selected stack still reflects your workload constraints and provider ranking.`,
      provider_reason: `${provider} ranked highest in the scorecard (${scorecard}) for your current workload shape, budget band, traffic pattern, and feature requirements.`,
      service_reason: `${service} best matches the selected provider and your operational profile (${foundation.workload_profile.operations_profile.toLowerCase()}) while keeping deployment complexity controlled for this stage.`,
      decision_rationale: `The recommendation is based on deterministic workload scoring rather than free-form generation. Inputs such as stage, MAU band, data transfer, traffic pattern, real-time needs, storage requirements, budget, and provider preference were weighted to produce a provider rank and service mapping. This removes one-size-fits-all bias and ensures repeatable architecture decisions.`,
      next_steps: [
        `Provision the recommended core services on ${provider}: ${service}, ${foundation.recommendation.database}${foundation.recommendation.storage ? `, ${foundation.recommendation.storage}` : ''}${foundation.recommendation.cdn ? `, ${foundation.recommendation.cdn}` : ''}.`,
        `Set up CI/CD with ${foundation.recommendation.ci_cd || 'GitHub Actions'} and deploy an initial staging environment with environment-specific configuration.`,
        `Run load testing for the selected MAU and transfer band, then tune autoscaling, concurrency, and database connection limits before production cutover.`,
        retrySeconds
          ? `Retry AI narrative enrichment in about ${retrySeconds} seconds to attach a more detailed natural-language explanation.`
          : providerHint,
      ],
      cost_saving_tips: [
        'Use autoscaling and scale-to-zero patterns where applicable to avoid idle compute spend.',
        'Apply object storage lifecycle and CDN cache policies to reduce transfer and storage costs.',
        'Set budget alerts and right-size database/compute tiers after observing real production traffic.',
      ],
    };
  }

  return {
    is_valid_input: true,
    rejection_reason: null,
    project_name: normalizedInput.project_name,
    summary: narrativeOutput.summary,
    workload_profile: foundation.workload_profile,
    recommendation: {
      ...foundation.recommendation,
      provider_reason: narrativeOutput.provider_reason,
      service_reason: narrativeOutput.service_reason,
    },
    cost_estimate: {
      ...foundation.cost_estimate,
      cost_saving_tips: narrativeOutput.cost_saving_tips,
    },
    provider_scorecard: foundation.provider_scorecard,
    alternatives: foundation.alternatives,
    decision_rationale: narrativeOutput.decision_rationale,
    assumptions: foundation.assumptions,
    risks: foundation.risks,
    next_steps: narrativeOutput.next_steps,
  };
}
