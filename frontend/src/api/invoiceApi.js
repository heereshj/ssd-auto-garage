import axiosClient from "./axiosClient";

export const getInvoices = async (garageId) => {
  const response = await axiosClient.get(`/invoices?garageId=${garageId}`);
  return response.data;
};

export const getInvoiceById = async (id) => {
  const response = await axiosClient.get(`/invoices/${id}`);
  return response.data;
};

export const generateInvoice = async (jobCardId, invoiceData = {}) => {
  const response = await axiosClient.post(
    `/invoices/job-card/${jobCardId}`,
    invoiceData
  );
  return response.data;
};

export const recordPayment = async (invoiceId, paymentData) => {
  const response = await axiosClient.post(
    `/invoices/${invoiceId}/payments`,
    paymentData
  );
  return response.data;
};
