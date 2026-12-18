import { forwardRef, RefObject } from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Timer, Users, Package, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

// Navegación inferior en celular: lo que se usa a diario en el estudio.
// Las demás secciones siguen en el menú completo ("Más").
const items = [
  { title: "Inicio", url: "/", icon: LayoutDashboard },
  { title: "Servicio", url: "/servicio", icon: Timer },
  { title: "Clientes", url: "/clientes", icon: Users },
  { title: "Inventario", url: "/inventario", icon: Package },
];

interface Props {
  onMore: () => void;
  moreOpen: boolean;
  moreRef?: RefObject<HTMLButtonElement>;
}

export const BottomNav = forwardRef<HTMLElement, Props>(function BottomNav({ onMore, moreOpen, moreRef }, ref) {
  const { pathname } = useLocation();
  const inMain = items.some((i) => i.url === pathname);
  const cls = (active: boolean) =>
    cn(
      "flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[56px] text-[11px] font-medium",
      active ? "text-primary" : "text-muted-foreground"
    );
  return (
    <nav
      ref={ref}
      aria-label="Secciones principales"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 flex bg-card border-t border-border pb-[env(safe-area-inset-bottom)]"
    >
      {items.map((item) => {
        const active = pathname === item.url;
        return (
          <Link key={item.url} to={item.url} className={cls(active)} aria-current={active ? "page" : undefined}>
            <span className={cn("px-4 py-1 rounded-full", active && "bg-primary/15")}>
              <item.icon className="h-5 w-5" />
            </span>
            <span className={active ? "font-semibold" : undefined}>{item.title}</span>
          </Link>
        );
      })}
      <button
        ref={moreRef}
        type="button"
        onClick={onMore}
        aria-expanded={moreOpen}
        aria-haspopup="dialog"
        aria-label={inMain ? "Más secciones" : "Más secciones (estás en una de ellas)"}
        className={cls(!inMain)}
      >
        <span className={cn("px-4 py-1 rounded-full", !inMain && "bg-primary/15")}>
          <Menu className="h-5 w-5" />
        </span>
        <span className={!inMain ? "font-semibold" : undefined}>Más</span>
      </button>
    </nav>
  );
});
