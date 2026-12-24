// Every scene by its board name. An unknown name falls back to a headline of whatever words it carries.
import type React from "react";
import { Bars } from "./Bars";
import { Calendar } from "./Calendar";
import { CharacterScene } from "./CharacterScene";
import { Clip } from "./Clip";
import { Counter } from "./Counter";
import { Duo } from "./Duo";
import { End } from "./End";
import { Headline } from "./Headline";
import { List } from "./List";
import { Notification } from "./Notification";
import { NumberScene } from "./NumberScene";
import { Quote } from "./Quote";
import { Ring } from "./Ring";
import { Rule } from "./Rule";
import { Screen } from "./Screen";
import { Split } from "./Split";
import { StageScene } from "./StageScene";

export const SCENES: Record<string, React.FC> = {
  headline: Headline, character: CharacterScene, duo: Duo, counter: Counter, number: NumberScene, rule: Rule,
  split: Split, bars: Bars, ring: Ring, list: List, notification: Notification, calendar: Calendar,
  quote: Quote, screen: Screen, end: End, clip: Clip, stage: StageScene,
};
