"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { EXTERNAL_NAV, isSection, NAV, NavItem } from "@/lib/nav";
import Icon from "./Icon";

export default function SideNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const renderLink = (item: NavItem) => (
    <Link key={item.href} href={item.href} className={`item ${isActive(item.href) ? "active" : ""}`}>
      <span>{item.label}</span>
      {item.badge && <span className="nav-new">{item.badge}</span>}
      {item.external && (
        <span className="nav-ext">
          <Icon name="external" size={12} />
        </span>
      )}
    </Link>
  );

  const toggleSection = (name: string) => {
    setCollapsed({ ...collapsed, [name]: !collapsed[name] });
  };

  return (
    <nav className={`sidenav ${open ? "" : "closed"}`} aria-label="Route 53 navigation" aria-hidden={!open}>
      <div className="sidenav-inner">
        <div className="sidenav-head">
          <Link href="/dashboard" className="brand">
            Route 53
          </Link>
          <button type="button" className="sidenav-close" onClick={onClose} aria-label="Collapse navigation">
            <Icon name="chevLeft" size={14} />
          </button>
        </div>

        {NAV.map((entry) => {
          if (!isSection(entry)) return renderLink(entry);

          const isCollapsed = collapsed[entry.section];
          return (
            <div key={entry.section} className="sidenav-group">
              <button
                type="button"
                className="section"
                onClick={() => toggleSection(entry.section)}
                aria-expanded={!isCollapsed}
              >
                <Icon name={isCollapsed ? "chevRight" : "chevDown"} size={11} />
                <span>{entry.section}</span>
              </button>
              {!isCollapsed && <div className="sub">{entry.items.map(renderLink)}</div>}
            </div>
          );
        })}

        <hr />
        <div className="sidenav-external">{EXTERNAL_NAV.map(renderLink)}</div>
      </div>
    </nav>
  );
}
