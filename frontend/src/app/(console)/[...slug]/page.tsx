"use client";
import { notFound, useParams } from "next/navigation";
import ComingSoon from "@/components/ComingSoon";
import { PLACEHOLDER_TITLES } from "@/lib/nav";

// Catch-all for the nav entries that are only placeholders; unknown URLs get a real 404.
export default function PlaceholderPage() {
  const { slug } = useParams<{ slug: string[] }>();
  const title = PLACEHOLDER_TITLES["/" + slug.join("/")];
  if (!title) notFound();
  return <ComingSoon title={title} />;
}
