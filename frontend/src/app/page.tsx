"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Spinner from "@/components/Spinner";

// The console has no real home page, so send people to the hosted zones list.
export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/hosted-zones");
  }, [router]);

  return (
    <div className="splash">
      <Spinner />
    </div>
  );
}
