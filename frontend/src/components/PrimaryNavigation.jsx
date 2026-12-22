import React from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Compass, Plus, Swords, UserRound } from "lucide-react";

const destinations = [
  { path: "/collezione", label: "Collezione", icon: BookOpen },
  { path: "/personaggi", label: "Personaggi", icon: UserRound },
  { path: "/crea", label: "Forgia", icon: Plus, forge: true },
  { path: "/campagne", label: "Campagne", icon: Compass },
  { path: "/dungeon-master", label: "Master", icon: Swords },
];

// Keep fixed navigation out of editors, printable sheets and active card views.
const hubs = new Set(["/collezione", "/personaggi", "/campagne", "/dungeon-master", "/galleria"]);
export const isNavigationHub = pathname => hubs.has(pathname);

export default function PrimaryNavigation({ mobile = false }) {
  const { pathname } = useLocation();
  const links = mobile ? destinations : destinations.filter(item => !item.forge);
  return (
    <nav className={mobile ? "tf-mobile-nav no-print" : "tf-desktop-nav no-print"} aria-label={mobile ? "Navigazione principale mobile" : "Navigazione principale"} data-testid={mobile ? "mobile-navigation" : "desktop-navigation"}>
      {links.map(({ path, label, icon: Icon, forge }) => (
        <Link key={path} to={path} aria-current={pathname === path ? "page" : undefined}
          className={"tf-primary-link" + (forge ? " tf-primary-forge" : "")}
          data-testid={(mobile ? "mobile-nav-" : "desktop-nav-") + path.slice(1)}>
          <span className="tf-primary-icon"><Icon size={21} strokeWidth={1.7} aria-hidden="true" /></span>
          <span className="tf-primary-label">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
