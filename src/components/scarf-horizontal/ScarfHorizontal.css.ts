import { themeVars } from "@fleetia/lagrange/theme";
import { style } from "@vanilla-extract/css";
import { vars } from "../../styles/theme.css";
import { frame } from "../../styles/frame.css";

export const container = style([
  frame,
  {
    borderRadius: vars.radius.lg,
    padding: "1rem"
  }
]);

export const scarf = style({
  display: "flex",
  height: 48,
  borderRadius: vars.radius.md,
  overflow: "hidden",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.06)",
  width: "100%"
});

export const col = style({
  flex: 1,
  minWidth: 0
});

export const empty = style({
  background: vars.color.border,
  opacity: 0.3
});

export const track = style({
  height: 4,
  marginTop: themeVars.semantic.space.xs,
  borderRadius: vars.radius.sm,
  overflow: "hidden",
  background: themeVars.semantic.color.surface.muted
});
export const fill = style({
  height: "100%",
  background: themeVars.semantic.color.content.accent
});
export const caption = style({
  margin: 0,
  marginTop: themeVars.semantic.space.xs,
  color: themeVars.semantic.color.content.primary
});
export const hint = style({
  margin: 0,
  marginTop: themeVars.semantic.space.xs,
  color: themeVars.semantic.color.content.secondary
});
