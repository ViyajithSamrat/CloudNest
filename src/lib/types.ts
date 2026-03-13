export type ContainerStatus = "running" | "stopped" | "unhealthy";

export type Container = {
  id: string;
  name: string;
  image: string;
  status: ContainerStatus;
  cpuUsage: number;
  memoryUsage: number; // in MB
  memoryLimit: number; // in MB
  networkIO: {
    in: number; // in KB/s
    out: number; // in KB/s
  };
};
