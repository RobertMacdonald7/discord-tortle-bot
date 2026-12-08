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
        <Typography variant="body2" color="text.secondary" className="recent-history-description">
          Counts newer runs in the selected records, across all selected guilds and environments. Includes
          pre-assignments; only players assigned in the loaded records are shown.
        </Typography>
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
                <svg
                  role="img"
                  aria-label={`${player.name}: ${player.runsSince} ${player.runsSince === 1 ? "run" : "runs"} since last assigned`}
                  className="player-bar"
                  viewBox="0 0 100 8"
                  preserveAspectRatio="none"
                >
                  <rect className="chart-heal" width={(player.runsSince / max) * 100} height="8" />
                </svg>
              </Box>
            ))}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
