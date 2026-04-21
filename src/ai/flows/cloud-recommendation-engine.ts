import type { CloudNestInput } from '@/ai/flows/ai-cloud-recommendation-flow';

export type CloudProvider = 'AWS' | 'GCP' | 'Azure';

export type ProviderScorecardEntry = {
  provider: CloudProvider;
  score: number;
  verdict: 'Recommended' | 'Strong fit' | 'Conditional';
  strengths: string[];
  concerns: string[];
};

export type WorkloadProfile = {
  hosting_preference: string;
  scale_profile: string;
  operations_profile: string;
  data_profile: string;
  dominant_constraints: string[];
};

export type RecommendationFoundation = {
  workload_profile: WorkloadProfile;
  recommendation: {
    cloud_provider: CloudProvider;
    primary_service: string;
    architecture_pattern: string;
    resource_type: string;
    database: string;
    storage: string | null;
    cdn: string | null;
    ci_cd: string | null;
  };
  cost_estimate: {
    monthly_traffic: string;
    estimated_monthly_cost: string;
    cost_tier: 'Free' | 'Low' | 'Medium' | 'High';
  };
  provider_scorecard: ProviderScorecardEntry[];
  alternatives: Array<{
    provider: CloudProvider;
    service: string;
    trade_off: string;
  }>;
  assumptions: string[];
  risks: string[];
};

type ProviderAccumulator = {
  provider: CloudProvider;
  score: number;
  strengths: string[];
  concerns: string[];
};

function includesAny(value: string, words: string[]) {
  return words.some((word) => value.includes(word));
}

function mapDatabase(provider: CloudProvider, databaseInput: string) {
  const normalized = databaseInput.toLowerCase();

  if (includesAny(normalized, ['firestore', 'firebase'])) {
    return provider === 'GCP' ? 'Firestore' : provider === 'AWS' ? 'DynamoDB' : 'Azure Cosmos DB';
  }

  if (includesAny(normalized, ['postgres', 'postgresql'])) {
    return provider === 'AWS'
      ? 'Amazon RDS for PostgreSQL'
      : provider === 'GCP'
        ? 'Cloud SQL for PostgreSQL'
        : 'Azure Database for PostgreSQL';
  }

  if (includesAny(normalized, ['mysql', 'mariadb'])) {
    return provider === 'AWS'
      ? 'Amazon RDS for MySQL'
      : provider === 'GCP'
        ? 'Cloud SQL for MySQL'
        : 'Azure Database for MySQL';
  }

  if (includesAny(normalized, ['mongo'])) {
    return provider === 'AWS'
      ? 'Amazon DocumentDB'
      : provider === 'GCP'
        ? 'MongoDB Atlas on Google Cloud'
        : 'Azure Cosmos DB for MongoDB';
  }

  if (includesAny(normalized, ['redis', 'cache'])) {
    return provider === 'AWS'
      ? 'Amazon ElastiCache for Redis'
      : provider === 'GCP'
        ? 'Memorystore for Redis'
        : 'Azure Cache for Redis';
  }

  return provider === 'AWS'
    ? 'Amazon RDS for PostgreSQL'
    : provider === 'GCP'
      ? 'Cloud SQL for PostgreSQL'
      : 'Azure Database for PostgreSQL';
}

function mapStorage(provider: CloudProvider, fileStorageNeeded: boolean) {
  if (!fileStorageNeeded) return null;
  return provider === 'AWS'
    ? 'Amazon S3'
    : provider === 'GCP'
      ? 'Cloud Storage'
      : 'Azure Blob Storage';
}

function mapCdn(provider: CloudProvider, monthlyDataTransfer: CloudNestInput['monthly_data_transfer']) {
  if (monthlyDataTransfer === '<10GB') return null;
  return provider === 'AWS'
    ? 'CloudFront'
    : provider === 'GCP'
      ? 'Cloud CDN'
      : 'Azure Front Door';
}

