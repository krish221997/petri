// v12 routes owned by the whiteboards.
import type { ComponentType } from "react";
import { W1, W2, W3 } from "./Boards";
export const routesBoards: Record<string, ComponentType> = {
  "/v12/w1": W1,
  "/v12/w2": W2,
  "/v12/w3": W3,
};
