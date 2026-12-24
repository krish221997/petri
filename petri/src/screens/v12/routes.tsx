// v12 routes (design prototype for Paper). Each screen group owns its own routes-<group>.tsx.
import type { ComponentType } from "react";
import * as W from "./Working";
import { routesSetup } from "./routes-Setup";
import { routesPeople } from "./routes-People";
import { routesMake } from "./routes-Make";
import { routesLanding } from "./routes-Landing";
import { routesBoards } from "./routes-Boards";

export const v12Routes: Record<string, ComponentType> = {
  "/v12/working": () => <W.Working />,
  "/v12/working/steady": () => <W.Working at={1} />,
  "/v12/m/working": () => <W.MWorking />,
  "/v12/m/working-why": () => <W.MWorkingWhy />,
  ...routesSetup, ...routesPeople, ...routesMake, ...routesLanding, ...routesBoards,
};
