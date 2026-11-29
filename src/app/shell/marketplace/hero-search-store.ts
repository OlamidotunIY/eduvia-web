import { createContext } from "react";

export interface HeroSearchContextValue {
  isHeroSearchVisible: boolean;
  setHeroSearchVisible: (visible: boolean) => void;
  isPastHero: boolean;
  setPastHero: (past: boolean) => void;
  isPastCategoryHeader: boolean;
  setPastCategoryHeader: (past: boolean) => void;
}

export const HeroSearchContext = createContext<HeroSearchContextValue>({
  isHeroSearchVisible: false,
  setHeroSearchVisible: () => undefined,
  isPastHero: false,
  setPastHero: () => undefined,
  isPastCategoryHeader: false,
  setPastCategoryHeader: () => undefined,
});
