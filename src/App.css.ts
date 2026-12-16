import { kboDetails } from "./styles/lagrange.css";
import { style } from "@vanilla-extract/css";
import { themeVars } from "@fleetia/lagrange/theme";

export const app = style({
  display: "grid",
  gap: "1rem",
  maxWidth: "100%",
  margin: "0 auto",
  padding: "1rem",
  "@media": {
    "(min-width: 768px)": { maxWidth: 768, padding: "2rem", gap: "1.2rem" }
  }
});

export const title = style({
  fontSize: kboDetails.fontSize["4xl"],
  letterSpacing: "normal",
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize["5xl"] }
  }
});

export const subtitle = style({
  color: kboDetails.color.textMuted,
  fontSize: kboDetails.fontSize.md,
  marginTop: "-0.8rem",
  "@media": {
    "(min-width: 768px)": { fontSize: kboDetails.fontSize.xl }
  }
});

export const optionsTab = style({
  display: "grid",
  gap: "1rem",
  padding: "0.5rem 0"
});

export const tabList = style({
  flexWrap: "nowrap",
  borderBottom: `1px solid ${themeVars.semantic.color.border.strong}`
});

export const tab = style({
  flex: 1,
  justifyContent: "center",
  padding: "0.75rem 0.25rem",
  marginBottom: -1,
  border: "1px solid transparent",
  borderBottomColor: themeVars.semantic.color.border.strong,
  borderRadius: "6px 6px 0 0",
  letterSpacing: "normal",
  whiteSpace: "nowrap",
  selectors: {
    '&[aria-selected="true"]': {
      borderColor: themeVars.semantic.color.border.strong,
      borderBottomColor: themeVars.semantic.color.surface.raised,
      backgroundColor: themeVars.semantic.color.surface.raised
    },
    '&[aria-selected="true"]::before': {
      backgroundColor: "transparent"
    }
  }
});

export const tabPanel = style({
  border: `1px solid ${themeVars.semantic.color.border.strong}`,
  borderTop: 0,
  backgroundColor: themeVars.semantic.color.surface.raised,
  padding: "1rem",
  color: themeVars.semantic.color.content.primary
});

export const settings = style({
  display: "grid",
  gap: "0.8rem",
  "@media": {
    "(min-width: 768px)": {
      gridTemplateColumns: "repeat(auto-fit, minmax(0, 1fr))",
      gap: "1rem"
    }
  }
});

export const loading = style({
  textAlign: "center",
  color: kboDetails.color.textMuted,
  padding: "2rem 0",
  fontSize: kboDetails.fontSize.xl
});

export const error = style({
  textAlign: "center",
  color: themeVars.semantic.color.status.critical,
  padding: "2rem 0",
  fontSize: kboDetails.fontSize.xl
});

export const empty = style({
  textAlign: "center",
  color: kboDetails.color.textPlaceholder,
  padding: "3rem 0",
  fontSize: kboDetails.fontSize.xl
});

export const footer = style({
  marginTop: "2rem",
  padding: "1.5rem 0",
  borderTop: `1px solid ${kboDetails.color.border}`,
  textAlign: "center",
  fontSize: kboDetails.fontSize.md,
  color: kboDetails.color.textPlaceholder,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "0.5rem"
});

export const footerIcons = style({
  display: "flex",
  gap: "0.75rem"
});

export const footerLink = style({
  color: kboDetails.color.textPlaceholder,
  textDecoration: "none",
  ":hover": { color: themeVars.semantic.color.content.secondary }
});

export const footerCredits = style({
  lineHeight: 1.6
});
