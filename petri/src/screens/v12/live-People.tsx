// Live routes for the People screens: Creators (the list, and one creator open: /creators/:key, which
// What's working's "Ask X for one" links to) and Results. Each page reads the person's own data; under
// 900px wide it renders the phone layout.
import { useParams } from "react-router-dom";
import type { LiveRoute } from "./app-routes";
import { Pick } from "./kit";
import { useLive } from "./live";
import { CreatorsDesk, MCreatorsLive } from "./People";
import { MResultsLive, ResultsDesk } from "./Results";

function CreatorsPage() {
  useLive();
  const { key } = useParams();
  return <Pick d={() => <CreatorsDesk openKey={key} />} m={() => <MCreatorsLive openKey={key} />} />;
}

function ResultsPage() {
  useLive();
  return <Pick d={() => <ResultsDesk />} m={() => <MResultsLive />} />;
}

export const livePeople: LiveRoute[] = [
  { path: "/creators", el: CreatorsPage },
  { path: "/creators/:key", el: CreatorsPage },
  { path: "/results", el: ResultsPage },
];
