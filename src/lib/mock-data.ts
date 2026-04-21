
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
let demoUnhealthyId: string | null = null;

export const updateContainerMetrics = (containers: Container[]): Container[] => {
  updateCount++;

  // Every 30 seconds (15 updates * 2s interval)
  if (updateCount % 15 === 0) {
    const runningContainers = containers.filter(c => c.status === 'running' && c.id !== demoUnhealthyId);
    if (runningContainers.length > 0) {
      // Pick a new random container to make unhealthy
      const newTarget = runningContainers[Math.floor(Math.random() * runningContainers.length)];
      demoUnhealthyId = newTarget.id;
    }
  }

  // Restore previously unhealthy container to running, if it's not the current target
  const updatedContainers: Container[] = containers.map((c): Container => {
    if (c.status === 'unhealthy' && c.id !== demoUnhealthyId) {
      return {
        ...c,
        status: 'running' as ContainerStatus,
        cpuUsage: 10 + Math.random() * 40,
        memoryUsage: c.memoryLimit * (0.2 + Math.random() * 0.3)
      };
    }
    return c;
  });


  return updatedContainers.map((container): Container => {
    if (container.status === 'stopped') {
      return {...container, cpuUsage: 0, memoryUsage: 0, networkIO: { in: 0, out: 0 }};
    }

    // Is this container the chosen one for the demo?
    if (container.id === demoUnhealthyId) {
       return {
        ...container,
        status: 'unhealthy' as ContainerStatus,
        cpuUsage: 92 + Math.random() * 8, // Keep it high and volatile
        memoryUsage: container.memoryLimit * (0.9 + Math.random() * 0.09), // Keep it high and volatile
        networkIO: {
          in: Math.max(0, container.networkIO.in + (Math.random() - 0.4) * 50),
          out: Math.max(0, container.networkIO.out + (Math.random() - 0.4) * 25),
        }
      }
    }
    
    // Regular metric fluctuations for all other containers
    // Introduce larger, more dramatic swings for visual effect
    const cpuSwing = 50;
    let newCpuUsage = container.cpuUsage + (Math.random() - 0.5) * cpuSwing;
    // Clamp values to prevent them from going out of bounds
    if (newCpuUsage < 10) newCpuUsage = 10 + Math.random() * 20;
    if (newCpuUsage > 90) newCpuUsage = 80 - Math.random() * 20;
    
    const memSwing = container.memoryLimit * 0.4; // 40% swing
    let newMemoryUsage = container.memoryUsage + (Math.random() - 0.5) * memSwing;
    // Clamp values
    if (newMemoryUsage < container.memoryLimit * 0.1) newMemoryUsage = container.memoryLimit * (0.1 + Math.random() * 0.2);
    if (newMemoryUsage > container.memoryLimit * 0.9) newMemoryUsage = container.memoryLimit * (0.8 - Math.random() * 0.2);

    const newNetworkIn = container.networkIO.in + (Math.random() - 0.48) * 50;
    const newNetworkOut = container.networkIO.out + (Math.random() - 0.48) * 30;

    // A container that is not part of the demo-forced unhealthy cycle should be 'running'
    // unless its own metrics push it into unhealthy territory
    const cpuPercent = container.cpuUsage;
    const memPercent = (container.memoryUsage / container.memoryLimit) * 100;
    
    let newStatus: ContainerStatus = 'running';
    // This logic is now mostly handled by the demoUnhealthyId cycle, but we keep a check
    if (cpuPercent > 95 || memPercent > 95) {
      newStatus = 'unhealthy';
    } else if (container.status === 'unhealthy' && cpuPercent < 85 && memPercent < 85) {
      // Allow self-recovery if not the target
      newStatus = 'running';
    } else {
      newStatus = container.status as ContainerStatus;
    }


    return {
      ...container,
      cpuUsage: parseFloat(Math.max(0, Math.min(100, newCpuUsage)).toFixed(2)),
      memoryUsage: parseFloat(Math.max(0, Math.min(container.memoryLimit, newMemoryUsage)).toFixed(2)),
      status: newStatus,
      networkIO: {
        in: Math.max(0, parseFloat(newNetworkIn.toFixed(2))),
        out: Math.max(0, parseFloat(newNetworkOut.toFixed(2))),
      },
    };
  });
};
