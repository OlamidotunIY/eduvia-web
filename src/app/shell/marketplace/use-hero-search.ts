import { useContext } from "react";
import { HeroSearchContext } from "./hero-search-store";

export function useHeroSearchVisibility() {
  return useContext(HeroSearchContext);
}
