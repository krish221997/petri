import type { ComponentType } from "react";
import { Landing } from "./screens/Landing";
import { Reading, FirstLook } from "./screens/Onboard";
import { SignIn, Code, Space, LearnEmpty, LearnDone, LearnFinishing, ReachConsent, MakeConsent, CustomActions } from "./screens/OneConnect";
import { Wall, Microscope, Patterns } from "./screens/Viral";
import { Make, MakeSpend, Take } from "./screens/Make";
import { Creators, CreatorsHunter, Drafts, DraftsSaved } from "./screens/People";
import { Results } from "./screens/Results";
import { W1, W2, W3, W4, W5, W6 } from "./screens/Boards";
import V6Landing from "./screens/v6/Landing";
import * as O6 from "./screens/v6/Onboard";
import * as Vi6 from "./screens/v6/Viral";
import * as Pe6 from "./screens/v6/People";
import * as Mk6 from "./screens/v6/Make";
import * as Re6 from "./screens/v6/Results";
import * as Bo6 from "./screens/v6/Boards";
import V7Landing from "./screens/v7/Landing";
import * as O7 from "./screens/v7/Onboard";
import { Scope as Scope7 } from "./screens/v7/Scope";
import * as Vi7 from "./screens/v7/Viral";
import { Make as Make7 } from "./screens/v7/Make";
import { Creators as Creators7 } from "./screens/v7/People";
import { Results as Results7 } from "./screens/v7/Results";
import * as B7 from "./screens/v7/Boards";
import V8Landing from "./screens/v8/Landing";
import V8Reading from "./screens/v8/Reading";
import * as Vi8 from "./screens/v8/Viral";
import V8Watch from "./screens/v8/Watch";
import V8Make from "./screens/v8/Make";
import V8Activity from "./screens/v8/Activity";
import V8Creators from "./screens/v8/Creators";
import V8Results from "./screens/v8/Results";
import * as B8 from "./screens/v8/Boards";
import * as B9 from "./screens/v9/Boards";
import * as O9 from "./screens/v9/Onboard";
import * as A9 from "./screens/v9/App";
import * as M9 from "./screens/v9/Make";
import { v12Routes } from "./screens/v12/routes";
export const routes: Record<string, ComponentType> = {
  "/": Landing, "/reading": Reading, "/first-look": FirstLook,
  "/one/sign-in": SignIn, "/one/code": Code, "/one/space": Space, "/one/learn": LearnEmpty, "/one/learn-done": LearnDone, "/one/done": LearnFinishing,
  "/one/reach": ReachConsent, "/one/custom": CustomActions, "/one/make": MakeConsent,
  "/viral": Wall, "/video": Microscope, "/patterns": Patterns,
  "/make": Make, "/make/spend": MakeSpend, "/make/ready": Take,
  "/creators": Creators, "/creators/find": CreatorsHunter, "/drafts": Drafts, "/drafts/saved": DraftsSaved,
  "/results": Results,
  "/v6": V6Landing, "/v6/reading": O6.Reading, "/v6/first-look": O6.FirstLook, "/v6/viral": Vi6.Feed, "/v6/viral/video": Vi6.Breakdown, "/v6/viral/formats": Vi6.Formats, "/v6/viral/method": Vi6.Method, "/v6/creators": () => <Pe6.Creators />, "/v6/creators/play": Pe6.CreatorPlay, "/v6/creators/draft": () => <Pe6.Draft />, "/v6/creators/saved": () => <Pe6.Draft saved />, "/v6/make": Mk6.Script, "/v6/make/shots": Mk6.Shots, "/v6/make/brand": Mk6.BrandKit, "/v6/results": Re6.Overview, "/v6/b1": Bo6.B1, "/v6/b2": Bo6.B2, "/v6/b3": Bo6.B3, "/v6/b4": Bo6.B4, "/v6/b5": Bo6.B5,
  "/v7": V7Landing, "/v7/reading": O7.Reading, "/v7/first-look": O7.FirstLook, "/v7/video": Scope7, "/v7/viral": Vi7.PlateHome, "/v7/viral/list": Vi7.List, "/v7/make": Make7, "/v7/creators": Creators7, "/v7/results": Results7, "/v7/wb1": B7.WhatChanged, "/v7/wb2": B7.Integrations, "/v7/wb3": B7.Numbers,
  "/v8": V8Landing, "/v8/reading": V8Reading, "/v8/first-look": Vi8.FirstLook, "/v8/viral": Vi8.Feed, "/v8/viral/grid": Vi8.Grid, "/v8/watch": V8Watch, "/v8/make": V8Make, "/v8/creators": V8Creators, "/v8/results": V8Results, "/v8/activity": V8Activity, "/v8/wb1": B8.TheFeed, "/v8/wb2": B8.TheScan, "/v8/wb3": B8.RealAndNext,
  "/v9/w1": B9.W1, "/v9/w2": B9.W2, "/v9/w3": B9.W3, "/v9/w4": B9.W4,
  "/v9/read": O9.Read, "/v9/brief": O9.Brief, "/v9/setup": O9.Setup, "/v9/searching": O9.Searching,
  "/v9/apps": A9.Apps, "/v9/first-look": A9.FirstLook, "/v9/feed": A9.Feed, "/v9/creators": A9.Creators, "/v9/make": M9.Make, "/v9/results": M9.Results,
  ...v12Routes,
  "/w1": W1, "/w2": W2, "/w3": W3, "/w4": W4, "/w5": W5, "/w6": W6,
};
