"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { THEME_KEY } from "@/lib/constants";
import { useClickOutside } from "@/lib/hooks";
import AwsLogo from "./AwsLogo";
import Icon from "./Icon";

export default function TopNav() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [visualMode, setVisualMode] = useState<"browser" | "light" | "dark">("dark");
  const [searchQuery, setSearchQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useClickOutside(menuRef, closeMenu);

  useEffect(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") {
      setVisualMode(saved);
    } else {
      setVisualMode(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const applyTheme = (next: "light" | "dark", mode: "browser" | "light" | "dark" = next) => {
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
    setVisualMode(mode);
  };

  const signOut = async () => {
    await logout();
    router.replace("/login");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/hosted-zones?search=${encodeURIComponent(q)}` : "/hosted-zones");
  };

  const accountName = user?.display_name || user?.username || "User";
  const accountId = user?.account_id || "";

  return (
    <header className="topnav">
      <Link href="/hosted-zones" className="logo" aria-label="AWS Home">
        <AwsLogo width={32} />
      </Link>
      <span className="tn-item tn-icon-item" aria-label="Amazon Q">
        <Icon name="sparkle" size={16} />
      </span>
      <span className="tn-sep" aria-hidden="true" />
      <span className="tn-item tn-icon-item" aria-label="Services">
        <Icon name="grid9" size={16} />
      </span>
      <form className="tn-search" onSubmit={handleSearch}>
        <Icon name="search" size={14} />
        <input
          ref={searchRef}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search"
          aria-label="Search AWS services and hosted zones"
        />
        <span className="tn-shortcut" aria-hidden="true">
          <span>[Option+S]</span>
          <Icon name="sparkle" size={13} />
        </span>
      </form>

      <div className="tn-spacer" />

      <span className="tn-item tn-icon-item" aria-label="CloudShell">
        <Icon name="terminal" size={15} />
      </span>
      <span className="tn-sep" aria-hidden="true" />
      <span className="tn-item tn-icon-item" aria-label="Notifications">
        <Icon name="bell" size={15} />
      </span>
      <span className="tn-sep" aria-hidden="true" />
      <span className="tn-item tn-icon-item" aria-label="Help">
        <Icon name="help" size={15} />
      </span>
      <span className="tn-sep" aria-hidden="true" />

      <div className="menu-wrap" ref={menuRef}>
        <button
          type="button"
          className={`tn-btn tn-icon-btn ${menuOpen ? "active" : ""}`}
          aria-label="Settings"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name="gear" size={15} />
        </button>
        {menuOpen && (
          <div className="menu user-settings-menu" role="dialog" aria-label="Current user settings">
            <h2>Current user settings</h2>
            <div className="settings-body">
              <label className="settings-label" htmlFor="console-language">
                Language
              </label>
              <select id="console-language" className="settings-select" defaultValue="Browser default">
                <option>Browser default</option>
                <option>English</option>
              </select>

              <fieldset className="visual-mode">
                <legend>
                  Visual mode <em>- beta</em>
                </legend>
                <label>
                  <input
                    type="radio"
                    name="visual-mode"
                    checked={visualMode === "browser"}
                    onChange={() =>
                      applyTheme(
                        window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
                        "browser"
                      )
                    }
                  />
                  Browser default
                </label>
                <label>
                  <input
                    type="radio"
                    name="visual-mode"
                    checked={visualMode === "light"}
                    onChange={() => applyTheme("light")}
                  />
                  Light
                </label>
                <label>
                  <input
                    type="radio"
                    name="visual-mode"
                    checked={visualMode === "dark"}
                    onChange={() => applyTheme("dark")}
                  />
                  Dark
                </label>
              </fieldset>

              <button type="button" className="settings-link" onClick={closeMenu}>
                See all user settings
              </button>
              <button type="button" className="settings-sign-out" onClick={signOut}>
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>

      <span className="tn-sep" aria-hidden="true" />
      <span className="tn-item tn-region-item">
        <span>Global</span>
        <Icon name="caret" size={11} />
      </span>

      <div className="tn-account-display">
        <span className="tn-account-pill">
          <span>
            {accountName} ({accountId})
          </span>
          <Icon name="caret" size={10} />
        </span>
        <span className="tn-account-sub">{accountName}</span>
      </div>
    </header>
  );
}
