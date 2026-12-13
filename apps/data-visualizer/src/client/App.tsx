import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import RefreshIcon from "@mui/icons-material/Refresh";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  IconButton,
  Stack,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  useColorScheme,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { DEFAULT_RECORD_LIMIT, MAX_RECORD_LIMIT, parseRecordLimit } from "../shared/record-limit.ts";
import type { RoleAssignmentRecord } from "../shared/role-assignment.ts";
import { AssignmentHistory } from "./components/AssignmentHistory.tsx";
import type { EnvironmentFilter } from "./components/Filters.tsx";
import { Filters } from "./components/Filters.tsx";
import { PlayerStats } from "./components/PlayerStats.tsx";
import { SummaryCards } from "./components/SummaryCards.tsx";
import { summarize } from "./data.ts";

export function App() {
  const { mode, systemMode, setMode } = useColorScheme();
  const isDark = mode === "dark" || (mode === "system" && systemMode === "dark");
  const themeAction = `Switch to ${isDark ? "light" : "dark"} mode`;
  const [records, setRecords] = useState<RoleAssignmentRecord[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [guild, setGuild] = useState("all");
  const [environment, setEnvironment] = useState<EnvironmentFilter>("all");
  const [limitInput, setLimitInput] = useState(String(DEFAULT_RECORD_LIMIT));
  const [loadedLimit, setLoadedLimit] = useState(DEFAULT_RECORD_LIMIT);
  const limit = parseRecordLimit(limitInput);

  async function load(recordLimit: number) {
    setStatus("loading");
    setError("");
    try {
      const response = await fetch(`/api/assignments?limit=${recordLimit}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
      setRecords(data.records);
      setLoadedLimit(recordLimit);
      setStatus("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load role assignments.");
      setStatus("error");
    }
  }

  useEffect(() => {
    void load(DEFAULT_RECORD_LIMIT);
  }, []);

  const guilds = useMemo(() => [...new Set(records.map((record) => record.guildId))].sort(), [records]);
  const environments = useMemo(() => [...new Set(records.map((record) => record.environment))].sort(), [records]);
  const filtered = useMemo(
    () =>
      records.filter(
        (record) =>
          (guild === "all" || record.guildId === guild) &&
          (environment === "all" || record.environment === environment),
      ),
    [records, guild, environment],
  );
  const summary = useMemo(() => summarize(filtered), [filtered]);
  const assignments = Object.values(summary.roles).reduce((total, count) => total + count, 0);

  const stats = [
    { label: "Assignment runs", value: filtered.length, detail: "Recorded raids" },
    { label: "Roles assigned", value: assignments, detail: "Across selected runs" },
    { label: "Unique players", value: summary.players.length, detail: "With assigned roles" },
    { label: "Pre-assigned", value: summary.preassigned, detail: "Roles chosen in advance" },
  ];

  return (
    <>
      <AppBar position="static" color="inherit" elevation={0} className="app-bar">
        <Container maxWidth="lg">
          <Toolbar disableGutters className="app-toolbar">
            <Avatar className="app-avatar">T</Avatar>
            <Typography variant="h6" component="span" className="app-brand">
              Tortle Bot Data
            </Typography>
            <Chip label="Cosmos DB explorer" size="small" variant="outlined" className="app-badge" />
            <Tooltip title={themeAction}>
              <span>
                <IconButton
                  aria-label={themeAction}
                  color="inherit"
                  disabled={!mode}
                  onClick={() => setMode(isDark ? "light" : "dark")}
                >
                  {isDark ? <LightModeIcon /> : <DarkModeIcon />}
                </IconButton>
              </span>
            </Tooltip>
          </Toolbar>
        </Container>
      </AppBar>

      <Container component="main" maxWidth="lg" className="app-main">
        <Stack className="app-intro">
          <Box>
            <Typography component="h1" variant="h4" className="font-bold">
              Role assignment insights
            </Typography>
          </Box>
          <Box
            component="form"
            className="refresh-controls"
            onSubmit={(event) => {
              event.preventDefault();
              if (limit !== null) void load(limit);
            }}
          >
            <TextField
              label="Record limit"
              size="small"
              value={limitInput}
              onChange={(event) => setLimitInput(event.target.value)}
              slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*" } }}
              error={limit === null}
              helperText={limit === null ? `Enter a whole number from 1 to ${MAX_RECORD_LIMIT}.` : undefined}
            />
            <Button
              type="submit"
              variant="contained"
              disableElevation
              startIcon={<RefreshIcon />}
              disabled={status === "loading" || limit === null}
            >
              Refresh data
            </Button>
          </Box>
        </Stack>

        {status === "loading" && (
          <Stack role="status" className="app-loading">
            <CircularProgress size={24} />
            <Typography>Loading role assignments from Cosmos DB…</Typography>
          </Stack>
        )}
        {status === "error" && <Alert severity="error">{error}</Alert>}
        {status === "ready" && (
          <>
            <Filters
              recordCount={records.length}
              environments={environments}
              guilds={guilds}
              environment={environment}
              guild={guild}
              onEnvironmentChange={setEnvironment}
              onGuildChange={setGuild}
            />
            <SummaryCards stats={stats} />
            <PlayerStats players={summary.players} records={filtered} />
            <AssignmentHistory records={filtered} />
            <Typography component="footer" variant="body2" color="text.secondary" className="app-footer">
              Showing up to the latest {loadedLimit} records across all guilds and environments. Refresh to fetch again.
            </Typography>
          </>
        )}
      </Container>
    </>
  );
}
