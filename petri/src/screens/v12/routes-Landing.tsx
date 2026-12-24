// v12 routes owned by the landing screens.
import type { ComponentType } from "react";
import { Cards, Landing, MLanding } from "./Landing";
export const routesLanding: Record<string, ComponentType> = {
  "/v12": () => <Landing at={1} />,
  "/v12/landing/breakout": () => <Landing at={0} />,
  "/v12/landing/cards": () => <Cards />,
  "/v12/m": () => <MLanding at={2} />,
};
