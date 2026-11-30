
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";

import {
  getJobCards,
  getJobCardById,
  createJobCard,
  updateJobCardStatus,
  deleteJobCard,
} from "../api/jobCardApi";

import { getCustomers } from "../api/customerApi";
import { getVehicles } from "../api/vehicleApi";
import { getServices } from "../api/serviceCatalogueApi";
import { getInvoices, generateInvoice } from "../api/invoiceApi";

const emptyForm = {
  customerId: "",
  vehicleId: "",
  serviceDate: "",
  expectedDeliveryDate: "",
  odometerReading: "",
  complaint: "",
  mechanicNotes: "",
  serviceItems: [{ serviceCatalogueId: "", quantity: 1 }],
};

const workflowStages = [
  "OPEN",
  "IN_PROGRESS",
  "COMPLETED",
  "DELIVERED",
];

const allowedTransitions = {
  OPEN: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });

const getErrorMessage = (err) =>
  err?.response?.data?.message ||
  err?.response?.data?.error ||
  "Something went wrong.";

const JobCards = () => {
  const navigate = useNavigate();

  const [generatingInvoiceId, setGeneratingInvoiceId] = useState(null);

  const [jobCards, setJobCards] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [services, setServices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [openDialog, setOpenDialog] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewLoading, setViewLoading] = useState(false);

  const [selectedJobCard, setSelectedJobCard] = useState(null);

  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [jobCardToCancel, setJobCardToCancel] = useState(null);

  const [form, setForm] = useState(emptyForm);

  // Load all required data
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        jobCardResponse,
        customerResponse,
        vehicleResponse,
        serviceResponse,
      ] = await Promise.all([
        getJobCards(),
        getCustomers(),
        getVehicles(),
        getServices(),
      ]);

      setJobCards(getList(jobCardResponse));
      setCustomers(getList(customerResponse));
      setVehicles(getList(vehicleResponse));
      setServices(getList(serviceResponse));
    } catch (err) {
      console.error("Job card loading error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Selected vehicle
  const selectedVehicle = vehicles.find(
    (vehicle) => String(vehicle.id) === String(form.vehicleId)
  );

  // Vehicles belonging to selected customer
  const customerVehicles = vehicles.filter(
    (vehicle) => String(vehicle.customerId) === String(form.customerId)
  );

  // Services applicable to selected vehicle
  const applicableServices = services.filter((service) => {
    if (!service.active || !selectedVehicle) return false;

    return (
      service.vehicleType === "BOTH" ||
      service.vehicleType === selectedVehicle.vehicleType
    );
  });

  // Calculate estimated total
  const estimatedTotal = form.serviceItems.reduce((total, item) => {
    const service = services.find(
      (entry) => String(entry.id) === String(item.serviceCatalogueId)
    );

    return (
      total +
      (service ? Number(service.price) * Number(item.quantity || 0) : 0)
    );
  }, 0);

  // Reset creation form
  const resetForm = () => {
    setForm({
      ...emptyForm,
      serviceItems: [{ serviceCatalogueId: "", quantity: 1 }],
    });
  };

  // Open create dialog
  const handleOpenDialog = () => {
    setError("");
    setSuccess("");
    resetForm();
    setOpenDialog(true);
  };

  // Close create dialog
  const handleCloseDialog = () => {
    if (!saving) {
      setOpenDialog(false);
    }
  };

  // Customer selection
  const handleCustomerChange = (event) => {
    setForm((prev) => ({
      ...prev,
      customerId: event.target.value,
      vehicleId: "",
      serviceItems: [{ serviceCatalogueId: "", quantity: 1 }],
    }));
  };

  // Vehicle selection
  const handleVehicleChange = (event) => {
    setForm((prev) => ({
      ...prev,
      vehicleId: event.target.value,
      serviceItems: [{ serviceCatalogueId: "", quantity: 1 }],
    }));
  };

  // General form fields
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Service item changes
  const handleServiceChange = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      serviceItems: prev.serviceItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  // Add another service
  const addServiceItem = () => {
    setForm((prev) => ({
      ...prev,
      serviceItems: [
        ...prev.serviceItems,
        { serviceCatalogueId: "", quantity: 1 },
      ],
    }));
  };

  // Remove service
  const removeServiceItem = (index) => {
    setForm((prev) => ({
      ...prev,
      serviceItems: prev.serviceItems.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  // Create Job Card
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.customerId) {
      setError("Please select a customer.");
      return;
    }

    if (!form.vehicleId) {
      setError("Please select a vehicle.");
      return;
    }

    if (!selectedVehicle) {
      setError("Selected vehicle could not be found.");
      return;
    }

    if (form.serviceItems.length === 0) {
      setError("Please add at least one service.");
      return;
    }

    const invalidItems = form.serviceItems.some(
      (item) =>
        !item.serviceCatalogueId ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
    );

    if (invalidItems) {
      setError(
        "Please select a service and enter a valid quantity for every item."
      );
      return;
    }

    if (
      form.expectedDeliveryDate &&
      form.serviceDate &&
      form.expectedDeliveryDate < form.serviceDate
    ) {
      setError("Expected delivery date cannot be before service date.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        customerId: Number(form.customerId),
        vehicleId: Number(form.vehicleId),
        serviceDate: form.serviceDate || null,
        expectedDeliveryDate: form.expectedDeliveryDate || null,
        odometerReading: form.odometerReading
          ? Number(form.odometerReading)
          : null,
        complaint: form.complaint.trim() || null,
        mechanicNotes: form.mechanicNotes.trim() || null,
        serviceItems: form.serviceItems.map((item) => ({
          serviceCatalogueId: Number(item.serviceCatalogueId),
          quantity: Number(item.quantity),
        })),
      };

      await createJobCard(payload);

      setSuccess("Job card created successfully.");
      setOpenDialog(false);
      resetForm();

      await loadData();
    } catch (err) {
      console.error("Create job card error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // View full Job Card details
  const handleViewJobCard = async (id) => {
    try {
      setError("");
      setSelectedJobCard(null);
      setViewLoading(true);
      setViewDialogOpen(true);

      const response = await getJobCardById(id);

      setSelectedJobCard(response?.data || response);
    } catch (err) {
      console.error("View job card error:", err);
      setError(getErrorMessage(err));
      setViewDialogOpen(false);
    } finally {
      setViewLoading(false);
    }
  };

  const getStatusLabel = (status) =>
    (status || "OPEN").replaceAll("_", " ");

  // Update status with frontend transition validation
  const handleStatusChange = async (id, status) => {
    const currentJobCard = jobCards.find(
      (item) => Number(item.id) === Number(id)
    );

    if (!currentJobCard) {
      setError("Job Card not found. Please refresh and try again.");
      return false;
    }

    const currentStatus = currentJobCard.status || "OPEN";
    const permittedStatuses = allowedTransitions[currentStatus] || [];

    if (!permittedStatuses.includes(status)) {
      setError(
        `Invalid status transition: ${getStatusLabel(currentStatus)} to ${getStatusLabel(status)}.`
      );
      return false;
    }

    try {
      setError("");
      setSuccess("");
      setUpdatingStatusId(id);

      await updateJobCardStatus(id, status);

      let successMessage = "Job Card status updated successfully.";
      let invoiceErrorMessage = "";

      if (status === "COMPLETED") {
        try {
          const response = await getInvoices(1);
          const invoiceList = getList(response);

          const existingInvoice = invoiceList.find(
            (invoice) => Number(invoice.jobCardId) === Number(id)
          );

          if (!existingInvoice) {
            await generateInvoice(id, {});
            successMessage =
              "Job Card completed and invoice generated successfully.";
          } else {
            successMessage =
              "Job Card completed. An invoice already exists.";
          }
        } catch (invoiceError) {
          console.error("Invoice generation error:", invoiceError);

          invoiceErrorMessage =
            "Job Card was completed, but invoice generation failed: " +
            getErrorMessage(invoiceError);
        }
      } else if (status === "CANCELLED") {
        successMessage = "Job Card cancelled successfully.";
      } else if (status === "IN_PROGRESS") {
        successMessage = "Work started successfully.";
      } else if (status === "DELIVERED") {
        successMessage = "Vehicle marked as delivered successfully.";
      }

      await loadData();

      if (invoiceErrorMessage) {
        setError(invoiceErrorMessage);
      } else {
        setSuccess(successMessage);
      }

      return true;
    } catch (err) {
      console.error("Update status error:", err);
      setError(getErrorMessage(err));
      return false;
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // Open cancellation confirmation
  const handleOpenCancelDialog = (jobCard) => {
    setJobCardToCancel(jobCard);
    setCancelDialogOpen(true);
  };

  // Close cancellation confirmation
  const handleCloseCancelDialog = () => {
    setCancelDialogOpen(false);
    setJobCardToCancel(null);
  };

  // Confirm cancellation
  const handleConfirmCancel = async () => {
    if (!jobCardToCancel) return;

    const cancelled = await handleStatusChange(
      jobCardToCancel.id,
      "CANCELLED"
    );

    if (cancelled) {
      handleCloseCancelDialog();
    }
  };

  // Generate invoice for a completed Job Card
  const handleGenerateInvoice = async (jobCardId) => {
    try {
      setError("");
      setSuccess("");
      setGeneratingInvoiceId(jobCardId);

      const response = await getInvoices(1);
      const invoiceList = getList(response);

      const existingInvoice = invoiceList.find(
        (invoice) => Number(invoice.jobCardId) === Number(jobCardId)
      );

      if (!existingInvoice) {
        await generateInvoice(jobCardId, {});
      }

      navigate("/billing");
    } catch (err) {
      console.error("Generate invoice error:", err);
      setError(getErrorMessage(err));
    } finally {
      setGeneratingInvoiceId(null);
    }
  };

  // Delete Job Card
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this job card?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteJobCard(id);

      setSuccess("Job card deleted successfully.");
      await loadData();
    } catch (err) {
      console.error("Delete job card error:", err);
      setError(getErrorMessage(err));
    }
  };

  // Render workflow for each Job Card
  const renderWorkflow = (jobCard) => {
    const status = jobCard.status || "OPEN";
    const currentIndex = Math.max(workflowStages.indexOf(status), 0);
    const isUpdating = updatingStatusId === jobCard.id;

    return (
      <Box sx={{ minWidth: 260, maxWidth: 380 }}>
        <Typography fontWeight="600" sx={{ mb: 1 }}>
          Job Card Workflow
        </Typography>

        {status === "CANCELLED" ? (
          <Typography color="error" fontWeight="700">
            CANCELLED
          </Typography>
        ) : (
          <>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: 0.75,
                mb: 1.5,
              }}
            >
              {workflowStages.map((stage, index) => {
                const isPast = index < currentIndex;
                const isCurrent = index === currentIndex;

                return (
                  <Box
                    key={stage}
                    sx={{
                      px: 1,
                      py: 0.75,
                      borderRadius: 1,
                      backgroundColor: isCurrent
                        ? "#e3f2fd"
                        : isPast
                          ? "#eeeeee"
                          : "#fafafa",
                      color: isCurrent
                        ? "#1565c0"
                        : isPast
                          ? "#9e9e9e"
                          : "#757575",
                      border: "1px solid",
                      borderColor: isCurrent ? "#90caf9" : "#e0e0e0",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {stage.replace("_", " ")}
                    {isPast ? " ✓" : ""}
                    {isCurrent ? " •" : ""}
                  </Box>
                );
              })}
            </Box>

            {status === "OPEN" && (
              <Button
                variant="contained"
                size="small"
                disabled={isUpdating}
                onClick={() =>
                  handleStatusChange(jobCard.id, "IN_PROGRESS")
                }
              >
                {isUpdating ? "Updating..." : "Start Work"}
              </Button>
            )}

            {status === "IN_PROGRESS" && (
              <Button
                variant="contained"
                color="success"
                size="small"
                disabled={isUpdating}
                onClick={() =>
                  handleStatusChange(jobCard.id, "COMPLETED")
                }
              >
                {isUpdating ? "Updating..." : "Mark Completed"}
              </Button>
            )}

            {status === "COMPLETED" && (
              <Button
                variant="contained"
                color="success"
                size="small"
                disabled={isUpdating}
                onClick={() =>
                  handleStatusChange(jobCard.id, "DELIVERED")
                }
              >
                {isUpdating ? "Updating..." : "Mark Delivered"}
              </Button>
            )}

            {status === "DELIVERED" && (
              <Typography
                variant="body2"
                color="success.main"
                fontWeight="700"
              >
                Vehicle Delivered ✓
              </Typography>
            )}

            {(status === "OPEN" || status === "IN_PROGRESS") && (
              <Button
                variant="outlined"
                color="error"
                size="small"
                sx={{ ml: 1 }}
                disabled={isUpdating}
                onClick={() => handleOpenCancelDialog(jobCard)}
              >
                Cancel Job Card
              </Button>
            )}
          </>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* PAGE HEADER */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight="600">
            Job Cards
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 0.5 }}
          >
            Manage vehicle service jobs and repair work
          </Typography>
        </Box>

        <Button
          variant="contained"
          onClick={handleOpenDialog}
          disabled={customers.length === 0 || vehicles.length === 0}
        >
          + New Job Card
        </Button>
      </Box>

      {/* ALERTS */}
      {(customers.length === 0 || vehicles.length === 0) && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Please create at least one customer and one vehicle before
          creating a job card.
        </Alert>
      )}

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {success && (
        <Alert
          severity="success"
          sx={{ mb: 2 }}
          onClose={() => setSuccess("")}
        >
          {success}
        </Alert>
      )}

      {/* JOB CARD LIST */}
      {loading ? (
        <Typography>Loading job cards...</Typography>
      ) : jobCards.length === 0 ? (
        <Box
          sx={{
            p: 5,
            textAlign: "center",
            border: "1px solid #e0e0e0",
            borderRadius: 2,
          }}
        >
          <Typography variant="h6">No Job Cards Found</Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 1 }}
          >
            Create your first job card to get started.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {jobCards.map((jobCard) => (
            <Box
              key={jobCard.id}
              sx={{
                border: "1px solid #e0e0e0",
                borderRadius: 2,
                p: 2.5,
                backgroundColor: "#fff",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Box sx={{ flex: 1, minWidth: 220 }}>
                  <Typography variant="h6" fontWeight="600">
                    {jobCard.jobCardNumber}
                  </Typography>

                  <Typography sx={{ mt: 0.5 }}>
                    Customer: {jobCard.customer?.name || "Unknown Customer"}
                  </Typography>

                  <Typography color="text.secondary">
                    Vehicle:{" "}
                    {jobCard.vehicle?.vehicleNumber || "Unknown Vehicle"}
                    {" - "}
                    {jobCard.vehicle?.model || ""}
                  </Typography>

                  {jobCard.complaint && (
                    <Typography color="text.secondary" sx={{ mt: 1 }}>
                      Complaint: {jobCard.complaint}
                    </Typography>
                  )}
                </Box>

                {renderWorkflow(jobCard)}
              </Box>

              {/* SERVICE SUMMARY */}
              {jobCard.serviceItems?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Divider sx={{ mb: 1.5 }} />

                  <Typography fontWeight="600" sx={{ mb: 1 }}>
                    Services
                  </Typography>

                  {jobCard.serviceItems.map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 2,
                        mb: 0.75,
                      }}
                    >
                      <Typography variant="body2">
                        {item.serviceName} × {item.quantity}
                      </Typography>

                      <Typography variant="body2" fontWeight="500">
                        {formatCurrency(item.lineTotal)}
                      </Typography>
                    </Box>
                  ))}

                  <Divider sx={{ my: 1.5 }} />

                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body2" fontWeight="600">
                      Total Estimate
                    </Typography>

                    <Typography fontWeight="700">
                      {formatCurrency(jobCard.totalAmount)}
                    </Typography>
                  </Box>
                </Box>
              )}

              {/* CARD ACTIONS */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mt: 2,
                  pt: 2,
                  borderTop: "1px solid #eeeeee",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Typography variant="body2">
                  Status: <strong>{getStatusLabel(jobCard.status)}</strong>
                </Typography>

                <Box sx={{ display: "flex", gap: 1 }}>
                  {(jobCard.status === "COMPLETED" ||
                    jobCard.status === "DELIVERED") && (
                    <Button
                      variant="contained"
                      color="success"
                      size="small"
                      disabled={generatingInvoiceId === jobCard.id}
                      onClick={() => handleGenerateInvoice(jobCard.id)}
                    >
                      {generatingInvoiceId === jobCard.id
                        ? "Processing..."
                        : "Generate Invoice"}
                    </Button>
                  )}

                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => handleViewJobCard(jobCard.id)}
                  >
                    View Details
                  </Button>

                  <Button
                    color="error"
                    size="small"
                    onClick={() => handleDelete(jobCard.id)}
                  >
                    Delete
                  </Button>
                </Box>
              </Box>
            </Box>
          ))}
        </Box>
      )}

      {/* CREATE JOB CARD DIALOG */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Create New Job Card</DialogTitle>

        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Typography fontWeight="600" sx={{ mb: 1 }}>
              Customer and Vehicle
            </Typography>

            <FormControl fullWidth margin="normal" required>
              <InputLabel>Customer</InputLabel>

              <Select
                value={form.customerId}
                label="Customer"
                onChange={handleCustomerChange}
              >
                {customers.map((customer) => (
                  <MenuItem key={customer.id} value={String(customer.id)}>
                    {customer.name} - {customer.phone}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl
              fullWidth
              margin="normal"
              required
              disabled={!form.customerId}
            >
              <InputLabel>Vehicle</InputLabel>

              <Select
                value={form.vehicleId}
                label="Vehicle"
                onChange={handleVehicleChange}
              >
                {customerVehicles.map((vehicle) => (
                  <MenuItem key={vehicle.id} value={String(vehicle.id)}>
                    {vehicle.vehicleNumber} - {vehicle.model}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {form.customerId && customerVehicles.length === 0 && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                No vehicles are registered for this customer.
              </Alert>
            )}

            {selectedVehicle && (
              <Alert severity="info" sx={{ mt: 1 }}>
                Vehicle type detected:{" "}
                <strong>
                  {selectedVehicle.vehicleType.replaceAll("_", " ")}
                </strong>
              </Alert>
            )}

            <Divider sx={{ my: 2 }} />

            <Typography fontWeight="600" sx={{ mb: 1 }}>
              Service Selection
            </Typography>

            {!selectedVehicle ? (
              <Alert severity="info">
                Select a customer and vehicle to view applicable services.
              </Alert>
            ) : applicableServices.length === 0 ? (
              <Alert severity="warning">
                No active services are available for this vehicle type.
                Please add services in the Service Catalogue.
              </Alert>
            ) : (
              <>
                {form.serviceItems.map((item, index) => {
                  const selectedService = services.find(
                    (service) =>
                      String(service.id) === String(item.serviceCatalogueId)
                  );

                  const lineTotal = selectedService
                    ? Number(selectedService.price) *
                      Number(item.quantity || 0)
                    : 0;

                  return (
                    <Box
                      key={index}
                      sx={{
                        display: "flex",
                        gap: 1.5,
                        alignItems: "center",
                        mb: 2,
                        flexWrap: "wrap",
                      }}
                    >
                      <FormControl sx={{ flex: 2, minWidth: 200 }} required>
                        <InputLabel>Service</InputLabel>

                        <Select
                          value={item.serviceCatalogueId}
                          label="Service"
                          onChange={(event) =>
                            handleServiceChange(
                              index,
                              "serviceCatalogueId",
                              event.target.value
                            )
                          }
                        >
                          {applicableServices.map((service) => (
                            <MenuItem
                              key={service.id}
                              value={String(service.id)}
                            >
                              {service.serviceName} -{" "}
                              {formatCurrency(service.price)}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>

                      <TextField
                        label="Quantity"
                        type="number"
                        value={item.quantity}
                        onChange={(event) =>
                          handleServiceChange(
                            index,
                            "quantity",
                            event.target.value
                          )
                        }
                        inputProps={{ min: 1, step: 1 }}
                        sx={{ width: 110 }}
                        required
                      />

                      <Box sx={{ minWidth: 110 }}>
                        <Typography variant="caption" color="text.secondary">
                          Line Total
                        </Typography>

                        <Typography fontWeight="600">
                          {formatCurrency(lineTotal)}
                        </Typography>
                      </Box>

                      <Button
                        color="error"
                        disabled={form.serviceItems.length === 1}
                        onClick={() => removeServiceItem(index)}
                      >
                        Remove
                      </Button>
                    </Box>
                  );
                })}

                <Button
                  variant="outlined"
                  size="small"
                  onClick={addServiceItem}
                >
                  + Add Another Service
                </Button>

                <Box
                  sx={{
                    mt: 2,
                    p: 2,
                    backgroundColor: "action.hover",
                    borderRadius: 2,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography fontWeight="600">
                    Estimated Total
                  </Typography>

                  <Typography variant="h6" fontWeight="700">
                    {formatCurrency(estimatedTotal)}
                  </Typography>
                </Box>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mt: 1 }}
                >
                  Final total is recalculated and validated by the backend.
                </Typography>
              </>
            )}

            <Divider sx={{ my: 2 }} />

            <Typography fontWeight="600" sx={{ mb: 1 }}>
              Service Details
            </Typography>

            <TextField
              fullWidth
              margin="normal"
              label="Service Date"
              type="date"
              name="serviceDate"
              value={form.serviceDate}
              onChange={handleChange}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Expected Delivery Date"
              type="date"
              name="expectedDeliveryDate"
              value={form.expectedDeliveryDate}
              onChange={handleChange}
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Odometer Reading"
              type="number"
              name="odometerReading"
              value={form.odometerReading}
              onChange={handleChange}
              inputProps={{ min: 0 }}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Complaint / Problem"
              name="complaint"
              value={form.complaint}
              onChange={handleChange}
              multiline
              rows={3}
            />

            <TextField
              fullWidth
              margin="normal"
              label="Mechanic Notes"
              name="mechanicNotes"
              value={form.mechanicNotes}
              onChange={handleChange}
              multiline
              rows={3}
            />
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleCloseDialog} disabled={saving}>
              Cancel
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={
                saving ||
                !selectedVehicle ||
                applicableServices.length === 0
              }
            >
              {saving ? "Creating..." : "Create Job Card"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      {/* CANCEL JOB CARD CONFIRMATION */}
      <Dialog
        open={cancelDialogOpen}
        onClose={handleCloseCancelDialog}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Cancel Job Card?</DialogTitle>

        <DialogContent>
          <Typography>
            Are you sure you want to cancel Job Card{" "}
            <strong>{jobCardToCancel?.jobCardNumber}</strong>?
          </Typography>

          <Alert severity="warning" sx={{ mt: 2 }}>
            This action cannot be reversed through the normal workflow.
          </Alert>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseCancelDialog}>
            Keep Job Card
          </Button>

          <Button
            variant="contained"
            color="error"
            disabled={updatingStatusId !== null}
            onClick={handleConfirmCancel}
          >
            Confirm Cancellation
          </Button>
        </DialogActions>
      </Dialog>

      {/* VIEW JOB CARD DETAILS DIALOG */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Job Card Details</DialogTitle>

        <DialogContent dividers>
          {viewLoading ? (
            <Typography>Loading job card details...</Typography>
          ) : selectedJobCard ? (
            <>
              {/* JOB CARD HEADER */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" fontWeight="700">
                  {selectedJobCard.jobCardNumber}
                </Typography>

                <Typography color="text.secondary">
                  Status: {getStatusLabel(selectedJobCard.status)}
                </Typography>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {/* CUSTOMER DETAILS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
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

              <Divider sx={{ my: 2 }} />

              {/* VEHICLE DETAILS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Vehicle Details
              </Typography>

              <Typography>
                Registration:{" "}
                {selectedJobCard.vehicle?.vehicleNumber || "—"}
              </Typography>

              <Typography>
                Model: {selectedJobCard.vehicle?.model || "—"}
              </Typography>

              <Typography>
                Vehicle Type: {selectedJobCard.vehicle?.vehicleType || "—"}
              </Typography>

              <Typography>
                Odometer: {selectedJobCard.odometerReading ?? "—"}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {/* SERVICE INFORMATION */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Service Information
              </Typography>

              <Typography>
                Service Date: {selectedJobCard.serviceDate || "—"}
              </Typography>

              <Typography>
                Expected Delivery:{" "}
                {selectedJobCard.expectedDeliveryDate || "—"}
              </Typography>

              <Typography sx={{ mt: 1 }}>
                Complaint: {selectedJobCard.complaint || "—"}
              </Typography>

              <Typography sx={{ mt: 1 }}>
                Mechanic Notes: {selectedJobCard.mechanicNotes || "—"}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {/* SERVICE ITEMS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Services
              </Typography>

              {selectedJobCard.serviceItems?.length > 0 ? (
                selectedJobCard.serviceItems.map((item) => (
                  <Box
                    key={item.id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 2,
                      py: 1,
                      borderBottom: "1px solid #eeeeee",
                    }}
                  >
                    <Box>
                      <Typography fontWeight="500">
                        {item.serviceName}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {formatCurrency(item.unitPrice)} × {item.quantity}
                      </Typography>
                    </Box>

                    <Typography fontWeight="600">
                      {formatCurrency(item.lineTotal)}
                    </Typography>
                  </Box>
                ))
              ) : (
                <Typography color="text.secondary">
                  No services found.
                </Typography>
              )}

              {/* TOTAL */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  mt: 2,
                  p: 2,
                  borderRadius: 1,
                  backgroundColor: "action.hover",
                }}
              >
                <Typography fontWeight="700">
                  Total Amount
                </Typography>

                <Typography variant="h6" fontWeight="700">
                  {formatCurrency(selectedJobCard.totalAmount)}
                </Typography>
              </Box>
            </>
          ) : (
            <Typography>No Job Card details available.</Typography>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default JobCards;
