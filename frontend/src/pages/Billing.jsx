import { useEffect, useState } from "react";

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
  Divider,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import {
  getInvoices,
  getInvoiceById,
  recordPayment,
} from "../api/invoiceApi";

import InvoicePrint from "../components/InvoicePrint";

// Temporary garage ID; this will become dynamic with multi-garage support.
const GARAGE_ID = 1;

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

const getStatusColor = (status) => {
  switch (status) {
    case "PAID":
      return "success";
    case "PARTIALLY_PAID":
      return "warning";
    case "UNPAID":
      return "error";
    default:
      return "default";
  }
};

const getStatusLabel = (status) =>
  (status || "UNKNOWN").replaceAll("_", " ");

const Billing = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [transactionReference, setTransactionReference] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  const loadInvoices = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getInvoices(GARAGE_ID);
      const invoiceList = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
          ? response.data
          : [];

      setInvoices(invoiceList);
    } catch (err) {
      console.error("Invoice loading error:", err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleViewInvoice = async (id) => {
    try {
      setError("");
      setSelectedInvoice(null);
      setDetailsLoading(true);
      setDetailsOpen(true);

      const response = await getInvoiceById(id);
      setSelectedInvoice(response?.data || response);
    } catch (err) {
      console.error("Invoice details error:", err);
      setError(getErrorMessage(err));
      setDetailsOpen(false);
    } finally {
      setDetailsLoading(false);
    }
  };

  const openPaymentDialog = () => {
    setPaymentAmount(
      String(Number(selectedInvoice?.balanceAmount || 0).toFixed(2))
    );
    setPaymentMethod("CASH");
    setTransactionReference("");
    setPaymentNotes("");
    setPaymentError("");
    setPaymentOpen(true);
  };

  const handleRecordPayment = async () => {
    const amount = Number(paymentAmount);
    const balance = Number(selectedInvoice?.balanceAmount || 0);

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Enter a valid payment amount greater than zero.");
      return;
    }

    if (amount > balance) {
      setPaymentError(
        `Payment cannot exceed the outstanding balance of ${formatCurrency(balance)}.`
      );
      return;
    }

    try {
      setPaymentLoading(true);
      setPaymentError("");
      setError("");
      setSuccess("");

      const response = await recordPayment(selectedInvoice.id, {
        amount,
        paymentMethod,
        transactionReference: transactionReference.trim() || null,
        notes: paymentNotes.trim() || null,
      });

      const updatedInvoice = response?.data || response;
      setSelectedInvoice(updatedInvoice);
      setPaymentOpen(false);
      setSuccess("Payment recorded successfully.");

      await loadInvoices();
    } catch (err) {
      console.error("Payment recording error:", err);
      setPaymentError(getErrorMessage(err));
    } finally {
      setPaymentLoading(false);
    }
  };

  const handlePrintInvoice = () => {
    if (!selectedInvoice || detailsLoading) return;
    window.print();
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
          flexWrap: "wrap",
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight="600">
            Billing & Invoices
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Manage invoices, customer payments and outstanding balances
          </Typography>
        </Box>

        <Button variant="outlined" onClick={loadInvoices} disabled={loading}>
          Refresh
        </Button>
      </Box>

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

      {/* INVOICE SUMMARY */}
      {!loading && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: 2,
            mb: 3,
          }}
        >
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Total Invoices
            </Typography>
            <Typography variant="h5" fontWeight="700">
              {invoices.length}
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Total Billed
            </Typography>
            <Typography variant="h5" fontWeight="700">
              {formatCurrency(
                invoices.reduce(
                  (total, invoice) =>
                    total + Number(invoice.totalAmount || 0),
                  0
                )
              )}
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Outstanding
            </Typography>
            <Typography variant="h5" fontWeight="700" color="error.main">
              {formatCurrency(
                invoices.reduce(
                  (total, invoice) =>
                    total + Number(invoice.balanceAmount || 0),
                  0
                )
              )}
            </Typography>
          </Paper>
        </Box>
      )}

      {/* INVOICE LIST */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
          <CircularProgress />
        </Box>
      ) : invoices.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
          <Typography variant="h6">No Invoices Found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Invoices generated from completed Job Cards will appear here.
          </Typography>
        </Paper>
      ) : (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {invoices.map((invoice) => (
            <Paper key={invoice.id} variant="outlined" sx={{ p: 2.5 }}>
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
                    {invoice.invoiceNumber}
                  </Typography>
                  <Typography sx={{ mt: 0.5 }}>
                    {invoice.customerName || "Unknown Customer"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Job Card: {invoice.jobCardNumber || "—"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Invoice Date: {invoice.invoiceDate || "—"}
                  </Typography>
                </Box>

                <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
                  <Typography variant="h6" fontWeight="700">
                    {formatCurrency(invoice.totalAmount)}
                  </Typography>
                  <Chip
                    label={getStatusLabel(invoice.status)}
                    color={getStatusColor(invoice.status)}
                    size="small"
                    sx={{ mt: 1 }}
                  />
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  flexWrap: "wrap",
                }}
              >
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Amount Paid
                  </Typography>
                  <Typography fontWeight="600">
                    {formatCurrency(invoice.amountPaid)}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Balance Due
                  </Typography>
                  <Typography fontWeight="700" color="error.main">
                    {formatCurrency(invoice.balanceAmount)}
                  </Typography>
                </Box>

                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => handleViewInvoice(invoice.id)}
                >
                  View Details
                </Button>
              </Box>
            </Paper>
          ))}
        </Box>
      )}

      {/* INVOICE DETAILS */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Invoice Details</DialogTitle>

        <DialogContent dividers>
          {detailsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
              <CircularProgress />
            </Box>
          ) : selectedInvoice ? (
            <>
              {/* INVOICE HEADER */}
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 2,
                  flexWrap: "wrap",
                  mb: 2,
                }}
              >
                <Box>
                  <Typography variant="h6" fontWeight="700">
                    {selectedInvoice.invoiceNumber}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Invoice Date: {selectedInvoice.invoiceDate || "—"}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Due Date: {selectedInvoice.dueDate || "—"}
                  </Typography>
                </Box>

                <Chip
                  label={getStatusLabel(selectedInvoice.status)}
                  color={getStatusColor(selectedInvoice.status)}
                />
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* GARAGE BRANDING */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 2,
                  mb: 2,
                }}
              >
                {selectedInvoice.garageLogoUrl && (
                  <Box
                    component="img"
                    src={selectedInvoice.garageLogoUrl}
                    alt={selectedInvoice.garageName || "Garage logo"}
                    sx={{
                      width: 80,
                      height: 80,
                      objectFit: "contain",
                    }}
                  />
                )}

                <Box>
                  <Typography variant="h5" fontWeight="700">
                    {selectedInvoice.garageName || "Garage"}
                  </Typography>

                  {selectedInvoice.garagePhone && (
                    <Typography variant="body2">
                      Phone: {selectedInvoice.garagePhone}
                    </Typography>
                  )}

                  {selectedInvoice.garageEmail && (
                    <Typography variant="body2">
                      Email: {selectedInvoice.garageEmail}
                    </Typography>
                  )}

                  {selectedInvoice.garageAddress && (
                    <Typography variant="body2">
                      Address: {selectedInvoice.garageAddress}
                    </Typography>
                  )}

                  {selectedInvoice.garageGstin && (
                    <Typography variant="body2">
                      GSTIN: {selectedInvoice.garageGstin}
                    </Typography>
                  )}
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* CUSTOMER DETAILS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Customer Details
              </Typography>
              <Typography>
                Name: {selectedInvoice.customerName || "—"}
              </Typography>
              <Typography>
                Phone: {selectedInvoice.customerPhone || "—"}
              </Typography>
              <Typography>
                Email: {selectedInvoice.customerEmail || "—"}
              </Typography>
              <Typography>
                Address: {selectedInvoice.customerAddress || "—"}
              </Typography>
              <Typography sx={{ mt: 1 }}>
                Job Card: {selectedInvoice.jobCardNumber || "—"}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {/* VEHICLE DETAILS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Vehicle Details
              </Typography>
              <Typography>
                Registration: {selectedInvoice.vehicleNumber || "—"}
              </Typography>
              <Typography>
                Model: {selectedInvoice.vehicleModel || "—"}
              </Typography>
              <Typography>
                Type: {selectedInvoice.vehicleType || "—"}
              </Typography>

              <Divider sx={{ my: 2 }} />

              {/* INVOICE ITEMS */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Invoice Items
              </Typography>

              {selectedInvoice.items?.length > 0 ? (
                selectedInvoice.items.map((item) => (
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
                  No invoice items found.
                </Typography>
              )}

              {/* AMOUNT SUMMARY */}
              <Box sx={{ mt: 2 }}>
                {[
                  ["Subtotal", selectedInvoice.subtotal],
                  ["Discount", selectedInvoice.discountAmount],
                  [
                    `Tax (${selectedInvoice.taxPercentage || 0}%)`,
                    selectedInvoice.taxAmount,
                  ],
                  ["Total Amount", selectedInvoice.totalAmount],
                  ["Amount Paid", selectedInvoice.amountPaid],
                  ["Balance Due", selectedInvoice.balanceAmount],
                ].map(([label, amount]) => (
                  <Box
                    key={label}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      py: 0.5,
                    }}
                  >
                    <Typography
                      fontWeight={
                        label === "Total Amount" || label === "Balance Due"
                          ? "700"
                          : "400"
                      }
                    >
                      {label}
                    </Typography>
                    <Typography
                      fontWeight={
                        label === "Total Amount" || label === "Balance Due"
                          ? "700"
                          : "400"
                      }
                      color={
                        label === "Amount Paid"
                          ? "success.main"
                          : label === "Balance Due"
                            ? "error.main"
                            : "text.primary"
                      }
                    >
                      {formatCurrency(amount)}
                    </Typography>
                  </Box>
                ))}
              </Box>

              {Number(selectedInvoice.balanceAmount) > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Button
                    variant="contained"
                    onClick={openPaymentDialog}
                    disabled={paymentLoading}
                  >
                    Record Payment
                  </Button>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              {/* PAYMENT HISTORY */}
              <Typography fontWeight="700" sx={{ mb: 1 }}>
                Payment History
              </Typography>

              {selectedInvoice.payments?.length > 0 ? (
                selectedInvoice.payments.map((payment) => (
                  <Box
                    key={payment.id}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 2,
                      py: 1,
                      borderBottom: "1px solid #eeeeee",
                    }}
                  >
                    <Box>
                      <Typography fontWeight="600">
                        {payment.paymentMethod}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {payment.paymentDate
                          ? new Date(payment.paymentDate).toLocaleString("en-IN")
                          : "—"}
                      </Typography>
                      {payment.transactionReference && (
                        <Typography variant="caption" color="text.secondary">
                          Ref: {payment.transactionReference}
                        </Typography>
                      )}
                      {payment.notes && (
                        <Typography variant="caption" display="block">
                          {payment.notes}
                        </Typography>
                      )}
                    </Box>
                    <Typography fontWeight="700">
                      {formatCurrency(payment.amount)}
                    </Typography>
                  </Box>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No payments recorded yet.
                </Typography>
              )}

              {/* INVOICE NOTES */}
              {selectedInvoice.notes && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography fontWeight="700">Notes</Typography>
                  <Typography variant="body2">
                    {selectedInvoice.notes}
                  </Typography>
                </>
              )}

              {/* GARAGE INVOICE FOOTER */}
              {selectedInvoice.garageInvoiceFooter && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    textAlign="center"
                  >
                    {selectedInvoice.garageInvoiceFooter}
                  </Typography>
                </>
              )}
            </>
          ) : (
            <Typography>No invoice details available.</Typography>
          )}

          {/* PRINT-ONLY INVOICE */}
          {selectedInvoice && (
            <InvoicePrint invoice={selectedInvoice} />
          )}
        </DialogContent>

        <DialogActions>
          <Button
            variant="contained"
            onClick={handlePrintInvoice}
            disabled={!selectedInvoice || detailsLoading}
          >
            Print Invoice
          </Button>

          <Button onClick={() => setDetailsOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* RECORD PAYMENT DIALOG */}
      <Dialog
        open={paymentOpen}
        onClose={() => !paymentLoading && setPaymentOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Record Customer Payment</DialogTitle>

        <DialogContent>
          {selectedInvoice && (
            <Box sx={{ mb: 2, mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Invoice: {selectedInvoice.invoiceNumber}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Outstanding balance
              </Typography>
              <Typography variant="h5" fontWeight="700" color="error.main">
                {formatCurrency(selectedInvoice.balanceAmount)}
              </Typography>
            </Box>
          )}

          {paymentError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {paymentError}
            </Alert>
          )}

          <TextField
            fullWidth
            required
            type="number"
            label="Payment Amount (₹)"
            value={paymentAmount}
            onChange={(event) => setPaymentAmount(event.target.value)}
            inputProps={{
              min: "0.01",
              max: selectedInvoice?.balanceAmount,
              step: "0.01",
            }}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            select
            required
            label="Payment Method"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
            sx={{ mb: 2 }}
          >
            <MenuItem value="CASH">Cash</MenuItem>
            <MenuItem value="UPI">UPI</MenuItem>
            <MenuItem value="CARD">Card</MenuItem>
            <MenuItem value="BANK_TRANSFER">Bank Transfer</MenuItem>
          </TextField>

          <TextField
            fullWidth
            label="Transaction Reference (Optional)"
            value={transactionReference}
            onChange={(event) => setTransactionReference(event.target.value)}
            inputProps={{ maxLength: 150 }}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Payment Notes (Optional)"
            value={paymentNotes}
            onChange={(event) => setPaymentNotes(event.target.value)}
            inputProps={{ maxLength: 500 }}
          />
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setPaymentOpen(false)}
            disabled={paymentLoading}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleRecordPayment}
            disabled={paymentLoading}
          >
            {paymentLoading ? "Saving..." : "Save Payment"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Billing;
