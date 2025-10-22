# **App Name**: DockerEyes

## Core Features:

- Container List with Status: Display a list of Docker containers with status indicators (running, stopped, healthy).
- Real-Time Metrics: Collect and display real-time CPU, memory, and network usage for each container.
- Prometheus Metrics Endpoint: Provide a /metrics endpoint that exports Docker metrics in Prometheus format, including CPU usage, memory usage, network I/O.
- Grafana Dashboard Integration: Provide a pre-configured Grafana dashboard JSON file with panels for CPU usage, memory consumption, network throughput, and container status overview.
- Alerting: Implement alert notifications for resource threshold breaches (high CPU, memory usage).
- Filter and Search: Allow filtering and searching of containers by name or status.
- Docker Compose Deployment: Multi-container setup using Docker Compose including frontend, backend, Prometheus, and Grafana containers.

## Style Guidelines:

- Primary color: Dark slate blue (#483D8B) for a professional, serious feel.
- Background color: Dark gray (#333333) for a dark mode UI.
- Accent color: Electric blue (#7DF9FF) for highlighting metrics and interactive elements.
- Body and headline font: 'Inter' sans-serif for a modern, objective, and neutral look.
- Use clear, scalable vector icons for container status and navigation.
- Dashboard layout with cards/widgets for each key metric, responsive design.
- Subtle transitions for loading data and updating metrics.