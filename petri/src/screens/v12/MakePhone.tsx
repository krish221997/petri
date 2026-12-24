// Make yours on the phone: the storyboard (M09) and your video (M10). Same pieces as desktop, stacked; the
// selected frame opens as a sheet, the one primary button sticks to the bottom.
import { CaretLeft, Copy, DownloadSimple, Sparkle } from "@phosphor-icons/react";
import { Btn, D, Label, MFrame, Stage, bdThumb, still } from "./kit";
import { AskBox, C, CHANGE, FIXED_FRAMES, FRAMES, OUR_BEATS, OUR_SECS, PetriSays, STEPS, TITLE, VIDEO, VOICE, fmtTime, mb, n2, shortVoice, statesAt, theirsFor, tm, type StepId } from "./Make";
import { AI_IDEA, AI_PRICE, BOARD_CHIPS, BoardGrid, Density, Player, SEL } from "./MakeSteps";

function MHead({ at, title }: { at: StepId; title: string }) {
  const st = statesAt(at);
  const i = STEPS.findIndex((s) => s.id === at);
  return (
    <div style={{ padding: "14px 16px 0" }}>
      <div className="flex items-center gap-1.5"><CaretLeft size={14} color={C.forest} /><span className="t-label" style={{ color: C.forest }}>Make yours · step {i + 1} of 6</span></div>
      <div className="flex items-end justify-between gap-3" style={{ marginTop: 8 }}>
        <h1 className="t-title">{title}</h1>
        <span className="mono clamp1" style={{ fontSize: 11, color: C.faint, paddingBottom: 6 }}>{TITLE}</span>
      </div>
      <div className="flex" style={{ gap: 4, marginTop: 12 }}>
        {STEPS.map((s) => <span key={s.id} style={{ flex: 1, height: 4, borderRadius: 4, background: st[s.id] === "done" ? C.forest : st[s.id] === "now" ? C.ink : C.line }} />)}
      </div>
    </div>
  );
}

export function MBoard() {
  const f = FRAMES[SEL]; const m = theirsFor(f);
  return (
    <MFrame>
      <div style={{ position: "relative", height: 844 - 56, overflow: "hidden" }}>
        <MHead at="board" title="Storyboard" />
        <Stage style={{ margin: "14px 12px 0", padding: "16px 14px", borderRadius: 20 }}>
          <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
            <Label style={{ color: C.sMuted }}>{FRAMES.length} frames · {tm(OUR_SECS)}</Label>
            <span className="mono" style={{ fontSize: 10.5, color: C.sMuted }}>theirs 101 · yours {FRAMES.length}</span>
          </div>
          <Density w={390 - 24 - 28} compact />
          <div style={{ height: 1, background: C.sLine, margin: "14px 0 8px" }} />
          <div className="mono" style={{ fontSize: 10.5, color: C.sMuted, marginBottom: 8 }}>↑ Frames 1 to 42</div>
          <BoardGrid cols={7} sel={SEL} gap={4} from={42} />
        </Stage>
        <div style={{ position: "absolute", zIndex: 5, left: 0, right: 0, bottom: 0, background: C.stone, borderRadius: "20px 20px 0 0", padding: "8px 16px 16px", boxShadow: "0 -1px 0 rgba(11,12,10,.06), 0 -24px 48px -16px rgba(11,12,10,.35)" }}>
          <div style={{ width: 36, height: 4, borderRadius: 4, background: C.strong, margin: "0 auto 12px" }} />
          <div className="flex items-center gap-2">
            <span style={{ fontSize: 15, fontWeight: 600 }}>Frame {f.i + 1}</span>
            <span className="mono" style={{ fontSize: 11, color: C.muted }}>{tm(f.start)}–{tm(f.end)}</span>
            <span className="mono" style={{ marginLeft: "auto", fontSize: 11, padding: "1px 8px", borderRadius: 99, background: C.warm, color: C.muted }}>{f.scene}</span>
          </div>
          <div className="flex" style={{ gap: 10, marginTop: 10 }}>
            {[{ src: still(f.i), l: "Yours" }, { src: bdThumb(m.thumb), l: `Theirs ${tm(m.t)}` }].map((x) => (
              <div key={x.l} style={{ width: 78, flexShrink: 0 }}>
                <img src={x.src} alt="" style={{ width: 78, height: 139, objectFit: "cover", borderRadius: 10, display: "block", border: `1px solid ${C.line}` }} />
                <div className="mono" style={{ fontSize: 10.5, color: C.faint, marginTop: 4 }}>{x.l}</div>
              </div>
            ))}
            <div className="min-w-0 flex-1">
              <div style={{ fontSize: 14, lineHeight: "20px" }}>“{f.says}”</div>
              <div className="t-small muted clamp3" style={{ marginTop: 6 }}>Theirs: {m.what}</div>
            </div>
          </div>
          <div className="flex items-center gap-3" style={{ marginTop: 12, padding: "10px 12px", borderRadius: 14, background: C.lav }}>
            <Sparkle size={18} weight="fill" style={{ flexShrink: 0 }} />
            <div className="min-w-0 flex-1">
              <div style={{ fontSize: 13, fontWeight: 600, lineHeight: "18px" }}>AI shot · Petri's proposal</div>
              <div className="clamp1" style={{ fontSize: 12, lineHeight: "16px" }}>{AI_IDEA}</div>
            </div>
            <Btn kind="secondary" size="sm" cost={AI_PRICE}>Make it</Btn>
          </div>
          <div style={{ marginTop: 12 }}><Btn full size="lg" arrow>Make the video</Btn></div>
        </div>
      </div>
    </MFrame>
  );
}

