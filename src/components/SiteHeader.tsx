import { Fragment, ReactNode, useState } from "react";
import {
  Building2,
  CalendarDays,
  ChevronDown,
  Download,
  LayoutDashboard,
  LogIn,
  Menu,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BRAND } from "@/constants/brand";
import SiteAnnouncementPopup from "@/components/SiteAnnouncementPopup";
import HomeJourneyBar from "@/components/HomeJourneyBar";
import { useAuth } from "@/contexts/AuthContext";
import { accountHome } from "@/lib/accountRouting";
import { toast } from "sonner";

export const PUBLIC_NAV = [
  {
    label: "Living",
    to: "/living",
    children: [
      { label: "Find My Res", to: "/find" },
      { label: "TUT campus residences (ARLC)", to: "/findmyres#tut-campus-residences" },
      { label: "2027 Reservations", to: "/find?reserve=2027" },
      { label: "Private Rentals", to: "/living/private-rentals" },
      { label: "Roommates", to: "/roommates" },
      { label: "Housing Intelligence", to: "/housing-intelligence" },
    ],
  },
  { label: "AI", to: "/ai" },
  {
    label: "Opportunity",
    to: "/opportunities",
    children: [
      { label: "Applications & Course Match", to: "/apply" },
      { label: "WIL & Opportunities", to: "/opportunities/wil" },
      { label: "Bursaries", to: "/bursaries" },
      { label: "Career & Education", to: "/career-education" },
    ],
  },
  {
    label: "Partners",
    to: "/partners",
    children: [
      { label: "Landlords & Property Owners", to: "/partners/landlords" },
      { label: "Accreditation Readiness", to: "/accreditation-readiness" },
      { label: "Institutions & Business", to: "/partners/institutions" },
      { label: "Creator Partner Programme", to: "/creator-partners" },
    ],
  },
  {
    label: "About",
    to: "/about",
    children: [
      { label: "About ResKonnect", to: "/about" },
      { label: "Strategy & Commitments", to: "/about/strategy-commitments" },
      { label: "Student Care", to: "/student-care" },
    ],
  },
] as const;

interface SiteHeaderProps {
  search?: ReactNode;
}

