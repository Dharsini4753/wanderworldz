import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MORE_LINKS = [
  ["/help", "Help"],
  ["/contact", "Contact"],
  ["/credits", "Photo Credits"],
] as const;

export function MoreMenu({
  className = "",
  onNavigate,
}: {
  className?: string;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const isActive = MORE_LINKS.some(([to]) => pathname === to || pathname.endsWith(to));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button type="button" className={`${className} ${isActive ? "text-accent" : ""}`}>
          More
          <ChevronDown
            aria-hidden="true"
            className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-40">
        {MORE_LINKS.map(([to, label]) => (
          <DropdownMenuItem key={to} asChild>
            <Link
              to={to}
              onClick={onNavigate}
              className={`flex w-full items-center rounded-sm px-2 py-1.5 text-sm ${
                pathname === to || pathname.endsWith(to)
                  ? "font-semibold text-accent"
                  : "text-popover-foreground"
              }`}
            >
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
