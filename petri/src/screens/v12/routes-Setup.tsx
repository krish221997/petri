// v12 routes owned by the Setup screens: read your site, your search, searching, your sites.
import type { ComponentType } from "react";
import * as R from "./SetupRead";
import * as S from "./SetupSearch";
import * as G from "./SetupSearching";

export const routesSetup: Record<string, ComponentType> = {
  "/v12/read": () => <R.Read />,
  "/v12/read/done": () => <R.ReadDone />,
  "/v12/search": () => <S.Search />,
  "/v12/sites": () => <S.Sites />,
  "/v12/searching": () => <G.Searching />,
  "/v12/searching/done": () => <G.SearchDone />,
  "/v12/m/read": () => <R.MRead />,
  "/v12/m/search": () => <S.MSearch />,
  "/v12/m/searching": () => <G.MSearching />,
  "/v12/m/sites": () => <S.MSites />,
};