const SiteHeader = ({ search }: SiteHeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const access = useAuth();
  const { user, isLoading: authLoading } = access;
  const logout = () =>
    void access
      .signOut()
      .catch(() => toast.error("Could not sign out. Please retry."));
  const isActive = (to: string) => {
    const pathname = to.split(/[?#]/)[0];
    return (
      location.pathname === pathname ||
      location.pathname.startsWith(`${pathname}/`)
    );
  };

  return (
    <Fragment>
      <header className="sticky top-0 z-[1000] isolate max-w-full overflow-visible border-b border-border bg-background pt-[env(safe-area-inset-top)]">
        <div className="border-b border-primary/10 bg-primary/[0.035]">
          <div className="container mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-[11px] font-semibold sm:text-xs">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-primary" />
            <Link
              to="/find?reserve=2027"
              className="min-w-0 text-foreground hover:text-primary"
            >
              2027 accommodation reservations are open. Browse available
              residences
            </Link>
          </div>
        </div>
        <div className="container mx-auto flex min-w-0 max-w-7xl items-center gap-3 overflow-visible px-3 py-2.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="mr-auto flex min-w-0 shrink-0 items-center"
            aria-label={`${BRAND.name} home`}
          >
            <img
              src={BRAND.logos.full}
              alt={BRAND.name}
              className="hidden h-14 w-auto max-w-full object-contain sm:block lg:h-16"
            />
            <img
              src={BRAND.logos.icon}
              alt={BRAND.name}
              className="h-10 w-10 object-contain sm:hidden"
            />
          </Link>

          <nav className="relative z-[1010] hidden items-center gap-1 overflow-visible md:flex">
            {PUBLIC_NAV.map((item) => {
              const children = "children" in item ? item.children : undefined;
              if (!children)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${isActive(item.to) ? "bg-primary/8 text-primary" : "text-foreground/85 hover:bg-muted hover:text-primary"}`}
                  >
                    {item.label}
                  </Link>
                );
              return (
                <div
                  key={item.to}
                  className="rk-nav-hover group relative z-[1020] overflow-visible"
                >
                  <Link
                    to={item.to}
                    className={`flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive(item.to) ? "text-primary" : "text-foreground/80 hover:text-primary"}`}
                  >
                    {item.label} <ChevronDown className="h-3.5 w-3.5" />
                  </Link>
                  <div className="rk-nav-panel pointer-events-none invisible absolute left-0 top-[calc(100%-2px)] z-[1200] min-w-[285px] pt-2 opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:opacity-100">
                    <div className="rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-2xl ring-1 ring-black/5">
                      <Link
                        to={item.to}
                        className="block rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-muted"
                      >
                        Explore {item.label}
                        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                          Open the main {item.label.toLowerCase()} journey.
                        </span>
                      </Link>
                      <div className="my-1 border-t" />
                      {children.map((child) => (
                        <Link
                          key={child.to}
                          to={child.to}
                          className="block rounded-lg px-3 py-2.5 text-sm hover:bg-muted hover:text-primary"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {search ? (
            <div className="hidden min-w-0 flex-1 lg:block">{search}</div>
          ) : null}

          <div className="ml-auto hidden items-center gap-2 md:flex">
            <button type="button" aria-label="Open quick navigation (Ctrl or Command K)" onClick={()=>window.dispatchEvent(new Event("rk-open-command"))} className="hidden min-h-11 items-center gap-2 rounded-lg border px-3 text-xs font-semibold xl:flex">Quick navigation <kbd className="text-muted-foreground">⌘/Ctrl K</kbd></button>
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/install")}
              aria-label="Install ResKonnect"
            >
              <Download className="h-4 w-4" />
            </Button>
            {!search && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => navigate("/residence/login")}
              >
                <Building2 className="h-4 w-4" /> Landlord Portal
              </Button>
            )}
            {authLoading ? (
              <Button variant="ghost" size="sm" disabled className="min-w-28">
                Checking account…
              </Button>
            ) : user ? (
              <>
                <Button
                  size="sm"
                  onClick={() => navigate(accountHome(access))}
                  className="gap-1.5 font-semibold"
                >
                  <LayoutDashboard className="h-4 w-4" /> My ResKonnect
                </Button>
                <Button size="sm" variant="ghost" onClick={logout}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/auth")}
                >
                  <LogIn className="mr-1.5 h-4 w-4" /> Sign In
                </Button>
                <Button
                  size="sm"
                  onClick={() => navigate("/auth?mode=signup")}
                  className="bg-cta font-semibold text-cta-foreground hover:bg-cta/90"
                >
                  Create Account
                </Button>
              </>
            )}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1 md:hidden">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/install")}
              aria-label="Install ResKonnect"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={() => navigate("/find")}
              className="bg-cta px-2.5 font-semibold text-cta-foreground hover:bg-cta/90"
            >
              Find a Res
            </Button>
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="z-[1300] h-[100dvh] w-[min(92vw,22rem)] max-w-none overflow-hidden p-0"
              >
                <div className="flex h-[100dvh] min-h-0 flex-col overflow-hidden">
                  <div className="shrink-0 border-b px-5 py-5 pr-12">
                    <img
                      src={BRAND.logos.full}
                      alt={BRAND.name}
                      className="h-10 max-w-[180px] object-contain object-left"
                    />
                    <p className="mt-1 text-xs text-muted-foreground">
                      Living • AI • Opportunity
                    </p>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 [-webkit-overflow-scrolling:touch]">
                    <div className="flex flex-col gap-2">
                      <SheetClose asChild>
                        <Link
                          to="/find?reserve=2027"
                          className="mb-1 flex items-center gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3 py-3 font-bold text-primary"
                        >
                          <CalendarDays className="h-4 w-4 shrink-0" /> 2027
                          Accommodation Reservations
                        </Link>
                      </SheetClose>
                      <div className="grid grid-cols-3 gap-2 pb-3">
                        <SheetClose asChild>
                          <Button onClick={() => navigate("/living")}>
                            Living
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            onClick={() => navigate("/ai")}
                          >
                            AI
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            onClick={() => navigate("/opportunities")}
                          >
                            Opportunity
                          </Button>
                        </SheetClose>
                      </div>
                      {PUBLIC_NAV.filter(
                        (item) =>
                          !["/living", "/ai", "/opportunities"].includes(
                            item.to,
                          ),
                      ).map((item) => {
                        const children =
                          "children" in item ? item.children : undefined;
                        return (
                          <div
                            key={item.to}
                            className="rounded-xl border-b border-border/60 pb-1 last:border-0"
                          >
                            <SheetClose asChild>
                              <Link
                                to={item.to}
                                className="block rounded-lg px-3 py-3 text-base font-medium transition-colors hover:bg-muted"
                              >
                                {item.label}
                              </Link>
                            </SheetClose>
                            {children?.map((child) => (
                              <SheetClose key={child.to} asChild>
                                <Link
                                  to={child.to}
                                  className="ml-3 block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
                                >
                                  {child.label}
                                </Link>
                              </SheetClose>
                            ))}
                          </div>
                        );
                      })}
                      <div className="mt-3 space-y-2 border-t pt-3">
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            className="w-full gap-2"
                            onClick={() => navigate("/install")}
                          >
                            <Download className="h-4 w-4" />
                            Install ResKonnect
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            className="h-auto w-full whitespace-normal py-2.5"
                            onClick={() => navigate("/accommodation-request")}
                          >
                            Tell us what accommodation you need
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => navigate("/creator-partners")}
                          >
                            Creator Partner Programme
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button
                            variant="outline"
                            className="w-full gap-2"
                            onClick={() => navigate("/residence/login")}
                          >
                            <Building2 className="h-4 w-4" /> Landlord Portal
                          </Button>
                        </SheetClose>
                        {authLoading ? (
                          <Button variant="outline" className="w-full" disabled>
                            Checking account…
                          </Button>
                        ) : user ? (
                          <>
                            <SheetClose asChild>
                              <Button
                                className="w-full gap-2"
                                onClick={() => navigate(accountHome(access))}
                              >
                                <LayoutDashboard className="h-4 w-4" />
                                My ResKonnect
                              </Button>
                            </SheetClose>
                            <SheetClose asChild>
                              <Button
                                variant="outline"
                                className="w-full"
                                onClick={logout}
                              >
                                Sign out
                              </Button>
                            </SheetClose>
                          </>
                        ) : (
                          <>
                            <SheetClose asChild>
                              <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => navigate("/auth")}
                              >
                                Sign In
                              </Button>
                            </SheetClose>
                            <SheetClose asChild>
                              <Button
                                className="w-full bg-cta font-semibold text-cta-foreground hover:bg-cta/90"
                                onClick={() => navigate("/auth?mode=signup")}
                              >
                                Create Account
                              </Button>
                            </SheetClose>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        {search ? (
          <div className="min-w-0 overflow-x-hidden border-t border-border px-3 py-2 lg:hidden">
            {search}
          </div>
        ) : null}
      </header>
      {location.pathname === "/" && <HomeJourneyBar />}
      {location.pathname === "/" && <SiteAnnouncementPopup />}
    </Fragment>
  );
};

export default SiteHeader;
