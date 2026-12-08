import BarChartIcon from "@mui/icons-material/BarChart";
import { Box, Card, CardContent, Stack, Tooltip, Typography } from "@mui/material";
import type { Player } from "../data.ts";

function PlayerBars({ players }: { players: Player[] }) {
  if (!players.length) return <Typography color="text.secondary">No players in the selected records.</Typography>;

  const max = Math.max(...players.map((player) => player.count));
  const hasOther = players.some((player) => player.count > player.heal + player.dps);

  return (
    <Stack className="chart-bars">
      <Stack className="chart-legend">
        {[
          { label: "Heal boon", color: "heal" },
          { label: "DPS boon", color: "dps" },
          ...(hasOther ? [{ label: "Other", color: "other" }] : []),
        ].map((item) => (
          <Stack key={item.label} className="chart-legend-item">
            <Box aria-hidden="true" className={`chart-legend-dot chart-${item.color}`} />
            <Typography variant="caption" color="text.secondary">
              {item.label}
            </Typography>
          </Stack>
        ))}
      </Stack>
      {players.map((player) => {
        const other = player.count - player.heal - player.dps;
        const breakdown = `${player.heal} heal boon, ${player.dps} DPS boon${other ? `, ${other} other` : ""}`;
        return (
          <Box key={player.id}>
            <Stack className="chart-bar-heading">
              <Typography variant="body2">{player.name}</Typography>
              <Typography variant="body2" className="font-bold">
                {player.count}
              </Typography>
            </Stack>
            <svg
              role="group"
              aria-label={`${player.name}: ${breakdown}, ${player.count} total`}
              className="player-bar role-assignment-bar"
              viewBox="0 -2 100 12"
              preserveAspectRatio="none"
              onMouseDown={(event) => event.preventDefault()}
            >
              <rect className="role-assignment-track" width="100" height="8" rx="0.5" />
              {player.heal > 0 && (
                <Tooltip title={`${player.heal} heal boon`}>
                  <rect
                    role="img"
                    tabIndex={0}
                    className="chart-heal chart-segment"
                    width={(player.heal / max) * 100}
                    height="8"
                  />
                </Tooltip>
              )}
              {player.dps > 0 && (
                <Tooltip title={`${player.dps} DPS boon`}>
                  <rect
                    role="img"
                    tabIndex={0}
                    className="chart-dps chart-segment"
                    x={(player.heal / max) * 100}
                    width={(player.dps / max) * 100}
                    height="8"
                  />
                </Tooltip>
              )}
              {other > 0 && (
                <Tooltip title={`${other} other`}>
                  <rect
                    role="img"
                    tabIndex={0}
                    className="chart-other chart-segment"
                    x={((player.heal + player.dps) / max) * 100}
                    width={(other / max) * 100}
                    height="8"
                  />
                </Tooltip>
              )}
            </svg>
          </Box>
        );
      })}
    </Stack>
  );
}

export function RoleAssignmentsChart({ players }: { players: Player[] }) {
  return (
    <Card component="article">
      <CardContent>
        <Stack className="chart-title">
          <BarChartIcon color="primary" className="horizontal-bar-chart-icon" />
          <Typography component="h3" variant="h6">
            Role assignments
          </Typography>
        </Stack>
        <PlayerBars players={players} />
      </CardContent>
    </Card>
  );
}
