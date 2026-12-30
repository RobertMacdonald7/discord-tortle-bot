import {
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { type RoleAssignmentRecord } from "../../shared/role-assignment.ts";
import { roleLabels } from "../data.ts";

export function AssignmentHistory({ records }: { records: RoleAssignmentRecord[] }) {
  const [page, setPage] = useState(0);
  const [selectedRecord, setSelectedRecord] = useState<RoleAssignmentRecord | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const pageSize = 5;
  const currentPage = Math.min(page, Math.max(0, Math.ceil(records.length / pageSize) - 1));

  function showRecord(record: RoleAssignmentRecord) {
    setSelectedRecord(record);
    setDialogOpen(true);
  }

  useEffect(() => {
    setPage(0);
  }, [records]);

  return (
    <Card component="section">
      <CardContent>
        <Stack className="history-heading">
          <Typography component="h2" variant="h6">
            Assignment history
          </Typography>
          <Chip label={`${records.length} runs`} size="small" color="primary" variant="outlined" />
        </Stack>
        {records.length === 0 ? (
          <Typography color="text.secondary">No records match these filters.</Typography>
        ) : (
          <>
            <TableContainer
              className={records.length > pageSize ? "history-table-paginated" : undefined}
              role="region"
              aria-label="Assignment history records"
              tabIndex={0}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Guild / Environment</TableCell>
                    <TableCell>Assignments</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {records.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((record) => (
                    <TableRow
                      key={`${record.guildId}-${record.id}`}
                      hover
                      className="history-row"
                      onClick={() => showRecord(record)}
                    >
                      <TableCell className="history-meta">
                        <Button
                          className="history-record-button"
                          aria-label={`View JSON for assignment run ${record.id}`}
                        >
                          {new Date(record.createdAt).toLocaleString()}
                        </Button>
                      </TableCell>
                      <TableCell className="history-meta">
                        {record.guildId || "—"}
                        <br />
                        <Typography component="span" variant="body2" color="text.secondary">
                          {record.environment}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Stack className="history-assignments">
                          {record.assignments.map((assignment) => (
                            <Chip
                              key={assignment.role}
                              size="small"
                              label={[
                                `${roleLabels[assignment.role] || assignment.role}: ${assignment.username}`,
                                ...(assignment.isPreassigned ? ["pre-assigned"] : []),
                                ...(assignment.weights
                                  ? [
                                      `overall weight: ${assignment.weights.overall}`,
                                      `Heal weight: ${assignment.weights.heal}`,
                                      `DPS weight: ${assignment.weights.dps}`,
                                    ]
                                  : []),
                              ].join(" · ")}
                            />
                          ))}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            {records.length > pageSize && (
              <TablePagination
                component="div"
                count={records.length}
                page={currentPage}
                rowsPerPage={pageSize}
                rowsPerPageOptions={[pageSize]}
                onPageChange={(_event, nextPage) => setPage(nextPage)}
              />
            )}
          </>
        )}
      </CardContent>
      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        aria-labelledby="assignment-record-title"
        fullWidth
        maxWidth="md"
      >
        <DialogTitle id="assignment-record-title">Assignment record JSON</DialogTitle>
        <DialogContent dividers>
          <pre className="history-record-json">{JSON.stringify(selectedRecord, null, 2)}</pre>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