function mapCiCd(provider: CloudProvider, needsDevops: boolean) {
  if (!needsDevops) return 'GitHub Actions';
  return provider === 'AWS'
    ? 'GitHub Actions + CodePipeline'
    : provider === 'GCP'
      ? 'GitHub Actions + Cloud Build'
      : 'GitHub Actions + Azure DevOps';
}

function servicePlan(provider: CloudProvider, input: CloudNestInput) {
  const highScale = input.monthly_active_users === '100K+' || input.monthly_active_users === '10K-100K';
  const veryHighScale = input.monthly_active_users === '100K+';
  const lowOpsBias = !input.needs_devops || input.project_stage !== 'production';
  const bursty = input.traffic_pattern === 'bursty';

  if (veryHighScale && input.needs_devops && input.project_stage === 'production') {
    return provider === 'AWS'
      ? { primary_service: 'Amazon EKS', architecture_pattern: 'Microservices on managed Kubernetes', resource_type: 'Managed Kubernetes cluster' }
      : provider === 'GCP'
        ? { primary_service: 'GKE Autopilot', architecture_pattern: 'Microservices on managed Kubernetes', resource_type: 'Managed Kubernetes cluster' }
        : { primary_service: 'Azure Kubernetes Service', architecture_pattern: 'Microservices on managed Kubernetes', resource_type: 'Managed Kubernetes cluster' };
  }

  if (lowOpsBias || bursty) {
    return provider === 'AWS'
      ? { primary_service: 'AWS Lambda + API Gateway', architecture_pattern: 'Serverless web application', resource_type: 'Functions plus managed API gateway' }
      : provider === 'GCP'
        ? { primary_service: 'Cloud Run', architecture_pattern: 'Serverless container platform', resource_type: 'Managed container service' }
        : { primary_service: 'Azure Container Apps', architecture_pattern: 'Serverless container platform', resource_type: 'Managed container service' };
  }

  if (highScale || input.traffic_pattern === 'consistent') {
    return provider === 'AWS'
      ? { primary_service: 'Amazon ECS Fargate', architecture_pattern: 'Containerized application platform', resource_type: 'Managed containers' }
      : provider === 'GCP'
        ? { primary_service: 'Cloud Run', architecture_pattern: 'Managed container platform', resource_type: 'Managed container service' }
        : { primary_service: 'Azure App Service', architecture_pattern: 'Managed application platform', resource_type: 'PaaS application service' };
  }

  return provider === 'AWS'
    ? { primary_service: 'AWS App Runner', architecture_pattern: 'Managed web application platform', resource_type: 'Managed application service' }
    : provider === 'GCP'
      ? { primary_service: 'Cloud Run', architecture_pattern: 'Managed container platform', resource_type: 'Managed container service' }
      : { primary_service: 'Azure Container Apps', architecture_pattern: 'Managed container platform', resource_type: 'Managed container service' };
}

function estimateCost(input: CloudNestInput, provider: CloudProvider, primaryService: string) {
  const serviceBump = primaryService.includes('Kubernetes') || primaryService.includes('EKS') || primaryService.includes('GKE') || primaryService.includes('AKS') ? 2 :
    primaryService.includes('Fargate') ? 1 : 0;

  const mauIndex = input.monthly_active_users === '<1K' ? 0 : input.monthly_active_users === '1K-10K' ? 1 : input.monthly_active_users === '10K-100K' ? 2 : 3;
  const transferIndex = input.monthly_data_transfer === '<10GB' ? 0 : input.monthly_data_transfer === '10-100GB' ? 1 : 2;
  const featureBump = (input.real_time_features ? 1 : 0) + (input.file_storage_needed ? 1 : 0);
  const score = mauIndex + transferIndex + featureBump + serviceBump;

  const providerBias = provider === 'GCP' ? 0 : provider === 'AWS' ? 1 : 1;
  const normalizedScore = score + providerBias;

  const estimatedMonthlyCost = normalizedScore <= 1
    ? '$0-$15'
    : normalizedScore <= 3
      ? '$15-$60'
      : normalizedScore <= 5
        ? '$60-$180'
        : '$180+';

  const costTier = normalizedScore <= 1 ? 'Free' : normalizedScore <= 3 ? 'Low' : normalizedScore <= 5 ? 'Medium' : 'High';

  return {
    monthly_traffic: `${input.monthly_active_users} MAU, ${input.monthly_data_transfer} transfer`,
    estimated_monthly_cost: estimatedMonthlyCost,
    cost_tier: costTier as 'Free' | 'Low' | 'Medium' | 'High',
  };
}

