"use client"

import type { Container, ContainerStatus } from "@/lib/types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Play, Square, AlertCircle, Cpu, MemoryStick, Network, KeyRound, TreeDeciduous } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";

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

export default function ContainerDetailPanel({ container, onClose }: ContainerDetailPanelProps) {
  const isOpen = container !== null;
  const statusInfo = container ? STATUS_MAP[container.status] : null;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl p-0">
        {container && (
          <div className="flex flex-col h-full">
            <SheetHeader className="p-6 pb-2">
              <SheetTitle className="text-2xl flex items-center gap-4">
                {container.name}
              </SheetTitle>
              <SheetDescription>
                <div className="flex items-center gap-4 pt-1">
                  <Badge variant="outline" className="flex items-center gap-2 py-1 px-2">
                      <span className={cn("w-3 h-3 rounded-full", statusInfo?.color)}></span>
                      <span className="capitalize">{container.status}</span>
                  </Badge>
                  <span className="text-xs text-muted-foreground font-mono">{container.id}</span>
                </div>
              </SheetDescription>
            </SheetHeader>
            <Tabs defaultValue="overview" className="flex-1 flex flex-col">
              <TabsList className="mx-6">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="logs">Logs</TabsTrigger>
                <TabsTrigger value="inspect">Inspect</TabsTrigger>
                <TabsTrigger value="performance">Performance</TabsTrigger>
                <TabsTrigger value="environment">Environment</TabsTrigger>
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
                <TabsContent value="inspect" className="m-0 p-6">
                  <p className="text-muted-foreground">A collapsible JSON tree view of the container inspect output will be shown here.</p>
                </TabsContent>
                <TabsContent value="performance" className="m-0 p-6">
                  <p className="text-muted-foreground">Historical performance graphs will be available here.</p>
                </TabsContent>
                <TabsContent value="environment" className="m-0 p-6">
                    <p className="text-muted-foreground">A searchable table of environment variables will be available here.</p>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
