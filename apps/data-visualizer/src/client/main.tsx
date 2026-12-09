import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import { CssBaseline, StyledEngineProvider, ThemeProvider, createTheme } from "@mui/material";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./styles.css";

const theme = createTheme({
  cssVariables: { colorSchemeSelector: "class" },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: "#416b4b", light: "#eaf3e7" },
        secondary: { main: "#3f51b5" },
        background: { default: "#f7faf4", paper: "#ffffff" },
      },
    },
    dark: {
      palette: {
        primary: { main: "#91c69d", light: "#2b4032" },
        secondary: { main: "#a4b1ff" },
        background: { default: "#101a14", paper: "#1b2820" },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: { fontFamily: "Roboto, Arial, sans-serif" },
  components: {
    MuiCard: { defaultProps: { variant: "outlined" } },
  },
});

const root = document.getElementById("root");
if (!root) throw new Error("Missing root element.");
createRoot(root).render(
  <StyledEngineProvider injectFirst>
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StyledEngineProvider>,
);
