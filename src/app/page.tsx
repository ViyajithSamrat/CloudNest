"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from '@/components/app/header';
import ContainerList from '@/components/app/container-list';
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const authStatus = localStorage.getItem("isAuthenticated");
    if (authStatus !== "true") {
      router.push("/login");
    } else {
        setIsAuthenticated(true);
    }
  }, [router]);

  if (!isAuthenticated) {
    return (
        <div className="flex flex-col min-h-screen">
             <Header />
             <main className="flex-1 p-4 sm:p-6 md:p-8">
                <div className="space-y-4">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-64 w-full" />
                </div>
            </main>
        </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 p-4 sm:p-6 md:p-8">
        <ContainerList />
      </main>
    </div>
  );
}
