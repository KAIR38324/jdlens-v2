import { glyphs, type IconName } from "@jdlens/ui/icons";

export type WorkIconName = IconName;

/** The owning control supplies the label. No fonts, image requests, or hydration. */
export function WorkIcon({ name, size = 20 }: { name: IconName; size?: number }) {
  const { solid, stroke, tint } = glyphs[name];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="jd-work-icon" data-icon={name} viewBox="0 0 24 24" width={size} height={size}
      fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
      {tint && <path d={tint} opacity=".48" />}
      {solid && <path d={solid} />}
      {stroke && <path d={stroke} stroke="currentColor" fill="none" strokeWidth="2.15"
        strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
