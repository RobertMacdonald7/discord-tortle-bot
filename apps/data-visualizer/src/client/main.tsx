import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import { CssBaseline, StyledEngineProvider, ThemeProvider, createTheme } from "@mui/material";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./styles.css";

const theme = createTheme({
  palette: {
    primary: { main: "#416b4b" },
    secondary: { main: "#526456" },
    background: { default: "#f7faf4", paper: "#ffffff" },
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
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StyledEngineProvider>,
);
