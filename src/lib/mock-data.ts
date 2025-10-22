import type { Container, ContainerStatus } from '@/lib/types';

const containerNames = [
  'web-server-prod', 'db-main', 'cache-redis', 'worker-1', 'api-gateway',
  'auth-service', 'monitoring-agent', 'logging-stack', 'frontend-app-dev', 'data-pipeline'
];

const imageNames = [
  'nginx:latest', 'postgres:15', 'redis:7', 'python:3.10-slim', 'envoy:v1.22.2',
  'node:18-alpine', 'prom/node-exporter', 'fluent/fluentd', 'node:18', 'apache/spark'
];

export const getInitialContainers = (): Container[] => containerNames.map((name, index) => {
  const statusOptions: ContainerStatus[] = ['running', 'running', 'running', 'unhealthy', 'stopped'];
  // Make initial status deterministic to avoid hydration issues.
  const status = statusOptions[index % statusOptions.length];
  const memoryLimit = [512, 1024, 2048, 4096][index % 4];
  const memoryUsage = status !== 'stopped' ? (memoryLimit * (0.1 + (index * 5 % 7)/10) ) : 0;
  const now = 1722379361835; // Using a fixed timestamp
  
  return {
    id: `c${index}${now}`.slice(0, 12),
    name,
    image: imageNames[index % imageNames.length],
    status,
    cpuUsage: status !== 'stopped' ? parseFloat(((index * 13) % 80).toFixed(2)) : 0,
    memoryUsage: status !== 'stopped' ? parseFloat(memoryUsage.toFixed(2)) : 0,
    memoryLimit,
    networkIO: {
      in: status !== 'stopped' ? parseFloat(((index * 17) % 1000).toFixed(2)) : 0,
      out: status !== 'stopped' ? parseFloat(((index * 23) % 500).toFixed(2)) : 0,
    },
  };
});

let updateCount = 0;

export const updateContainerMetrics = (containers: Container[]): Container[] => {
  updateCount++;
  let hasForcedUnhealthy = false;

  const runningContainers = containers.filter(c => c.status === 'running');
  
  return containers.map(container => {
    if (container.status === 'stopped') {
      return {...container, cpuUsage: 0, memoryUsage: 0, networkIO: { in: 0, out: 0 }};
    }

    // Force a container to become unhealthy every 8 seconds (4 updates * 2s interval)
    if (!hasForcedUnhealthy && updateCount % 4 === 0 && runningContainers.length > 0 && container.id === runningContainers[0].id) {
      hasForcedUnhealthy = true;
      return {
        ...container,
        status: 'unhealthy',
        cpuUsage: 95.5,
        memoryUsage: container.memoryLimit * 0.95,
        networkIO: {
          in: Math.max(0, container.networkIO.in + (Math.random() - 0.4) * 10),
          out: Math.max(0, container.networkIO.out + (Math.random() - 0.4) * 5),
        }
      }
    }
    
    // Simulate metric fluctuations
    let newCpuUsage = container.cpuUsage + (Math.random() - 0.5) * 5;
    if (newCpuUsage < 0) newCpuUsage = 0;
    if (newCpuUsage > 100) newCpuUsage = 100;
    
    let newMemoryUsage = container.memoryUsage + (Math.random() - 0.5) * (container.memoryLimit * 0.05);
    if (newMemoryUsage < 0) newMemoryUsage = 0;
    if (newMemoryUsage > container.memoryLimit) newMemoryUsage = container.memoryLimit;

    const newNetworkIn = container.networkIO.in + (Math.random() - 0.4) * 10;
    const newNetworkOut = container.networkIO.out + (Math.random() - 0.4) * 5;

    // Determine status based on usage
    const memUsagePercent = (newMemoryUsage / container.memoryLimit) * 100;
    let newStatus = container.status;

    if (newCpuUsage > 90 || memUsagePercent > 90) {
      newStatus = 'unhealthy';
    } else if (newCpuUsage < 80 && memUsagePercent < 80) {
      if (newStatus === 'unhealthy') {
        newStatus = 'running';
      }
    }

    // Keep unhealthy metrics high
    if (newStatus === 'unhealthy' && !hasForcedUnhealthy) {
        if (newCpuUsage < 85) newCpuUsage += 10;
        if (memUsagePercent < 85) newMemoryUsage += container.memoryLimit * 0.1;
    }


    return {
      ...container,
      cpuUsage: parseFloat(Math.min(100, newCpuUsage).toFixed(2)),
      memoryUsage: parseFloat(Math.min(container.memoryLimit, newMemoryUsage).toFixed(2)),
      status: newStatus,
      networkIO: {
        in: Math.max(0, parseFloat(newNetworkIn.toFixed(2))),
        out: Math.max(0, parseFloat(newNetworkOut.toFixed(2))),
      },
    };
  });
};
