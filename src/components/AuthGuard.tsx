"use client";

import { useAuth } from "../contexts/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { SkeletonList } from "./feedback/Skeleton";

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user && pathname !== "/login") {
      router.push("/login");
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div className="h-8 w-32 relative overflow-hidden bg-bg-tertiary rounded-md">
            <div className="absolute inset-0 skeleton opacity-10" />
          </div>
          <div className="h-8 w-8 relative overflow-hidden bg-bg-tertiary rounded-full">
            <div className="absolute inset-0 skeleton opacity-10" />
          </div>
        </div>
        <div className="h-40 relative overflow-hidden bg-bg-tertiary rounded-2xl">
          <div className="absolute inset-0 skeleton opacity-10" />
        </div>
        <SkeletonList count={3} />
      </div>
    );
  }

  // If there's no user and we're not on the login page, hide contents while redirecting
  if (!user && pathname !== "/login") {
    return null;
  }

  return <>{children}</>;
}
