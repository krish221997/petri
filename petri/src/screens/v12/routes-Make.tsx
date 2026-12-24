// v12 routes owned by the Make screens.
import type { ComponentType } from "react";
import { MakeList } from "./Make";
import { MBoard, MVideo } from "./MakePhone";
import { MakeBoard, MakeIdea, MakeRendering, MakeScript, MakeTheirs, MakeVideo, MakeVoice, MakeVoiceDone } from "./MakeSteps";

export const routesMake: Record<string, ComponentType> = {
  "/v12/make": () => <MakeList />,
  "/v12/make/theirs": () => <MakeTheirs />,
  "/v12/make/idea": () => <MakeIdea />,
  "/v12/make/script": () => <MakeScript />,
  "/v12/make/script/changed": () => <MakeScript changed />,
  "/v12/make/voice": () => <MakeVoice />,
  "/v12/make/voice/done": () => <MakeVoiceDone />,
  "/v12/make/storyboard": () => <MakeBoard />,
  "/v12/make/video": () => <MakeVideo />,
  "/v12/make/rendering": () => <MakeRendering />,
  "/v12/m/make/storyboard": () => <MBoard />,
  "/v12/m/make/video": () => <MVideo />,
};
