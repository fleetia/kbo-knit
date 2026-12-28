import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";

const t = themeVars.semantic;
export const section = style({ marginBlock: t.space.md });
export const panel = style({
  padding: t.space.md,
  marginBlockStart: t.space.xs,
  background: t.color.surface.muted,
  color: t.color.content.primary,
  display: "grid",
  gap: t.space.sm
});
export const lines = style({
  margin: 0,
  padding: 0,
  display: "grid",
  gap: t.space.xs
});
export const line = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: t.space.xs,
  justifyContent: "space-between"
});
export const record = style({ margin: 0 });
export const label = style({ margin: 0, fontSize: t.typography.size.label });
export const marked = style({
  borderInline: `thick double ${t.color.content.primary}`,
  opacity: 1
});
export const edge = style({
  borderBlockEnd: `dashed ${t.color.content.primary}`
});
