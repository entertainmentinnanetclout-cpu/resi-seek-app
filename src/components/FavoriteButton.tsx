import { useState, useEffect } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import AccountUnlockCard from "@/components/auth/AccountUnlockCard";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";

interface FavoriteButtonProps {
  residenceId: string;
  variant?: "icon" | "button";
  className?: string;
}

const FavoriteButton = ({ residenceId, variant = "icon", className }: FavoriteButtonProps) => {
  const { user,isLoading:authLoading } = useAuth();
  const [unlockOpen,setUnlockOpen]=useState(false);
  const { toast } = useToast();

  const [isFavorite, setIsFavorite] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user&&!user.is_anonymous) {
      checkFavorite();
    } else setIsFavorite(false);
  }, [user, residenceId]);

  const checkFavorite = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from("favorites")
      .select("id")
      .eq("user_id", user.id)
      .eq("residence_id", residenceId)
      .single();
    
    setIsFavorite(!!data);
  };

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!user||user.is_anonymous) {
      setUnlockOpen(true);
      return;
    }

    setIsLoading(true);

    try {
      if (isFavorite) {
        await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("residence_id", residenceId);
        
        setIsFavorite(false);
        toast({
          title: "Removed from favorites",
          description: "Residence removed from your wishlist",
        });
      } else {
        await supabase
          .from("favorites")
          .insert({ user_id: user.id, residence_id: residenceId });
        
        setIsFavorite(true);
        toast({
          title: "Added to favorites",
          description: "Residence saved to your wishlist",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not update favorites",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const unlockDialog=<Dialog open={unlockOpen} onOpenChange={setUnlockOpen}><DialogContent className="max-w-md p-3"><DialogTitle className="sr-only">Save accommodation</DialogTitle><DialogDescription className="sr-only">Sign in to save favourites or close to keep browsing.</DialogDescription><AccountUnlockCard feature="favorites" always/></DialogContent></Dialog>;
  if (variant === "button") {
    return (
      <>{unlockDialog}<Button
        variant={isFavorite ? "default" : "outline"}
        size="sm"
        onClick={toggleFavorite}
        disabled={isLoading||authLoading}
        className={cn("gap-2", className)}
      >
        <Heart
          className={cn(
            "w-4 h-4 transition-all",
            isFavorite && "fill-current"
          )}
        />
        {isFavorite ? "Saved" : "Save"}
      </Button></>
    );
  }

  return (
    <>{unlockDialog}<button
      onClick={toggleFavorite}
      disabled={isLoading||authLoading}
      className={cn(
        "w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300",
        "hover:scale-110 active:scale-95",
        isFavorite
          ? "bg-destructive/10 text-destructive"
          : "bg-background/80 text-muted-foreground hover:text-destructive",
        className
      )}
      aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart
        className={cn(
          "w-5 h-5 transition-all",
          isFavorite && "fill-current animate-pulse",
          isLoading && "opacity-50"
        )}
      />
    </button></>
  );
};

export default FavoriteButton;
