import { Box, Card, CardContent, FormControl, InputLabel, MenuItem, Select, Stack, Typography } from "@mui/material";

import type { Environment } from "../../shared/role-assignment.ts";

export type EnvironmentFilter = "all" | Environment;

type Props = {
  recordCount: number;
  environments: Environment[];
  guilds: string[];
  environment: EnvironmentFilter;
  guild: string;
  onEnvironmentChange: (value: EnvironmentFilter) => void;
  onGuildChange: (value: string) => void;
};

export function Filters({
  recordCount,
  environments,
  guilds,
  environment,
  guild,
  onEnvironmentChange,
  onGuildChange,
}: Props) {
  return (
    <Card className="filters-card">
      <CardContent>
        <Stack className="filters-layout">
          <Box>
            <Typography variant="h6">Explore the data</Typography>
            <Typography variant="body2" color="text.secondary">
              Latest {recordCount} records loaded · summaries reflect the selected filters
            </Typography>
          </Box>
          <Stack className="filters-controls">
            <FormControl size="small" className="filters-control">
              <InputLabel id="environment-label">Environment</InputLabel>
              <Select
                labelId="environment-label"
                label="Environment"
                value={environment}
                onChange={(event) => onEnvironmentChange(event.target.value)}
              >
                <MenuItem value="all">All environments</MenuItem>
                {environments.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" className="filters-control">
              <InputLabel id="guild-label">Guild</InputLabel>
              <Select
                labelId="guild-label"
                label="Guild"
                value={guild}
                onChange={(event) => onGuildChange(event.target.value)}
              >
                <MenuItem value="all">All guilds</MenuItem>
                {guilds.map((value) => (
                  <MenuItem key={value} value={value}>
                    {value || "(empty guild ID)"}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
