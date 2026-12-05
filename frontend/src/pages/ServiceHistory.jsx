
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import {
  getJobCards,
  getJobCardById,
} from "../api/jobCardApi";

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
};

const formatDate = (date) => {
  if (!date) return "—";

  const value = String(date).substring(0, 10);
  const parsed = new Date(`${value}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return value;

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });

const getStatusColor = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "DELIVERED":
      return "success";
    case "COMPLETED":
      return "info";
    case "IN_PROGRESS":
      return "warning";
    case "CANCELLED":
      return "error";
    default:
      return "default";
  }
};

const ServiceHistory = () => {
  const [jobCards, setJobCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [sortBy, setSortBy] = useState("serviceDate");
  const [sortOrder, setSortOrder] = useState("desc");

  const [selectedJobCard, setSelectedJobCard] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getJobCards();
        setJobCards(getList(response));
      } catch (err) {
        console.error("Service history error:", err);
        setError("Unable to load service history. Please check the backend.");
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const filteredJobCards = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    const filtered = jobCards.filter((job) => {
      const customerName = job.customer?.name || job.customerName || "";
      const customerPhone =
        job.customer?.phone || job.customer?.mobile || job.customerPhone || "";
      const vehicleNumber =
        job.vehicle?.vehicleNumber || job.vehicleNumber || "";
      const vehicleModel = job.vehicle?.model || "";
      const jobNumber = job.jobCardNumber || "";
      const complaint = job.complaint || "";

      const searchableText = [
        customerName,
        customerPhone,
        vehicleNumber,
        vehicleModel,
        jobNumber,
        complaint,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      const serviceDate = String(job.serviceDate || "").substring(0, 10);

      const matchesFromDate = !fromDate || serviceDate >= fromDate;
      const matchesToDate = !toDate || serviceDate <= toDate;

      return matchesSearch && matchesFromDate && matchesToDate;
    });

    filtered.sort((a, b) => {
      let valueA;
      let valueB;

      if (sortBy === "customer") {
        valueA = (
          a.customer?.name ||
          a.customerName ||
          ""
        ).toLowerCase();

        valueB = (
          b.customer?.name ||
          b.customerName ||
          ""
        ).toLowerCase();
      } else if (sortBy === "jobCardNumber") {
        valueA = String(a.jobCardNumber || "").toLowerCase();
        valueB = String(b.jobCardNumber || "").toLowerCase();
      } else {
        valueA = String(a.serviceDate || "");
        valueB = String(b.serviceDate || "");
      }

      const comparison =
        typeof valueA === "string"
          ? valueA.localeCompare(valueB, undefined, {
              numeric: true,
              sensitivity: "base",
            })
          : valueA - valueB;

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [jobCards, search, fromDate, toDate, sortBy, sortOrder]);

  const handleViewDetails = async (id) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedJobCard(null);

      const response = await getJobCardById(id);
      setSelectedJobCard(response?.data || response);
    } catch (err) {
      console.error("Job card detail error:", err);
      setDetailsError("Unable to load job card details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeDetails = () => {
    setSelectedJobCard(null);
    setDetailsError("");
  };

  const clearFilters = () => {
    setSearch("");
    setFromDate("");
    setToDate("");
    setSortBy("serviceDate");
    setSortOrder("desc");
  };

  const selectedItems = selectedJobCard?.serviceItems || [];

  return (
    <Box>
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Service History
          </Typography>
          <Typography color="text.secondary" mt={0.5}>
            Search and review all previous garage service records
          </Typography>
        </Box>

        <Chip
          label={`${filteredJobCards.length} Records`}
          color="primary"
          variant="outlined"
        />
      </Box>

      <Paper elevation={1} sx={{ p: 2.5, mb: 3, borderRadius: 2 }}>
        <Typography variant="h6" fontWeight={600} mb={2}>
          Search and Filters
        </Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} md={12}>
            <TextField
              fullWidth
              label="Search customer, mobile, vehicle or job card number"
              placeholder="Example: Test Customer / MH14AB1234 / JC-..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              type="date"
              label="From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              type="date"
              label="To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              fullWidth
              label="Sort By"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <MenuItem value="serviceDate">Service Date</MenuItem>
              <MenuItem value="jobCardNumber">Job Card Number</MenuItem>
              <MenuItem value="customer">Customer Name</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <TextField
              select
              fullWidth
              label="Sort Order"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <MenuItem value="desc">Descending</MenuItem>
              <MenuItem value="asc">Ascending</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12}>
            <Button variant="outlined" onClick={clearFilters}>
              Clear Filters
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Paper elevation={1} sx={{ borderRadius: 2, overflow: "hidden" }}>
        {loading ? (
          <Box display="flex" justifyContent="center" p={5}>
            <CircularProgress />
          </Box>
        ) : filteredJobCards.length === 0 ? (
          <Box textAlign="center" p={5}>
            <Typography variant="h6">
              No service records found
            </Typography>
            <Typography color="text.secondary" mt={1}>
              Try changing your search or date filters.
            </Typography>
          </Box>
        ) : (
          <TableContainer sx={{ maxHeight: 650 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Job Card Number</strong></TableCell>
                  <TableCell><strong>Date</strong></TableCell>
                  <TableCell><strong>Customer</strong></TableCell>
                  <TableCell><strong>Mobile</strong></TableCell>
                  <TableCell><strong>Vehicle</strong></TableCell>
                  <TableCell><strong>Work / Complaint</strong></TableCell>
                  <TableCell align="right"><strong>Amount</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredJobCards.map((job) => (
                  <TableRow hover key={job.id}>
                    <TableCell>
                      <Button
                        variant="text"
                        sx={{
                          textTransform: "none",
                          fontWeight: 700,
                          minWidth: 0,
                        }}
                        onClick={() => handleViewDetails(job.id)}
                      >
                        {job.jobCardNumber || `JC-${job.id}`}
                      </Button>
                    </TableCell>

                    <TableCell>
                      {formatDate(job.serviceDate)}
                    </TableCell>

                    <TableCell>
                      {job.customer?.name || job.customerName || "—"}
                    </TableCell>

                    <TableCell>
                      {job.customer?.phone ||
                        job.customer?.mobile ||
                        job.customerPhone ||
                        "—"}
                    </TableCell>

                    <TableCell>
                      <Typography fontWeight={600}>
                        {job.vehicle?.vehicleNumber ||
                          job.vehicleNumber ||
                          "—"}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {job.vehicle?.model || " "}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 220 }}>
                      {job.complaint || "—"}
                    </TableCell>

                    <TableCell align="right">
                      {formatCurrency(job.totalAmount)}
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={job.status || "UNKNOWN"}
                        color={getStatusColor(job.status)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog
        open={Boolean(selectedJobCard) || detailsLoading || Boolean(detailsError)}
        onClose={closeDetails}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>
          Job Card Details
        </DialogTitle>

        <DialogContent dividers>
          {detailsLoading ? (
            <Box display="flex" justifyContent="center" p={4}>
              <CircularProgress />
            </Box>
          ) : detailsError ? (
            <Alert severity="error">{detailsError}</Alert>
          ) : selectedJobCard ? (
            <Box>
              <Grid container spacing={2} mb={2}>
                <Grid item xs={12} sm={6}>
                  <Typography color="text.secondary" variant="body2">
                    Job Card Number
                  </Typography>
                  <Typography fontWeight={700}>
                    {selectedJobCard.jobCardNumber || "—"}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography color="text.secondary" variant="body2">
                    Status
                  </Typography>
                  <Chip
                    size="small"
                    label={selectedJobCard.status || "UNKNOWN"}
                    color={getStatusColor(selectedJobCard.status)}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography color="text.secondary" variant="body2">
                    Service Date
                  </Typography>
                  <Typography fontWeight={600}>
                    {formatDate(selectedJobCard.serviceDate)}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography color="text.secondary" variant="body2">
                    Expected Delivery
                  </Typography>
                  <Typography fontWeight={600}>
                    {formatDate(selectedJobCard.expectedDeliveryDate)}
                  </Typography>
                </Grid>
              </Grid>

              <Typography variant="h6" mt={2} mb={1}>
                Customer Details
              </Typography>
              <Typography>
                Name: {selectedJobCard.customer?.name || "—"}
              </Typography>
              <Typography>
                Phone: {selectedJobCard.customer?.phone || "—"}
              </Typography>
              <Typography>
                Email: {selectedJobCard.customer?.email || "—"}
              </Typography>
              <Typography>
                Address: {selectedJobCard.customer?.address || "—"}
              </Typography>

              <Typography variant="h6" mt={3} mb={1}>
                Vehicle Details
              </Typography>
              <Typography>
                Registration: {selectedJobCard.vehicle?.vehicleNumber || "—"}
              </Typography>
              <Typography>
                Model: {selectedJobCard.vehicle?.model || "—"}
              </Typography>
              <Typography>
                Type: {selectedJobCard.vehicle?.vehicleType || "—"}
              </Typography>
              <Typography>
                Odometer: {selectedJobCard.odometerReading ?? "—"}
              </Typography>

              <Typography variant="h6" mt={3} mb={1}>
                Customer Complaint / Issue
              </Typography>
              <Paper variant="outlined" sx={{ p: 2 }}>
                {selectedJobCard.complaint || "No complaint recorded"}
              </Paper>

              <Typography variant="h6" mt={3} mb={1}>
                Mechanic Notes / Work Performed
              </Typography>
              <Paper variant="outlined" sx={{ p: 2 }}>
                {selectedJobCard.mechanicNotes || "No mechanic notes recorded"}
              </Paper>

              <Typography variant="h6" mt={3} mb={1}>
                Services Performed
              </Typography>

              {selectedItems.length > 0 ? (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Service</strong></TableCell>
                        <TableCell align="right"><strong>Quantity</strong></TableCell>
                        <TableCell align="right"><strong>Unit Price</strong></TableCell>
                        <TableCell align="right"><strong>Total</strong></TableCell>
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {selectedItems.map((item, index) => (
                        <TableRow key={item.id || index}>
                          <TableCell>{item.serviceName || "—"}</TableCell>
                          <TableCell align="right">
                            {item.quantity || 0}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(item.unitPrice)}
                          </TableCell>
                          <TableCell align="right">
                            {formatCurrency(item.lineTotal)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Typography color="text.secondary">
                  No service items recorded.
                </Typography>
              )}

              <Box display="flex" justifyContent="flex-end" mt={3}>
                <Typography variant="h6" fontWeight={700}>
                  Total: {formatCurrency(selectedJobCard.totalAmount)}
                </Typography>
              </Box>
            </Box>
          ) : null}
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDetails}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ServiceHistory;

