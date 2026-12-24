// The app's pages (localhost:3000): plain paths, each the v12 screen reading live data. The Paper
// prototype keeps its own /v12 routes (routes.tsx). A page under 900px wide renders its phone layout.
import type { ComponentType } from "react";
import { Landing } from "./Landing";
import { WorkingPage } from "./Working";
import { liveSetup } from "./live-Setup";
import { livePeople } from "./live-People";
import { liveMake } from "./live-Make";
import { liveLook } from "./live-Look";

export type LiveRoute = { path: string; el: ComponentType };

export const liveRoutes: LiveRoute[] = [
  { path: "/", el: () => <Landing at={0} /> },
  { path: "/working", el: WorkingPage },
  { path: "/working/:id", el: WorkingPage },
  ...liveSetup, ...livePeople, ...liveMake, ...liveLook,
];

/** Old paths from earlier versions, sent to their new page. */
export const moved: [string, string][] = [["/reading", "/read"], ["/brief", "/search"], ["/setup", "/search"], ["/first-look", "/working"], ["/viral", "/working"]];
