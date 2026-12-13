import { Box, Card, CardContent, Typography } from "@mui/material";

type Stat = { label: string; value: number; detail: string };

export function SummaryCards({ stats }: { stats: Stat[] }) {
  return (
    <Box component="section" aria-label="Summary" className="summary-grid">
      {stats.map((stat) => (
        <Card key={stat.label} className="summary-card">
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              {stat.label}
            </Typography>
            <Typography variant="h4" className="summary-value">
              {stat.value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {stat.detail}
            </Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
