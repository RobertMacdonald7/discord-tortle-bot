import HistoryIcon from "@mui/icons-material/History";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import type { RoleAssignmentRecord } from "../../shared/role-assignment.ts";
import { recentAssignments } from "../data.ts";

export function RecentHistoryChart({ records }: { records: RoleAssignmentRecord[] }) {
  const players = recentAssignments(records);
  const max = Math.max(1, ...players.map((player) => player.runsSince));

  return (
    <Card component="article">
      <CardContent>
        <Stack className="chart-title">
          <HistoryIcon color="primary" />
          <Typography component="h3" variant="h6">
            Runs since last assigned
          </Typography>
        </Stack>
        {players.length === 0 ? (
          <Typography color="text.secondary">No players in the selected records.</Typography>
        ) : (
          <Stack className="chart-bars">
            {players.map((player) => (
              <Box key={player.id}>
                <Stack className="chart-bar-heading">
                  <Typography variant="body2">{player.name}</Typography>
                  <Typography variant="body2" className="font-bold">
                    {player.runsSince} {player.runsSince === 1 ? "run" : "runs"}
                  </Typography>
                </Stack>
                <Box className="chart-bar-container">
                  <svg
                    role="img"
                    aria-label={`${player.name}: ${player.runsSince} ${player.runsSince === 1 ? "run" : "runs"} since last assigned`}
                    className="player-bar"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                  >
                    <rect className="chart-bar-track" width="100" height="8" rx="0.5" />
                    <rect className="chart-heal" width={(player.runsSince / max) * 100} height="8" />
                  </svg>
                </Box>
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
