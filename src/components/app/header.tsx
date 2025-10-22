import { Cpu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Header() {
  return (
    <header className="flex items-center justify-between p-4 border-b bg-card">
      <div className="flex items-center gap-3">
        <Cpu className="w-8 h-8 text-accent" />
        <h1 className="text-2xl font-bold tracking-tight text-primary-foreground font-headline">
          DockerEyes
        </h1>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" asChild>
            <Link href="/metrics" target="_blank">/metrics</Link>
        </Button>
      </div>
    </header>
  );
}
