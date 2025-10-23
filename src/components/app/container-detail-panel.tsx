
"use client"

import type { Container, ContainerStatus } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Play, Square, AlertCircle, Cpu, MemoryStick, Network, BrainCircuit, Terminal, LineChart as LineChartIcon, FileJson, Lightbulb, ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { useEffect, useState, useRef } from "react";
import { getContainerSuggestion } from "@/ai/flows/container-suggestions";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { Skeleton } from "../ui/skeleton";
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "../ui/chart";

type ContainerDetailPanelProps = {
  container: Container | null;
  onClose: () => void;
};

const STATUS_MAP: Record<ContainerStatus, { color: string; icon: React.ReactNode; label: string }> = {
  running: { color: 'bg-green-500', icon: <Play className="w-3 h-3" />, label: 'Running' },
  stopped: { color: 'bg-gray-500', icon: <Square className="w-3 h-3" />, label: 'Stopped' },
  unhealthy: { color: 'bg-red-500', icon: <AlertCircle className="w-3 h-3" />, label: 'Unhealthy' },
};

const DetailCard = ({ title, icon, value, unit }: { title: string, icon: React.ReactNode, value: string | number, unit?: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {icon}
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}<span className="text-xs text-muted-foreground ml-1">{unit}</span></div>
        </CardContent>
    </Card>
);

const AITipsTab = ({ container }: { container: Container }) => {
    const [suggestion, setSuggestion] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (container.status === 'unhealthy' && !suggestion && !loading) {
            const fetchSuggestion = async () => {
                setLoading(true);
                setError(null);
                try {
                    const result = await getContainerSuggestion({
                        name: container.name,
                        image: container.image,
                        cpuUsage: container.cpuUsage,
                        memoryUsage: container.memoryUsage,
                        memoryLimit: container.memoryLimit
                    });
                    setSuggestion(result.suggestion);
                } catch (e) {
                    setError("Failed to get AI suggestion. Please try again later.");
                    console.error(e);
                } finally {
                    setLoading(false);
                }
            };
            fetchSuggestion();
        }
    }, [container, suggestion, loading]);

    if (container.status !== 'unhealthy') {
        return (
             <Alert>
                <Lightbulb className="h-4 w-4" />
                <AlertTitle>Container is Healthy</AlertTitle>
                <AlertDescription>
                    No AI suggestions available. The container is running within normal parameters.
                </AlertDescription>
            </Alert>
        )
    }

    return (
        <div className="space-y-4">
             <Alert variant="destructive">
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>High Risk Detected</AlertTitle>
                <AlertDescription>
                    This container is marked as unhealthy due to high resource consumption. See AI-powered suggestions below.
                </AlertDescription>
            </Alert>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <BrainCircuit className="text-accent" />
                        AI-Generated Suggestion
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {loading && (
                        <div className="space-y-2">
                           <Skeleton className="h-4 w-full" />
                           <Skeleton className="h-4 w-3/4" />
                        </div>
                    )}
                    {error && <p className="text-destructive">{error}</p>}
                    {suggestion && <p className="text-foreground/90">{suggestion}</p>}
                </CardContent>
            </Card>
        </div>
    );
};

