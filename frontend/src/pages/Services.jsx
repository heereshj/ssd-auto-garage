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
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";

import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
  getServices,
  createService,
  updateService,
  updateServiceStatus,
} from "../api/serviceCatalogueApi";

const emptyForm = {
  serviceName: "",
  category: "",
  description: "",
  vehicleType: "BOTH",
  price: "",
  durationMinutes: 60,
};

const getErrorMessage = (err) => {
  const data = err.response?.data;

  if (data?.data && typeof data.data === "object") {
    return Object.values(data.data)[0] || data.message;
  }

  return data?.message || data?.error || err.message ||
    "Something went wrong";
};

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadServices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getServices();

      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setServices(list);
    } catch (err) {
      console.error("Load services error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filteredServices = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return services;

    return services.filter((service) =>
      [
        service.serviceName,
        service.category,
        service.vehicleType,
      ].some((value) => value?.toLowerCase().includes(term))
    );
  }, [services, search]);

  const openAddDialog = () => {
    setEditingService(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowDialog(true);
  };

  const openEditDialog = (service) => {
    setEditingService(service);

    setForm({
      serviceName: service.serviceName || "",
      category: service.category || "",
      description: service.description || "",
      vehicleType: service.vehicleType || "BOTH",
      price: service.price ?? "",
      durationMinutes: service.durationMinutes ?? 60,
    });

    setError("");
    setSuccess("");
    setShowDialog(true);
  };

  const closeDialog = () => {
    if (saving) return;
    setShowDialog(false);
    setEditingService(null);
    setForm(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.serviceName.trim() || !form.category.trim()) {
      setError("Service name and category are required");
      return;
    }

    if (form.price === "" || Number(form.price) < 0) {
      setError("Enter a valid service price");
      return;
    }

    if (
      form.durationMinutes === "" ||
      Number(form.durationMinutes) <= 0
    ) {
      setError("Duration must be greater than zero");
      return;
    }

    const payload = {
      serviceName: form.serviceName.trim(),
      category: form.category.trim(),
      description: form.description.trim() || null,
      vehicleType: form.vehicleType,
      price: Number(form.price),
      durationMinutes: Number(form.durationMinutes),
    };

    try {
      setSaving(true);

      if (editingService) {
        await updateService(editingService.id, payload);
        setSuccess("Service updated successfully");
      } else {
        await createService(payload);
        setSuccess("Service created successfully");
      }

      setShowDialog(false);
      setEditingService(null);
      setForm(emptyForm);

      await loadServices();
    } catch (err) {
      console.error("Save service error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (service) => {
    const nextStatus = !service.active;

    const confirmed = window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${service.serviceName}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await updateServiceStatus(service.id, nextStatus);

      setSuccess(
        `Service ${nextStatus ? "activated" : "deactivated"} successfully`
      );

      await loadServices();
    } catch (err) {
      console.error("Update service status error:", err);
      setError(getErrorMessage(err));
    }
  };

  const activeCount = services.filter((service) => service.active).length;

  return (
    <Box sx={{ p: { xs: 1, md: 3 } }}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Service Catalogue
          </Typography>
          <Typography color="text.secondary">
            Manage garage services, pricing and vehicle applicability
          </Typography>
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadServices}
            disabled={loading}
          >
            Refresh
          </Button>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={openAddDialog}
          >
            Add Service
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess("")}>
          {success}
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6}>
          <Paper sx={{ p: 2 }}>
            <Typography color="text.secondary" variant="body2">
              Total Services
            </Typography>
            <Typography variant="h4" fontWeight={700}>
              {services.length}
            </Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} sm={6}>
          <Paper sx={{ p: 2 }}>
            <Typography color="text.secondary" variant="body2">
              Active Services
            </Typography>
            <Typography variant="h4" fontWeight={700} color="success.main">
              {activeCount}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Paper sx={{ p: 2, mb: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by service name, category or vehicle type"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          InputProps={{
            startAdornment: <SearchIcon sx={{ mr: 1, color: "action.active" }} />,
          }}
        />
      </Paper>

      <Paper sx={{ width: "100%", overflow: "hidden" }}>
        <Box sx={{ p: 2 }}>
          <Typography variant="h6" fontWeight={600}>
            Services
          </Typography>
        </Box>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
            <CircularProgress />
          </Box>
        ) : filteredServices.length === 0 ? (
          <Box sx={{ textAlign: "center", p: 5 }}>
            <Typography color="text.secondary">
              {services.length === 0
                ? "No services found. Add your first service."
                : "No matching services found."}
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Service</strong></TableCell>
                  <TableCell><strong>Category</strong></TableCell>
                  <TableCell><strong>Vehicle</strong></TableCell>
                  <TableCell align="right"><strong>Price</strong></TableCell>
                  <TableCell align="right"><strong>Duration</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell align="center"><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredServices.map((service) => (
                  <TableRow key={service.id} hover>
                    <TableCell>
                      <Typography fontWeight={600}>
                        {service.serviceName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {service.description || "-"}
                      </Typography>
                    </TableCell>

                    <TableCell>{service.category}</TableCell>

                    <TableCell>
                      {service.vehicleType?.replaceAll("_", " ")}
                    </TableCell>

                    <TableCell align="right">
                      ₹{Number(service.price).toFixed(2)}
                    </TableCell>

                    <TableCell align="right">
                      {service.durationMinutes} min
                    </TableCell>

                    <TableCell>
                      <Chip
                        size="small"
                        label={service.active ? "Active" : "Inactive"}
                        color={service.active ? "success" : "default"}
                      />
                    </TableCell>

                    <TableCell align="center">
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="center"
                      >
                        <IconButton
                          color="primary"
                          size="small"
                          title="Edit service"
                          onClick={() => openEditDialog(service)}
                        >
                          <EditIcon />
                        </IconButton>

                        <Button
                          size="small"
                          color={service.active ? "error" : "success"}
                          onClick={() => handleStatusChange(service)}
                        >
                          {service.active ? "Deactivate" : "Activate"}
                        </Button>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog
        open={showDialog}
        onClose={closeDialog}
        fullWidth
        maxWidth="sm"
      >
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingService ? "Edit Service" : "Add New Service"}
          </DialogTitle>

          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Service Name"
                name="serviceName"
                value={form.serviceName}
                onChange={handleChange}
                required
                fullWidth
              />

              <TextField
                label="Category"
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Maintenance, Repair, Washing..."
                required
                fullWidth
              />

              <TextField
                label="Description"
                name="description"
                value={form.description}
                onChange={handleChange}
                multiline
                rows={3}
                fullWidth
              />

              <TextField
                select
                label="Vehicle Applicability"
                name="vehicleType"
                value={form.vehicleType}
                onChange={handleChange}
                fullWidth
              >
                <MenuItem value="TWO_WHEELER">Two Wheeler</MenuItem>
                <MenuItem value="FOUR_WHEELER">Four Wheeler</MenuItem>
                <MenuItem value="BOTH">Both</MenuItem>
              </TextField>

              <TextField
                label="Price (₹)"
                name="price"
                type="number"
                value={form.price}
                onChange={handleChange}
                inputProps={{ min: 0, step: "0.01" }}
                required
                fullWidth
              />

              <TextField
                label="Duration (Minutes)"
                name="durationMinutes"
                type="number"
                value={form.durationMinutes}
                onChange={handleChange}
                inputProps={{ min: 1, step: 1 }}
                required
                fullWidth
              />
            </Stack>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button onClick={closeDialog} disabled={saving}>
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingService
                  ? "Update Service"
                  : "Save Service"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}
