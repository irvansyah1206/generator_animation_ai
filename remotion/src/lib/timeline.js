// Menghitung timeline adegan (opening -> baris dialog -> closing) dari props.
// Dipakai bersama oleh Root (durasi) dan KomikEpisode (render).
// Cold-open 0.00s default (riset retensi TikTok/Reels/Shorts: audio & hook mulai langsung di 0.00s!)
export const DEFAULT_OPENING = 0;
export const DEFAULT_CLOSING = 75; // 2.5 dtk
export const LINE_TAIL = 5; // jeda napas cepat (zero-air pacing)

export function buildTimeline(props) {
  const fps = props.fps || 30;
  const openingFrames = props.openingFrames ?? DEFAULT_OPENING;
  const closingFrames = props.closingFrames ?? DEFAULT_CLOSING;
  let cursor = 0;
  const lines = (props.lines || []).map((l, idx) => {
    const pauseFrames = Math.max(0, Math.round(((l.pauseBeforeMs || 0) / 1000) * fps));
    const audioFrames = Math.max(12, Math.round(l.audioFrames || ((l.audioDurSec || 1.2) * fps)));
    const tail = l.tailFrames ?? LINE_TAIL;
    const start = cursor;
    const audioStart = start + pauseFrames;
    const end = audioStart + audioFrames + tail;
    cursor = end;
    return { ...l, idx, start, audioStart, audioFrames, pauseFrames, end, duration: end - start };
  });
  const dialogFrames = Math.max(1, cursor);
  return {
    fps,
    openingFrames,
    closingFrames,
    dialogFrames,
    lines,
    total: openingFrames + dialogFrames + closingFrames
  };
}

// Cari baris aktif untuk frame dialog (relatif awal dialog)
export function lineAt(lines, f) {
  if (!lines.length) return null;
  for (const l of lines) if (f >= l.start && f < l.end) return l;
  return f < 0 ? lines[0] : lines[lines.length - 1];
}