const PerformanceTab = ({ container }: { container: Container }) => {
    const [data, setData] = useState<{ time: string, cpu: number, memory: number }[]>([]);
    const lastCpu = useRef(container.cpuUsage);
    const lastMemory = useRef(container.memoryUsage);

     useEffect(() => {
        // Reset data when container changes
        lastCpu.current = container.cpuUsage;
        lastMemory.current = container.memoryUsage;
        setData([]);

        if (container.status === 'stopped') return;

        // Base update from the main 2-second interval
        const now = new Date();
        const time = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
        
        setData(prevData => {
            const newData = [...prevData, {
                time,
                cpu: container.cpuUsage,
                memory: container.memoryUsage
            }];
            if (newData.length > 30) {
                return newData.slice(newData.length - 30);
            }
            return newData;
        });

    }, [container.cpuUsage, container.memoryUsage, container.status, container.id]);

    useEffect(() => {
        // High-frequency updates for visual fluctuation
        if (container.status === 'stopped') return;

        const interval = setInterval(() => {
            const now = new Date();
            const time = `${now.getHours()}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

            // Simulate small, rapid fluctuations around the last known value
            const cpuFluctuation = lastCpu.current * 0.1 * (Math.random() - 0.5);
            let nextCpu = lastCpu.current + cpuFluctuation;
            nextCpu = Math.max(0, Math.min(100, nextCpu)); // Clamp between 0 and 100

            const memFluctuation = lastMemory.current * 0.1 * (Math.random() - 0.5);
            let nextMemory = lastMemory.current + memFluctuation;
            nextMemory = Math.max(0, Math.min(container.memoryLimit, nextMemory)); // Clamp

            setData(prevData => {
                const newData = [...prevData, {
                    time,
                    cpu: parseFloat(nextCpu.toFixed(1)),
                    memory: parseFloat(nextMemory.toFixed(1))
                }];
                if (newData.length > 50) { // Keep a larger buffer for smooth animation
                    return newData.slice(newData.length - 50);
                }
                return newData;
            });

        }, 200); // Update every 200ms for a smooth, real-time feel

        return () => clearInterval(interval);
    }, [container.status, container.memoryLimit, container.id]);


    const cpuChartConfig = {
        cpu: {
          label: "CPU",
          color: "hsl(var(--chart-1))",
        },
    } satisfies ChartConfig

    const memoryChartConfig = {
        memory: {
          label: "Memory",
          color: "hsl(var(--chart-2))",
        },
    } satisfies ChartConfig

    if (container.status === 'stopped') {
        return <p className="text-muted-foreground">Performance graphs are not available for stopped containers.</p>
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>CPU Usage Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={cpuChartConfig} className="h-[200px] w-full">
                        <LineChart accessibilityLayer data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="time"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => value.slice(-5)}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                unit="%"
                                domain={[0, 100]}
                            />
                             <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="line" />}
                                />
                            <Line
                                dataKey="cpu"
                                type="monotone"
                                stroke="var(--color-cpu)"
                                strokeWidth={2}
                                dot={false}
                            />
                        </LineChart>
                    </ChartContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Memory Usage Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={memoryChartConfig} className="h-[200px] w-full">
                        <LineChart accessibilityLayer data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="time"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tickFormatter={(value) => value.slice(-5)}
                            />
                             <YAxis
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                unit=" MB"
                                domain={[0, container.memoryLimit]}
                            />
                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="line" />}
                                />
                            <Line
                                dataKey="memory"
                                type="monotone"
                                stroke="var(--color-memory)"
                                strokeWidth={2}
                                dot={false}
                            />
                        </LineChart>
                    </ChartContainer>
                </CardContent>
            </Card>
        </div>
    )
}

export default function ContainerDetailPanel({ container, onClose }: ContainerDetailPanelProps) {
  const isOpen = container !== null;
  const statusInfo = container ? STATUS_MAP[container.status] : null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[80vw] max-w-[80vw] h-[85vh] flex flex-col p-0">
        {container && (
          <div className="flex flex-col h-full">
            <DialogHeader className="p-6 pb-2 border-b">
              <DialogTitle className="text-2xl flex items-center gap-4">
                {container.name}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="flex items-center gap-4 pt-1">
                  <Badge variant="outline" className="flex items-center gap-2 py-1 px-2">
                      <span className={cn("w-3 h-3 rounded-full", statusInfo?.color)}></span>
                      <span className="capitalize">{container.status}</span>
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">{container.id}</span>
                </div>
              </DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="overview" className="flex-1 flex flex-col">
              <TabsList className="mx-6 mt-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="performance"><LineChartIcon className="mr-2"/>Performance</TabsTrigger>
                <TabsTrigger value="logs"><Terminal className="mr-2"/>Logs</TabsTrigger>
                <TabsTrigger value="inspect"><FileJson className="mr-2"/>Inspect</TabsTrigger>
                <TabsTrigger value="environment">Environment</TabsTrigger>
                <TabsTrigger value="ai-tips" disabled={container.status !== 'unhealthy'}><BrainCircuit className="mr-2"/>AI Tips</TabsTrigger>
              </TabsList>
              <div className="overflow-y-auto flex-1">
                <TabsContent value="overview" className="m-0 p-6">
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <DetailCard title="CPU Usage" icon={<Cpu className="h-4 w-4 text-muted-foreground" />} value={container.cpuUsage.toFixed(1)} unit="%" />
                        <DetailCard title="Memory Usage" icon={<MemoryStick className="h-4 w-4 text-muted-foreground" />} value={`${container.memoryUsage.toFixed(0)} / ${container.memoryLimit}`} unit="MB" />
                        <DetailCard title="Network I/O" icon={<Network className="h-4 w-4 text-muted-foreground" />} value={`${container.networkIO.in.toFixed(1)} / ${container.networkIO.out.toFixed(1)}`} unit="KB/s" />
                    </div>
                    <div className="mt-6">
                        <h3 className="text-lg font-semibold mb-2">Container Info</h3>
                        <div className="text-sm space-y-2">
                            <p><strong>Image:</strong> <span className="font-mono">{container.image}</span></p>
                        </div>
                    </div>
                </TabsContent>
                <TabsContent value="logs" className="m-0 p-6">
                  <p className="text-muted-foreground">Log streaming will be implemented here.</p>
                </TabsContent>
                 <TabsContent value="performance" className="m-0 p-6">
                    <PerformanceTab container={container}/>
                </TabsContent>
                <TabsContent value="inspect" className="m-0 p-6">
                  <p className="text-muted-foreground">A collapsible JSON tree view of the container inspect output will be shown here.</p>
                </TabsContent>
                <TabsContent value="environment" className="m-0 p-6">
                    <p className="text-muted-foreground">A searchable table of environment variables will be available here.</p>
                </TabsContent>
                <TabsContent value="ai-tips" className="m-0 p-6">
                  <AITipsTab container={container} />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
