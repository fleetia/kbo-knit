import { kboDetails, themeVars } from "../../styles/lagrange.css";
import { style } from "@vanilla-extract/css";

export const addButton = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.4rem",
  width: "100%",
  padding: "0.6rem",
  background: "none",
  border: `1px dashed ${themeVars.semantic.color.content.primary}`,
  borderRadius: "4px",
  color: themeVars.semantic.color.content.primary,
  fontSize: kboDetails.fontSize.md,
  cursor: "pointer",
  transition: "all 0.15s",
  ":hover": {
    background: themeVars.semantic.color.content.primary,
    color: themeVars.semantic.color.surface.raised
  }
});

export const form = style({
  display: "grid",
  gap: "0.8rem"
});

export const row = style({
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "0.6rem"
});

export const submitButton = style({
  padding: "0.5rem 1rem",
  background: themeVars.semantic.color.content.primary,
  color: themeVars.semantic.color.surface.raised,
  border: "none",
  borderRadius: "4px",
  fontSize: kboDetails.fontSize.md,
  cursor: "pointer",
  fontWeight: 600,
  transition: "opacity 0.15s",
  ":hover": {
    opacity: 0.85
  },
  ":disabled": {
    opacity: 0.3,
    cursor: "not-allowed"
  }
});

export const list = style({
  display: "flex",
  flexDirection: "column",
  gap: "0.4rem",
  marginTop: "0.5rem"
});

export const listItem = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0.5rem 0.6rem",
  border: `1px solid ${themeVars.semantic.color.content.primary}`,
  borderRadius: "4px",
  fontSize: kboDetails.fontSize.md
});

export const listInfo = style({
  display: "flex",
  flexDirection: "column",
  gap: "0.15rem"
});

export const listDate = style({
  fontSize: kboDetails.fontSize.sm,
  color: themeVars.semantic.color.content.secondary
});

export const deleteButton = style({
  background: "none",
  border: "none",
  color: themeVars.semantic.color.content.primary,
  cursor: "pointer",
  fontSize: kboDetails.fontSize.lg,
  padding: "0.2rem 0.4rem",
  ":hover": {
    color: themeVars.semantic.color.status.critical
  }
});

export const divider = style({
  borderTop: `1px solid ${themeVars.semantic.color.content.primary}`,
  margin: "0.5rem 0",
  padding: 0
});

export const sectionTitle = style({
  fontSize: kboDetails.fontSize.sm,
  fontWeight: 600,
  color: themeVars.semantic.color.content.primary,
  margin: 0
});
