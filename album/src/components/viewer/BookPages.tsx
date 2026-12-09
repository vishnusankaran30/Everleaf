import { Logo } from "@/components/Logo";
import { LEAF_LEFT, LEAF_RIGHT } from "@/lib/brand";
import type { PageSpec } from "@/lib/pages";
import type { PublicAlbum } from "@/lib/types";

function parseDedication(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let sign = "";
  if (lines.length > 1 && /^[—–-]\s*/.test(lines[lines.length - 1])) {
    sign = lines.pop()!.replace(/^[—–-]\s*/, "");
  }
  const head = lines.shift() ?? "";
  return { head, body: lines.join(" "), sign };
}

const side = (index: number) => (index % 2 === 1 ? "is-left" : "is-right");

/** One page's markup. Rendered into a hidden stash; the flip engine clones these nodes. */
export function BookPage({ spec, index, album }: { spec: PageSpec; index: number; album: PublicAlbum }) {
  const { theme } = album;
  const pnum = theme.showPageNumbers ? <span className="pnum">{index}</span> : null;

  if (spec.kind === "cover") {
    const cp = theme.coverPhotoId != null ? album.photos.find((p) => p.id === theme.coverPhotoId) : undefined;
    return (
      <div className={`stf-page hard is-front is-right${cp ? " has-photo" : ""}`} data-density="hard" data-kind="cover">
        <i className="cover-line outer" />
        <i className="cover-line inner" />
        <div className="pg-content">
          {cp ? (
            <div className="img-box cover-img">
              <img data-src={cp.medium || cp.src} data-page={0} alt="" decoding="async" draggable={false} />
            </div>
          ) : (
            <svg viewBox="0 0 64 64" style={{ width: "17cqw", height: "17cqw", marginBottom: "6cqw" }} aria-hidden>
              <g fill="none" stroke="var(--accent)" strokeWidth={1.4} strokeLinejoin="round">
                <path d={LEAF_LEFT} />
                <path d={LEAF_RIGHT} strokeOpacity={0.7} />
              </g>
            </svg>
          )}
          <h1 className="cover-title">{album.coverTitle}</h1>
          {album.coverSubtitle && (
            <>
              <i className="cover-rule" />
              <p className="cover-sub">{album.coverSubtitle}</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (spec.kind === "back") {
    return (
      <div className="stf-page hard is-back is-left" data-density="hard" data-kind="back">
        <i className="cover-line outer" />
        <div className="pg-content">
          <div className="back-brand">
            <Logo variant="icon" size={46} />
            <span>Made with Everleaf</span>
          </div>
        </div>
      </div>
    );
  }

  if (spec.kind === "dedication") {
    const d = parseDedication(album.dedicationText);
    return (
      <div className={`stf-page soft ${side(index)}`} data-density="soft" data-kind="dedication">
        <div className="pg-content">
          <div className="ded-wrap">
            {d.head && <div className="ded-head">{d.head}</div>}
            <i className="orn" />
            {d.body && <p className="ded-body">{d.body}</p>}
            {d.sign && <div className="ded-sign">{d.sign}</div>}
          </div>
        </div>
        {pnum}
      </div>
    );
  }

  if (spec.kind === "closing") {
    const lines = album.closingText.split("\n").map((l) => l.trim()).filter(Boolean);
    return (
      <div className={`stf-page soft ${side(index)}`} data-density="soft" data-kind="closing">
        <div className="pg-content">
          <div className="ded-wrap">
            <div className="close-big">{lines[0] ?? ""}</div>
            <i className="orn" />
            {lines.slice(1).map((l, i) => (
              <div key={i} className="close-small">{l}</div>
            ))}
          </div>
        </div>
        {pnum}
      </div>
    );
  }

  if (spec.kind === "notes") {
    return (
      <div className={`stf-page soft ${side(index)}`} data-density="soft" data-kind="notes">
        <i className="notes-lines" />
        {pnum}
      </div>
    );
  }

  const p = spec.photo;
  const ar = p.width && p.height ? p.width / p.height : 4 / 3;
  return (
    <div className={`stf-page soft ${side(index)}`} data-density="soft" data-kind="photo">
      <div className="pg-content">
        <div className="photo-wrap" style={{ transform: `rotate(${p.rotation}deg)` }}>
          <figure className={`frame frame-${p.frame}`} style={{ margin: 0 }}>
            <i className="tape" />
            <div className="img-box" style={{ ["--ar" as string]: ar.toFixed(4) }}>
              {/* src is assigned lazily by the viewer (window around the current page) */}
              <img data-src={p.src} data-page={index} alt={p.caption || `Photo ${spec.photoIndex + 1}`} width={p.width} height={p.height} decoding="async" draggable={false} />
            </div>
            {p.caption && <figcaption className="caption">{p.caption}</figcaption>}
          </figure>
          {theme.showNotes && p.note && <p className="hand-note">{p.note}</p>}
        </div>
      </div>
      {pnum}
    </div>
  );
}
