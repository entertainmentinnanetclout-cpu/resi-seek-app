import { SlidersHorizontal } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { FilterSidebar } from "./FilterSidebar";
import type { ResidenceFilters } from "@/hooks/useResidenceFilters";
import type { ResidenceSection } from "@/hooks/useResidenceSections";

interface FilterBottomSheetProps {
  filters: ResidenceFilters;
  updateFilter: <K extends keyof ResidenceFilters>(key: K, value: ResidenceFilters[K]) => void;
  resetFilters: () => void;
  activeFilterCount: number;
  sections: ResidenceSection[];
  resultCount: number;
}

export function FilterBottomSheet({
  filters,
  updateFilter,
  resetFilters,
  activeFilterCount,
  sections,
  resultCount,
}: FilterBottomSheetProps) {
  const [open, setOpen] = useState(false);
  const dragStart=useRef<number|null>(null);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="lg"
          className="lg:hidden fixed bottom-20 right-4 z-40 rounded-full shadow-lg gap-2 h-14 px-5"
        >
          <SlidersHorizontal className="w-5 h-5" />
          Filters
          {activeFilterCount > 0 && (
            <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[85dvh] rounded-t-2xl pt-2">
        <div aria-hidden="true" className="mx-auto mb-2 flex h-8 w-20 touch-none items-center justify-center" onPointerDown={e=>{dragStart.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerCancel={()=>{dragStart.current=null;}} onPointerUp={e=>{if(dragStart.current!==null&&e.clientY-dragStart.current>60)setOpen(false);dragStart.current=null;}}><span className="h-1.5 w-10 rounded-full bg-muted-foreground/40"/></div>
        <SheetHeader className="pb-2">
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Refine your search to find the perfect residence</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto h-[calc(100%-156px)]">
          <FilterSidebar
            filters={filters}
            updateFilter={updateFilter}
            resetFilters={resetFilters}
            activeFilterCount={activeFilterCount}
            sections={sections}
          />
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-background border-t">
          <Button className="w-full h-12 text-base" onClick={() => setOpen(false)}>
            Show {resultCount} Results
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