export function MVideo() {
  const tags = (D.brief.hashtags as string[]).slice(0, 4).map((h) => `#${h}`).join(" ");
  return (
    <MFrame bottom={<Btn full size="lg" icon={<DownloadSimple size={17} weight="bold" />}>Download</Btn>}>
      <MHead at="video" title="Your video" />
      <Stage style={{ margin: "14px 12px 0", padding: 16, borderRadius: 20 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
          <span className="mono inline-flex items-center gap-1.5" style={{ height: 26, padding: "0 10px", borderRadius: 99, background: C.stone, color: C.ink, fontSize: 12 }}>v1</span>
          <span className="mono" style={{ fontSize: 11, color: C.sMuted }}>made in {tm(VIDEO.ms / 1000)} on your Mac</span>
        </div>
        <div className="flex justify-center"><Player w={236} /></div>
        <div className="mono flex justify-between" style={{ fontSize: 11, color: C.sMuted, marginTop: 12 }}><span>{tm(VIDEO.secs)}</span><span>1080×1920</span><span>{mb(VIDEO.bytes)}</span><span>{FRAMES.length} frames</span></div>
        <div style={{ position: "relative", height: 34, marginTop: 12 }}>
          {FRAMES.map((fr) => <span key={fr.i} style={{ position: "absolute", left: `${(fr.start / OUR_SECS) * 100}%`, width: `calc(${((fr.end - fr.start) / OUR_SECS) * 100}% - 1px)`, top: 0, bottom: 0, borderRadius: 3, backgroundImage: `url(${still(fr.i)})`, backgroundSize: "cover", backgroundPosition: "center 30%" }} />)}
          <span style={{ position: "absolute", left: 0, top: -4, bottom: -4, width: 2, borderRadius: 2, background: C.stone }} />
        </div>
        <div className="flex justify-between" style={{ marginTop: 6 }}>
          {OUR_BEATS.filter((_, i) => i % 3 === 0).map((b) => <span key={b.label} className="mono" style={{ fontSize: 10, color: C.sMuted }}>{b.label} {tm(b.start)}</span>)}
        </div>
      </Stage>
      <div className="card" style={{ margin: "12px 12px 0", padding: 16 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 12 }}><span style={{ fontSize: 15, fontWeight: 600 }}>Ask for a change</span><span className="t-tiny faint">{fmtTime(CHANGE.at)}</span></div>
        <PetriSays meta={`v1 · ${shortVoice(VOICE.name)} · ${n2(VOICE.chars)} characters`}>
          <span style={{ fontWeight: 600 }}>Made your 7 fixes</span> in frames {FIXED_FRAMES.join(", ")}.
        </PetriSays>
        <div style={{ marginTop: 14 }}><AskBox chips={BOARD_CHIPS} placeholder="Say what to change" /></div>
      </div>
      <div className="card" style={{ margin: "12px 12px 0", padding: 16 }}>
        <div className="flex items-center justify-between"><Label>Caption to post</Label><Btn kind="secondary" size="sm" icon={<Copy size={14} />}>Copy</Btn></div>
        <div style={{ fontSize: 14, lineHeight: "21px", marginTop: 10 }}>{D.make.script.caption}</div>
        <div className="mono" style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>{tags}</div>
      </div>
      <div style={{ height: 16 }} />
    </MFrame>
  );
}
