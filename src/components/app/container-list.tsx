"use client";

import { useState, useEffect, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Search, Play, Square, AlertCircle, Trash2, RefreshCw } from 'lucide-react';
import { getInitialContainers, updateContainerMetrics } from '@/lib/mock-data';
import type { Container, ContainerStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import ContainerDetailPanel from './container-detail-panel';

const STATUS_MAP: Record<ContainerStatus, { color: string; icon: React.ReactNode; label: string }> = {
  running: { color: 'bg-green-500', icon: <Play className="w-3 h-3" />, label: 'Running' },
  stopped: { color: 'bg-gray-500', icon: <Square className="w-3 h-3" />, label: 'Stopped' },
  unhealthy: { color: 'bg-red-500', icon: <AlertCircle className="w-3 h-3" />, label: 'Unhealthy' },
};

const filterOptions: { label: string; value: ContainerStatus | 'all' }[] = [
    { label: 'All', value: 'all' },
    { label: 'Running', value: 'running' },
    { label: 'Stopped', value: 'stopped' },
    { label: 'Unhealthy', value: 'unhealthy' },
];

export default function ContainerList() {
  const [containers, setContainers] = useState<Container[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContainerStatus | 'all'>('all');
  const [selectedContainer, setSelectedContainer] = useState<Container | null>(null);
  const [containerToDelete, setContainerToDelete] = useState<Container | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Initial data load is now synchronous and static to prevent hydration mismatch.
    setContainers(getInitialContainers());

    // Dynamic updates start after the component has mounted.
    const interval = setInterval(() => {
      setContainers(prevContainers => updateContainerMetrics(prevContainers));
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleStopContainer = (containerId: string) => {
    setContainers(prev => prev.map(c => c.id === containerId ? { ...c, status: 'stopped', cpuUsage: 0, memoryUsage: 0, networkIO: { in: 0, out: 0 } } : c));
    toast({ title: "Container stopped", description: `Container ${containers.find(c => c.id === containerId)?.name} has been stopped.` });
  };

  const handleRestartContainer = (containerId: string) => {
     setContainers(prev => prev.map(c => {
        if (c.id === containerId) {
            return {...getInitialContainers().find(ic => ic.id === containerId)!, status: 'running'};
        }
        return c;
    }));
    toast({ title: "Container restarting", description: `Container ${containers.find(c => c.id === containerId)?.name} is restarting.` });
  };

  const handleDeleteContainer = (container: Container) => {
    setContainerToDelete(container);
  };
  
  const confirmDelete = () => {
    if (containerToDelete) {
      setContainers(prev => prev.filter(c => c.id !== containerToDelete.id));
      toast({ title: "Container deleted", description: `Container ${containerToDelete.name} has been deleted.` });
      setContainerToDelete(null);
    }
  };

  const filteredContainers = useMemo(() => {
    return containers
      .filter(container =>
        statusFilter === 'all' ? true : container.status === statusFilter
      )
      .filter(container =>
        container.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [containers, searchQuery, statusFilter]);
  
  const getResourceAlertClass = (usage: number, threshold: number = 80) => {
    if (usage > threshold + 10) return "text-red-500 font-bold";
    if (usage > threshold) return "text-yellow-500";
    return "text-foreground/80";
  };
  
  const handleRowClick = (container: Container) => {
    setSelectedContainer(container);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center">
              <CardTitle className="text-2xl">Containers</CardTitle>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search by name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 w-full sm:w-64"
                    />
                </div>
                <div className="flex items-center gap-2">
                  {filterOptions.map(option => (
                    <Button
                      key={option.value}
                      variant={statusFilter === option.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setStatusFilter(option.value)}
                      className="capitalize"
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Status</TableHead>
                  <TableHead>Container</TableHead>
                  <TableHead>Image</TableHead>
                  <TableHead>CPU Usage</TableHead>
                  <TableHead>Memory</TableHead>
                  <TableHead>Network IO</TableHead>
                  <TableHead className="text-right w-[50px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredContainers.map((container) => {
                  const memUsagePercent = container.memoryLimit > 0 ? (container.memoryUsage / container.memoryLimit) * 100 : 0;
                  return (
                    <TableRow 
                      key={container.id} 
                      className="transition-colors hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleRowClick(container)}
                    >
                      <TableCell>
                        <Badge variant="outline" className="flex items-center gap-2 w-full justify-start py-1 px-2">
                          <span className={cn("w-3 h-3 rounded-full", STATUS_MAP[container.status].color)}></span>
                          <span className="capitalize">{container.status}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{container.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{container.id}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{container.image}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={container.cpuUsage} className="w-24 h-2" />
                          <span className={cn("text-sm font-mono w-14 text-right", getResourceAlertClass(container.cpuUsage))}>
                            {container.cpuUsage.toFixed(1)}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                         <div className="flex items-center gap-2">
                          <Progress value={memUsagePercent} className="w-24 h-2" />
                          <span className={cn("text-sm font-mono w-36 text-right", getResourceAlertClass(memUsagePercent))}>
                            {container.memoryUsage.toFixed(0)} / {container.memoryLimit} MB
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        <div>{container.networkIO.in.toFixed(1)}KB / {container.networkIO.out.toFixed(1)}KB</div>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="w-8 h-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleRestartContainer(container.id)} disabled={container.status === 'running'}>
                              <RefreshCw className="mr-2 h-4 w-4" /> Restart
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStopContainer(container.id)} disabled={container.status === 'stopped'}>
                              <Square className="mr-2 h-4 w-4" /> Stop
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteContainer(container)}>
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filteredContainers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No containers found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <ContainerDetailPanel 
        container={selectedContainer} 
        onClose={() => setSelectedContainer(null)} 
      />

      <AlertDialog open={containerToDelete !== null} onOpenChange={(isOpen) => !isOpen && setContainerToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this container?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the container <span className="font-bold font-mono">{containerToDelete?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setContainerToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
