import { useState } from "react";
import { HeroSearchContext } from "./hero-search-store";

export function HeroSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isHeroSearchVisible, setHeroSearchVisible] = useState(false);
  const [isPastHero, setPastHero] = useState(false);
  const [isPastCategoryHeader, setPastCategoryHeader] = useState(false);

  return (
    <HeroSearchContext.Provider
      value={{
        isHeroSearchVisible,
        setHeroSearchVisible,
        isPastHero,
        setPastHero,
        isPastCategoryHeader,
        setPastCategoryHeader,
      }}
    >
      {children}
    </HeroSearchContext.Provider>
  );
}
