// Apple touch icon: the Ticket Z on a gold tile, 180 px.
import { ImageResponse } from "next/og";
import { MARK_NOTCHES, MARK_PERF, MARK_Z } from "@/components/art";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#F4B728" }}>
        <svg width="128" height="128" viewBox="0 0 32 32">
          <path d={MARK_Z} fill="#17150F" />
          {MARK_NOTCHES.map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} fill="#F4B728" />)}
          <path d={MARK_PERF} stroke="#F4B728" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    ),
    size,
  );
}
