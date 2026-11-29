import axiosClient from "./axiosClient";

export const getJobCards = async () => {
  const response = await axiosClient.get("/job-cards");
  return response.data;
};

export const getJobCardById = async (id) => {
  const response = await axiosClient.get(`/job-cards/${id}`);
  return response.data;
};

export const createJobCard = async (jobCard) => {
  const response = await axiosClient.post("/job-cards", jobCard);
  return response.data;
};

export const updateJobCardStatus = async (id, status) => {
  const response = await axiosClient.patch(
    `/job-cards/${id}/status?status=${status}`
  );
  return response.data;
};

export const deleteJobCard = async (id) => {
  await axiosClient.delete(`/job-cards/${id}`);
};