function pushStrength(provider: ProviderAccumulator, score: number, reason: string) {
  provider.score += score;
  provider.strengths.push(reason);
}

function pushConcern(provider: ProviderAccumulator, reason: string) {
  provider.concerns.push(reason);
}

export function buildRecommendationFoundation(input: CloudNestInput): RecommendationFoundation {
  const frontend = input.tech_stack.frontend.toLowerCase();
  const backend = input.tech_stack.backend.toLowerCase();
  const database = input.tech_stack.database.toLowerCase();

  const providers: ProviderAccumulator[] = [
    { provider: 'AWS', score: 50, strengths: [], concerns: [] },
    { provider: 'GCP', score: 50, strengths: [], concerns: [] },
    { provider: 'Azure', score: 50, strengths: [], concerns: [] },
  ];

  const aws = providers[0];
  const gcp = providers[1];
  const azure = providers[2];

  if (input.preferred_provider !== 'no_preference') {
    providers.forEach((provider) => {
      if (provider.provider === input.preferred_provider) {
        pushStrength(provider, 18, `Matches the user's preferred provider: ${input.preferred_provider}.`);
      } else {
        pushConcern(provider, 'Not the user preferred provider.');
      }
    });
  }

  if (includesAny(frontend, ['next', 'react', 'node']) || includesAny(backend, ['node', 'typescript', 'javascript'])) {
    pushStrength(gcp, 8, 'Strong fit for modern web workloads on managed containers and serverless runtimes.');
    pushStrength(aws, 7, 'Mature support for JavaScript and containerized web application stacks.');
    pushStrength(azure, 5, 'Good fit for managed web applications, though not the strongest default for this stack.');
  }

  if (includesAny(backend, ['.net', 'c#', 'dotnet']) || includesAny(database, ['sql server'])) {
    pushStrength(azure, 14, 'Best ecosystem alignment for .NET and Microsoft-centric workloads.');
    pushConcern(gcp, 'Less natural fit for Microsoft-first application stacks.');
  }

  if (includesAny(backend, ['python', 'ml', 'ai', 'fastapi']) || includesAny(input.project_description.toLowerCase(), ['analytics', 'ml', 'ai', 'inference'])) {
    pushStrength(gcp, 10, 'Strong fit for data-heavy and AI-adjacent workloads.');
    pushStrength(aws, 7, 'Broad service breadth for AI and data pipelines.');
  }

  if (includesAny(database, ['firestore', 'firebase'])) {
    pushStrength(gcp, 18, 'Native alignment with Firebase and Firestore minimizes integration overhead.');
    pushConcern(aws, 'Would require a data-model migration away from Firebase-centric services.');
    pushConcern(azure, 'Would require a data-model migration away from Firebase-centric services.');
  }

  if (input.project_stage === 'idea' || input.project_stage === 'mvp') {
    pushStrength(gcp, 8, 'Low-ops managed platforms are efficient for early-stage delivery.');
    pushStrength(azure, 6, 'Managed application services reduce setup time for a smaller team.');
    pushStrength(aws, 5, 'Good options exist, but the service surface can be heavier for a small team.');
  }

  if (input.project_stage === 'production' || input.user_base === 'enterprise') {
    pushStrength(aws, 10, 'Mature production patterns and broad service depth for sustained workloads.');
    pushStrength(azure, 8, 'Strong governance and enterprise integration capabilities.');
    pushStrength(gcp, 6, 'Operationally efficient, but not always the default enterprise choice.');
  }

  if (input.traffic_pattern === 'bursty') {
    pushStrength(gcp, 9, 'Scale-to-zero and request-driven runtimes handle bursty traffic well.');
    pushStrength(aws, 8, 'Serverless primitives handle highly variable traffic efficiently.');
  }

  if (input.traffic_pattern === 'consistent') {
    pushStrength(aws, 8, 'Consistent traffic maps well to always-on managed containers.');
    pushStrength(azure, 7, 'Stable workloads fit well on managed app platforms and container apps.');
    pushStrength(gcp, 4, 'Still viable, though its biggest advantage is usually burst elasticity.');
  }

  if (input.real_time_features) {
    pushStrength(aws, 7, 'Real-time patterns benefit from the breadth of AWS eventing and networking services.');
    pushStrength(gcp, 6, 'Managed containers can still support websocket and push-heavy workloads well.');
    pushStrength(azure, 5, 'Real-time support is available but less often the strongest default.');
  }

  if (input.file_storage_needed) {
    pushStrength(aws, 6, 'Object storage and CDN integration are strong for file-centric applications.');
    pushStrength(gcp, 5, 'Managed storage integrates cleanly with container platforms.');
    pushStrength(azure, 5, 'Blob storage is a solid fit for asset-heavy applications.');
  }

  if (!input.needs_devops) {
    pushStrength(gcp, 8, 'Low operational overhead favors Cloud Run-style managed delivery.');
    pushStrength(azure, 6, 'Managed PaaS options reduce the need for a dedicated DevOps layer.');
    pushStrength(aws, 4, 'Achievable, but AWS often rewards stronger platform engineering maturity.');
  } else {
    pushStrength(aws, 8, 'Good fit when the team wants explicit control over deployment and runtime behavior.');
    pushStrength(azure, 6, 'Supports structured enterprise CI/CD and governance workflows.');
    pushStrength(gcp, 5, 'Can support this well, though it shines most in low-ops designs.');
  }

  if (input.monthly_budget === 'free_tier') {
    pushStrength(gcp, 8, 'Entry workloads often benefit from efficient managed container pricing.');
    pushStrength(aws, 5, 'Possible within budget, though the architecture must stay lean.');
    pushStrength(azure, 4, 'Feasible, but free-tier efficiency is less often the main advantage.');
  }

  if (input.monthly_budget === '100_plus') {
    pushStrength(aws, 7, 'Higher budget makes AWS breadth and production patterns more attractive.');
    pushStrength(azure, 6, 'Higher budget supports stronger governance and enterprise service use.');
  }

  if (input.monthly_data_transfer === '100GB+') {
    pushStrength(aws, 6, 'Heavy transfer workloads map well to strong CDN and storage options.');
    pushStrength(gcp, 5, 'Good edge delivery support, especially for web-heavy platforms.');
    pushStrength(azure, 4, 'Viable, but less often the strongest default for heavy public traffic.');
  }

  providers.sort((left, right) => right.score - left.score);

  const topProvider = providers[0].provider;
  const topService = servicePlan(topProvider, input);
  const topDatabase = mapDatabase(topProvider, input.tech_stack.database);
  const topStorage = mapStorage(topProvider, input.file_storage_needed);
  const topCdn = mapCdn(topProvider, input.monthly_data_transfer);
  const topCiCd = mapCiCd(topProvider, input.needs_devops);

  const alternatives = providers.slice(1).map((entry) => {
    const altService = servicePlan(entry.provider, input);
    const primaryGap = topProvider === 'GCP' && entry.provider === 'AWS'
      ? 'Broader service breadth, but typically more operational overhead than the recommended path.'
      : topProvider === 'AWS' && entry.provider === 'GCP'
        ? 'Lower ops footprint, but less flexible if the workload becomes multi-service and platform-heavy.'
        : topProvider === 'Azure' && entry.provider === 'AWS'
          ? 'Stronger breadth, but weaker if your team is already invested in Microsoft tooling.'
          : topProvider === 'Azure' && entry.provider === 'GCP'
            ? 'Lower ops footprint, but less aligned with Microsoft-first delivery and governance.'
            : topProvider === 'GCP' && entry.provider === 'Azure'
              ? 'Good managed services, but typically a weaker default unless the team is Microsoft-centric.'
              : 'A viable alternative, but it loses on either operational simplicity or workload fit for this input.';

    return {
      provider: entry.provider,
      service: altService.primary_service,
      trade_off: primaryGap,
    };
  });

  const costEstimate = estimateCost(input, topProvider, topService.primary_service);

  const assumptions = [
    'Assumes a single primary region and no mandatory multi-region active-active topology.',
    'Assumes managed services are preferred over self-hosted infrastructure wherever possible.',
    `Assumes the current stack remains centered on ${input.tech_stack.frontend}, ${input.tech_stack.backend}, and ${input.tech_stack.database}.`,
  ];

  if (input.project_stage !== 'production') {
    assumptions.push('Assumes fast delivery and low operational overhead matter more than deep platform customization.');
  }

  const risks = [
    topService.primary_service.includes('Lambda') || topService.primary_service.includes('Functions')
      ? 'Cold starts and request execution limits should be reviewed if the workload becomes latency sensitive or CPU intensive.'
      : 'Service sizing, concurrency limits, and autoscaling thresholds should be validated with production-like load tests.',
    input.real_time_features
      ? 'Real-time traffic patterns may require a dedicated websocket or eventing design beyond the default HTTP path.'
      : 'Traffic assumptions should be revisited if the workload introduces real-time collaboration or streaming later.',
  ];

  if (input.file_storage_needed) {
    risks.push('Storage lifecycle rules, upload validation, and CDN cache invalidation need explicit design before production rollout.');
  }

  const workloadProfile: WorkloadProfile = {
    hosting_preference: !input.needs_devops ? 'Managed and low-ops' : 'Managed with controlled deployment pipelines',
    scale_profile: `${input.project_stage} stage, ${input.monthly_active_users} MAU, ${input.traffic_pattern === 'unknown' ? 'predictable' : input.traffic_pattern} traffic`,
    operations_profile: input.needs_devops ? 'Team expects CI/CD and operational control' : 'Team prefers minimal infrastructure overhead',
    data_profile: `${input.tech_stack.database} with ${input.monthly_data_transfer} monthly transfer`,
    dominant_constraints: [
      input.monthly_budget === 'free_tier' ? 'Very low budget ceiling' : `Budget band: ${input.monthly_budget}`,
      input.real_time_features ? 'Real-time capability required' : 'Primarily request-response workload',
      input.file_storage_needed ? 'Object storage needed' : 'No large object storage dependency',
    ],
  };

  const scorecard: ProviderScorecardEntry[] = providers.map((entry, index) => ({
    provider: entry.provider,
    score: entry.score,
    verdict: index === 0 ? 'Recommended' : index === 1 ? 'Strong fit' : 'Conditional',
    strengths: entry.strengths.slice(0, 3),
    concerns: entry.concerns.slice(0, 2),
  }));

  return {
    workload_profile: workloadProfile,
    recommendation: {
      cloud_provider: topProvider,
      primary_service: topService.primary_service,
      architecture_pattern: topService.architecture_pattern,
      resource_type: topService.resource_type,
      database: topDatabase,
      storage: topStorage,
      cdn: topCdn,
      ci_cd: topCiCd,
    },
    cost_estimate: costEstimate,
    provider_scorecard: scorecard,
    alternatives,
    assumptions,
    risks,
  };
}