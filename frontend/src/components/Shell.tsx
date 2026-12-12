"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useZoneBreadcrumb } from "@/lib/breadcrumbs";
import { PLACEHOLDER_TITLES } from "@/lib/nav";
import Flashbar from "./Flashbar";
import Icon from "./Icon";
import SideNav from "./SideNav";
import TopNav from "./TopNav";

// Below this width the side nav starts closed so it doesn't cover the page.
const NARROW_SCREEN_PX = 900;

interface Crumb {
  label: string;
  href?: string;
}

function buildBreadcrumbs(pathname: string, zoneCrumb: { zoneId: string; zoneName: string } | null): Crumb[] {
  if (pathname === "/hosted-zones") {
    return [{ label: "Route 53", href: "/dashboard" }, { label: "Hosted zones" }];
  }
  if (pathname === "/hosted-zones/create") {
    return [
      { label: "Route 53", href: "/dashboard" },
      { label: "Hosted zones", href: "/hosted-zones" },
      { label: "Create hosted zone" },
    ];
  }
  const zoneMatch = pathname.match(/^\/hosted-zones\/([^/]+)(\/.*)?$/);
  if (zoneMatch) {
    const zoneId = zoneMatch[1];
    const rest = zoneMatch[2] || "";
    const zoneLabel = zoneCrumb?.zoneId === zoneId ? zoneCrumb.zoneName : zoneId;
    const base: Crumb[] = [
      { label: "Route 53", href: "/dashboard" },
      { label: "Hosted zones", href: "/hosted-zones" },
    ];
    if (!rest) {
      return [...base, { label: zoneLabel }];
    }
    if (rest === "/edit") {
      return [...base, { label: zoneLabel, href: `/hosted-zones/${zoneId}` }, { label: "Edit" }];
    }
    if (rest === "/records/new") {
      return [...base, { label: zoneLabel, href: `/hosted-zones/${zoneId}` }, { label: "Create record" }];
    }
    if (rest.endsWith("/edit")) {
      return [...base, { label: zoneLabel, href: `/hosted-zones/${zoneId}` }, { label: "Edit record" }];
    }
    return [...base, { label: zoneLabel }];
  }

  const placeholder = PLACEHOLDER_TITLES[pathname];
  if (placeholder) {
    return [{ label: "Route 53", href: "/dashboard" }, { label: placeholder }];
  }
  return [{ label: "Route 53" }];
}

/** The console chrome: top bar, context breadcrumb bar, side navigation, footer, and flashbar. */
export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { zoneCrumb } = useZoneBreadcrumb();
  const isWorkflowPage =
    pathname === "/hosted-zones/create" ||
    /^\/hosted-zones\/[^/]+\/edit$/.test(pathname) ||
    pathname.includes("/records/");

  const [sideNavOpen, setSideNavOpen] = useState(!isWorkflowPage);

  useEffect(() => {
    setSideNavOpen(window.innerWidth >= NARROW_SCREEN_PX && !isWorkflowPage);
  }, [isWorkflowPage]);

  const crumbs = useMemo(() => buildBreadcrumbs(pathname, zoneCrumb), [pathname, zoneCrumb]);

  return (
    <div className={`app ${isWorkflowPage ? "console-workflow" : ""}`}>
      <TopNav />
      <div className="console-context">
        <button
          type="button"
          className={`context-toggle ${sideNavOpen ? "active" : ""}`}
          onClick={() => setSideNavOpen((open) => !open)}
          aria-label="Toggle navigation drawer"
          aria-expanded={sideNavOpen}
        >
          <Icon name="sidebar" size={16} />
        </button>

        <nav className="context-crumbs" aria-label="Breadcrumbs">
          {crumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} className="context-crumb">
              {idx > 0 && <span className="context-separator">/</span>}
              {crumb.href ? (
                <Link href={crumb.href} className="context-link">
                  {crumb.label}
                </Link>
              ) : (
                <span className="context-cur">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        <div className="context-spacer" />

        <div className="context-tools" aria-hidden="true">
          {!isWorkflowPage && (
            <span className="context-tool-icon">
              <Icon name="panelRight" size={15} />
            </span>
          )}
          <span className="context-tool-icon">
            <Icon name="info" size={15} />
          </span>
          <span className="context-tool-sep" />
          <span className="context-tool-icon">
            <Icon name="feedbackPanel" size={15} />
          </span>
        </div>
      </div>

      <div className="body-row">
        <SideNav open={sideNavOpen} onClose={() => setSideNavOpen(false)} />
        <main className="main">
          <div className="content">
            <Flashbar />
            {children}
          </div>
        </main>
      </div>

      <footer className="footer">
        <span className="footer-item">
          <Icon name="terminal" size={13} /> CloudShell
        </span>
        <span className="footer-item">
          <Icon name="toolkit" size={13} /> Agent Toolkit for AWS
        </span>
        <span className="footer-item">Feedback</span>
        <span className="footer-item">
          <Icon name="mobile" size={13} /> Console Mobile App
        </span>
        <span className="sp" />
        <span className="footer-copy">© 2026, Amazon Web Services, Inc. or its affiliates.</span>
        <a href="#privacy">Privacy</a>
        <a href="#terms">Terms</a>
        <a href="#cookies">Cookie preferences</a>
      </footer>
    </div>
  );
}
