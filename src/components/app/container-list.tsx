
"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, Search, Play, Square, AlertCircle, Trash2, RefreshCw, List, LayoutGrid, Cpu, MemoryStick, Network, PlusCircle, BrainCircuit, ShieldAlert } from 'lucide-react';
import { getInitialContainers, updateContainerMetrics } from '@/lib/mock-data';
import type { Container, ContainerStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import ContainerDetailPanel from './container-detail-panel';
import { getContainerSuggestion } from '@/ai/flows/container-suggestions';
import { Skeleton } from '../ui/skeleton';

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

const getResourceAlertClass = (usage: number, threshold: number = 80) => {
    if (usage > threshold + 10) return "text-red-500 font-bold";
    if (usage > threshold) return "text-yellow-500";
    return "text-foreground/80";
};

const SuggestionDialog = ({ container, onClose }: { container: Container | null, onClose: () => void }) => {
    const [suggestion, setSuggestion] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (container && !suggestion && !loading) {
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
        } else if (!container) {
            // Reset when dialog is closed
            setSuggestion(null);
            setLoading(false);
            setError(null);
        }
    }, [container, suggestion, loading]);

    return (
        <Dialog open={!!container} onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <BrainCircuit className="text-accent" />
                        AI Suggestion for {container?.name}
                    </DialogTitle>
                    <DialogDescription>
                        This container is unhealthy. Here is a suggestion to resolve the issue.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    {loading && (
                        <div className="space-y-2">
                           <Skeleton className="h-4 w-full" />
                           <Skeleton className="h-4 w-3/4" />
                        </div>
                    )}
                    {error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                    {suggestion && <p className="text-foreground/90">{suggestion}</p>}
                </div>
                 <DialogFooter>
                    <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};


const ContainerGridCard = ({ container, hasAlert, onStop, onRestart, onDelete, onRowClick, onShowSuggestion }: { container: Container, hasAlert: boolean, onStop: (id: string) => void, onRestart: (id: string) => void, onDelete: (container: Container) => void, onRowClick: (container: Container) => void, onShowSuggestion: (container: Container) => void }) => {
    const memUsagePercent = container.memoryLimit > 0 ? (container.memoryUsage / container.memoryLimit) * 100 : 0;
    const statusInfo = STATUS_MAP[container.status];

    return (
        <Card className="flex flex-col transition-colors hover:bg-muted/50">
            <CardHeader className="pb-4">
                 <div className="flex justify-between items-start">
                    <div onClick={() => onRowClick(container)} className="cursor-pointer">
                        <CardTitle className="text-lg">{container.name}</CardTitle>
                        <CardDescription className="font-mono text-xs pt-1">{container.id}</CardDescription>
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="w-8 h-8 -mt-2 -mr-2" onClick={(e) => e.stopPropagation()}>
                                <MoreVertical className="w-4 h-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                            <DropdownMenuItem onClick={() => onRestart(container.id)} disabled={container.status === 'running'}>
                                <RefreshCw className="mr-2 h-4 w-4" /> Restart
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onStop(container.id)} disabled={container.status === 'stopped'}>
                                <Square className="mr-2 h-4 w-4" /> Stop
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => onDelete(container)}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4" onClick={() => onRowClick(container)}>
                 <div className="flex items-center gap-2 text-sm">
                    <span className={cn("w-3 h-3 rounded-full", statusInfo.color)}></span>
                    <span className="capitalize">{statusInfo.label}</span>
                     {hasAlert && (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive animate-pulse hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); onShowSuggestion(container); }}>
                            <ShieldAlert className="h-5 w-5" />
                        </Button>
                    )}
                </div>
                 <p className="text-sm text-muted-foreground truncate">
                    {container.image}
                </p>
                <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-2 text-sm">
                        <Cpu className="w-4 h-4 text-muted-foreground" />
                        <Progress value={container.cpuUsage} className="w-full h-2" />
                        <span className={cn("font-mono w-14 text-right", getResourceAlertClass(container.cpuUsage))}>
                            {container.cpuUsage.toFixed(1)}%
                        </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <MemoryStick className="w-4 h-4 text-muted-foreground" />
                        <Progress value={memUsagePercent} className="w-full h-2" />
                        <span className={cn("font-mono w-32 text-right", getResourceAlertClass(memUsagePercent))}>
                            {container.memoryUsage.toFixed(0)}/{container.memoryLimit}MB
                        </span>
                    </div>
                     <div className="flex items-center gap-2 text-sm">
                        <Network className="w-4 h-4 text-muted-foreground" />
                        <div className="text-muted-foreground font-mono">
                           {container.networkIO.in.toFixed(1)}KB / {container.networkIO.out.toFixed(1)}KB
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

