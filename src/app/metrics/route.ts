import { NextResponse } from 'next/server';
import { getInitialContainers } from '@/lib/mock-data';

export async function GET() {
  const initialContainers = getInitialContainers();
  const metrics = initialContainers.map(c => `
# HELP docker_cpu_usage CPU usage percentage for a container
# TYPE docker_cpu_usage gauge
docker_cpu_usage{container_name="${c.name}",container_id="${c.id}"} ${c.cpuUsage}

# HELP docker_memory_usage_bytes Memory usage in bytes for a container
# TYPE docker_memory_usage_bytes gauge
docker_memory_usage_bytes{container_name="${c.name}",container_id="${c.id}"} ${c.memoryUsage * 1024 * 1024}

# HELP docker_memory_limit_bytes Memory limit in bytes for a container
# TYPE docker_memory_limit_bytes gauge
docker_memory_limit_bytes{container_name="${c.name}",container_id="${c.id}"} ${c.memoryLimit * 1024 * 1024}

# HELP docker_network_io_in_bytes Network input in bytes for a container
# TYPE docker_network_io_in_bytes gauge
docker_network_io_in_bytes{container_name="${c.name}",container_id="${c.id}"} ${c.networkIO.in * 1024}

# HELP docker_network_io_out_bytes Network output in bytes for a container
# TYPE docker_network_io_out_bytes gauge
docker_network_io_out_bytes{container_name="${c.name}",container_id="${c.id}"} ${c.networkIO.out * 1024}

# HELP docker_container_status Status of the container (1=running, 2=stopped, 3=unhealthy)
# TYPE docker_container_status gauge
docker_container_status{container_name="${c.name}",container_id="${c.id}"} ${c.status === 'running' ? 1 : c.status === 'stopped' ? 2 : 3}
`).join('');

  return new NextResponse(metrics, {
    headers: {
      'Content-Type': 'text/plain; version=0.0.4',
    },
  });
}

// Force dynamic rendering to prevent caching of metrics
export const dynamic = 'force-dynamic';
