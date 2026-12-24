// Make yours: the videos to make (the list), one video's make in six steps, and your app's look.
// Nothing that costs money runs until you press it, and every price is the app's own.
import { useLocation } from "react-router-dom";
import { Btn, Empty, Header } from "./shell";
import { useLive, useSpace } from "./store";
import MakeList from "./make/List";
import Flow from "./make/Flow";
import LookPage from "./make/Look";

const appOf = (host: string) => host.split(".")[0].replace(/^get(?=[a-z]{3,})/, "").replace(/^./, (c) => c.toUpperCase());

export default function Make() {
  const L = useLive();
  const s = useSpace(L.me?.site);
  const loc = useLocation();
  const p = new URLSearchParams(loc.search);
  const id = p.get("id");
  const d = s.data;
  const v = d?.videos.find((x) => x.id === id) ?? null;
  return (
    <div className="min-h-screen bg-ground">
      <Header sec="make" />
      {p.get("look") ? (
        <LookPage from={p.get("from")} back={p.get("back")} app={d ? appOf(d.host) : "your app"} />
      ) : !d ? (
        <Empty title={s.status === "loading" ? "Loading" : "Search first"} action={s.status !== "loading" && <Btn to="/setup">Set up the search</Btn>} />
      ) : v ? (
        <Flow key={v.id} v={v} d={d} />
      ) : id ? (
        <Empty title="This video isn't in your search" sub="It may be from an older search." action={<Btn to="/make">See the videos to make</Btn>} />
      ) : (
        <MakeList d={d} />
      )}
    </div>
  );
}
