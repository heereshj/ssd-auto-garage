
import { useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";

import {
  getGarageById,
  updateGarage,
} from "../api/garageApi";

// Temporary garage ID until multi-garage login is implemented.
const GARAGE_ID = 1;

const initialForm = {
  name: "",
  phone: "",
  email: "",
  address: "",
  gstin: "",
  logoUrl: "",
  invoiceFooter: "",
};

const GarageProfile = () => {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadGarage = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getGarageById(GARAGE_ID);

        if (!response?.success) {
          throw new Error(response?.message || "Unable to load garage profile.");
        }

        const garage = response.data;

        setForm({
          name: garage.name || "",
          phone: garage.phone || "",
          email: garage.email || "",
          address: garage.address || "",
          gstin: garage.gstin || "",
          logoUrl: garage.logoUrl || "",
          invoiceFooter: garage.invoiceFooter || "",
        });
      } catch (err) {
        console.error("Garage profile loading error:", err);
        setError(
          err?.response?.data?.message ||
          err?.message ||
          "Unable to load garage profile."
        );
      } finally {
        setLoading(false);
      }
    };

    loadGarage();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        phone: form.phone,
        email: form.email,
        address: form.address,
        gstin: form.gstin,
        logoUrl: form.logoUrl,
        invoiceFooter: form.invoiceFooter,
      };

      console.log("Saving garage profile:", payload);

      const response = await updateGarage(GARAGE_ID, payload);

      console.log("Garage update response:", response);

      if (!response?.success) {
        throw new Error(
          response?.message || "Garage profile update failed."
        );
      }

      const garage = response.data;

      setForm({
        name: garage.name ?? payload.name,
        phone: garage.phone ?? payload.phone,
        email: garage.email ?? payload.email,
        address: garage.address ?? payload.address,
        gstin: garage.gstin ?? payload.gstin,
        logoUrl: garage.logoUrl ?? payload.logoUrl,
        invoiceFooter: garage.invoiceFooter ?? payload.invoiceFooter,
      });

      setSuccess("Garage profile updated successfully.");
    } catch (err) {
      console.error("Garage profile update error:", err);

      setError(
        err?.response?.data?.message ||
        err?.message ||
        "Unable to update garage profile."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight="600">
          Garage Profile
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Manage your garage information and invoice branding.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 }, maxWidth: 850 }}>
        <Box component="form" onSubmit={handleSave}>
          <Typography variant="h6" fontWeight="600" sx={{ mb: 2 }}>
            Business Information
          </Typography>

          <TextField
            fullWidth
            required
            label="Garage Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            sx={{ mb: 2 }}
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 2,
              mb: 2,
            }}
          >
            <TextField
              fullWidth
              label="Phone Number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
            />

            <TextField
              fullWidth
              type="email"
              label="Email Address"
              name="email"
              value={form.email}
              onChange={handleChange}
            />
          </Box>

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Garage Address"
            name="address"
            value={form.address}
            onChange={handleChange}
            sx={{ mb: 3 }}
          />

          <Typography variant="h6" fontWeight="600" sx={{ mb: 2 }}>
            Invoice Branding
          </Typography>

          <TextField
            fullWidth
            label="GSTIN"
            name="gstin"
            value={form.gstin}
            onChange={handleChange}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Garage Logo URL"
            name="logoUrl"
            value={form.logoUrl}
            onChange={handleChange}
            helperText="Enter a publicly accessible image URL."
            sx={{ mb: 2 }}
          />

          {form.logoUrl && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Logo Preview
              </Typography>

              <Box
                component="img"
                src={form.logoUrl}
                alt="Garage logo preview"
                sx={{
                  width: 120,
                  height: 120,
                  objectFit: "contain",
                  border: "1px solid #eeeeee",
                  borderRadius: 1,
                  p: 1,
                }}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            </Box>
          )}

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Invoice Footer Message"
            name="invoiceFooter"
            value={form.invoiceFooter}
            onChange={handleChange}
            helperText="This message will appear at the bottom of your invoices."
            sx={{ mb: 3 }}
          />

          <Button
            type="submit"
            variant="contained"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Garage Profile"}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default GarageProfile;
