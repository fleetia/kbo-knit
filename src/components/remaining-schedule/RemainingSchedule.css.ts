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
export const games = style({
  paddingInlineStart: t.space.lg
});
