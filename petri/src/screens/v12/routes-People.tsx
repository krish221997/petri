// v12 routes owned by the People screens (Creators + Results).
import type { ComponentType } from "react";
import * as P from "./People";
import * as R from "./Results";
export const routesPeople: Record<string, ComponentType> = {
  "/v12/creators": () => <P.Creators />,
  "/v12/creators/open": () => <P.CreatorOpen />,
  "/v12/results": () => <R.Results />,
  "/v12/results/empty": () => <R.ResultsEmpty />,
  "/v12/m/creators": () => <P.MCreators />,
  "/v12/m/creators/open": () => <P.MCreatorOpen />,
  "/v12/m/results": () => <R.MResults />,
};
