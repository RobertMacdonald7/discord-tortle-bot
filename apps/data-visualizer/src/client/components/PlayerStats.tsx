import { Box, Typography } from "@mui/material";
import type { RoleAssignmentRecord } from "../../shared/role-assignment.ts";
import type { Player } from "../data.ts";
import { RecentHistoryChart } from "./RecentHistoryChart.tsx";
import { RoleAssignmentsChart } from "./RoleAssignmentsChart.tsx";

export function PlayerStats({ players, records }: { players: Player[]; records: RoleAssignmentRecord[] }) {
  return (
    <Box component="section" aria-labelledby="player-stats-heading" className="player-stats">
      <Typography id="player-stats-heading" component="h2" variant="h5" className="player-stats-heading">
        Player stats
      </Typography>
      <Box className="player-stats-charts">
        <RoleAssignmentsChart players={players} />
        <RecentHistoryChart records={records} />
      </Box>
    </Box>
  );
}