const AddContainerDialog = ({ onAddContainer }: { onAddContainer: (name: string, image: string) => void }) => {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState('');
    const [image, setImage] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && image) {
            onAddContainer(name, image);
            setName('');
            setImage('');
            setOpen(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2"/>
                    Add New Container
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Add New Container</DialogTitle>
                        <DialogDescription>
                            Enter the details for the new container. It will be created with mock data.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="col-span-3"
                                placeholder="e.g., my-awesome-app"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="image" className="text-right">
                                Image
                            </Label>
                            <Input
                                id="image"
                                value={image}
                                onChange={(e) => setImage(e.target.value)}
                                className="col-span-3"
                                placeholder="e.g., nginx:latest"
                                required
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit">Create Container</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default function ContainerList() {
  const [containers, setContainers] = useState<Container[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContainerStatus | 'all'>('all');
  const [selectedContainer, setSelectedContainer] = useState<Container | null>(null);
  const [containerToDelete, setContainerToDelete] = useState<Container | null>(null);
  const [suggestionContainer, setSuggestionContainer] = useState<Container | null>(null);
  const [unhealthyAlerts, setUnhealthyAlerts] = useState<string[]>([]);
  const [layout, setLayout] = useState<'list' | 'grid'>('list');
  const { toast } = useToast();
  const previousContainersRef = useRef<Container[]>([]);

  useEffect(() => {
    setContainers(getInitialContainers());
    const interval = setInterval(() => {
      setContainers(prevContainers => {
        previousContainersRef.current = prevContainers;
        return updateContainerMetrics(prevContainers);
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const previousContainers = previousContainersRef.current;
    if (previousContainers.length > 0) {
      containers.forEach(async (container) => {
        const prevContainer = previousContainers.find(p => p.id === container.id);
        if (prevContainer && prevContainer.status !== 'unhealthy' && container.status === 'unhealthy') {
            const suggestionResult = await getContainerSuggestion({
                name: container.name,
                image: container.image,
                cpuUsage: container.cpuUsage,
                memoryUsage: container.memoryUsage,
                memoryLimit: container.memoryLimit,
            });

            toast({
                variant: 'destructive',
                title: `Container Unhealthy: ${container.name}`,
                description: (
                    <div>
                        <p className="font-bold">AI Suggestion:</p>
                        <p>{suggestionResult.suggestion}</p>
                    </div>
                ),
                duration: 9000,
            });
        }
      });
    }
  }, [containers, toast]);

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

  const handleAddContainer = (name: string, image: string) => {
    const newContainer: Container = {
        id: `c${Math.random().toString(36).substring(2, 10)}`,
        name,
        image,
        status: 'running',
        cpuUsage: Math.random() * 20,
        memoryUsage: Math.random() * 512,
        memoryLimit: [512, 1024, 2048][Math.floor(Math.random()*3)],
        networkIO: { in: Math.random() * 100, out: Math.random() * 50 },
    };
    setContainers(prev => [...prev, newContainer]);
    toast({ title: "Container created", description: `New container ${name} has been created.` });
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
  
  const handleRowClick = (container: Container) => {
    setSelectedContainer(container);
  };

  const handleShowSuggestion = (container: Container) => {
    setSuggestionContainer(container);
    setUnhealthyAlerts(prev => prev.filter(id => id !== container.id));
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
                        className="pl-10 w-full sm:w-48"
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
                   <div className="flex items-center gap-1 ml-2 rounded-md bg-muted p-1">
                      <Button
                        variant={layout === 'list' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setLayout('list')}
                      >
                        <List className="w-4 h-4" />
                      </Button>
                      <Button
                        variant={layout === 'grid' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => setLayout('grid')}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </Button>
                    </div>
                </div>
                <AddContainerDialog onAddContainer={handleAddContainer} />
              </div>
          </div>
        </CardHeader>
        <CardContent>
          {layout === 'list' ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[150px]">Status</TableHead>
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
                    const hasAlert = unhealthyAlerts.includes(container.id);
                    return (
                      <TableRow 
                        key={container.id} 
                        className="transition-colors hover:bg-muted/50 cursor-pointer"
                        onClick={() => handleRowClick(container)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="flex items-center gap-2 w-full justify-start py-1 px-2">
                              <span className={cn("w-3 h-3 rounded-full", STATUS_MAP[container.status].color)}></span>
                              <span className="capitalize">{container.status}</span>
                            </Badge>
                             {hasAlert && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive animate-pulse hover:bg-destructive/10" onClick={(e) => { e.stopPropagation(); handleShowSuggestion(container); }}>
                                    <ShieldAlert className="h-5 w-5" />
                                </Button>
                            )}
                          </div>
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
          ) : (
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredContainers.map(container => (
                    <ContainerGridCard 
                        key={container.id} 
                        container={container} 
                        hasAlert={unhealthyAlerts.includes(container.id)}
                        onStop={handleStopContainer}
                        onRestart={handleRestartContainer}
                        onDelete={handleDeleteContainer}
                        onRowClick={handleRowClick}
                        onShowSuggestion={handleShowSuggestion}
                    />
                ))}
                {filteredContainers.length === 0 && (
                    <div className="col-span-full h-24 flex items-center justify-center text-center">
                      <p>No containers found.</p>
                    </div>
                )}
             </div>
          )}
        </CardContent>
      </Card>
      <ContainerDetailPanel 
        container={selectedContainer} 
        onClose={() => setSelectedContainer(null)} 
      />
      <SuggestionDialog
        container={suggestionContainer}
        onClose={() => setSuggestionContainer(null)}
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

    

    

    