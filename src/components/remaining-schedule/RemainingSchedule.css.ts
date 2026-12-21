import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";
const t = themeVars.semantic;
export const section = style({
  marginBlock: t.space.md,
  color: t.color.content.secondary
});
export const label = style({
  fontSize: t.typography.size.body,
  marginBlock: t.space.sm
});
export const outlines = style({
  display: "flex",
  flexDirection: "column",
  gap: t.border.width.hairline,
  maxHeight: "12rem",
  overflowY: "auto"
});
export const outline = style({
  flex: "none",
  height: t.space.sm,
  border: `${t.border.width.hairline} solid ${t.color.border.subtle}`
});
export const games = style({
  paddingInlineStart: t.space.lg,
  maxHeight: "16rem",
  overflowY: "auto"
});
