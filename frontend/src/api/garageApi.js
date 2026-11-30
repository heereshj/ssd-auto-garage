import axiosClient from "./axiosClient";

export const getGarageById = async (garageId) => {
  const response = await axiosClient.get(`/garages/${garageId}`);
  return response.data;
};

export const updateGarage = async (garageId, garageData) => {
  const response = await axiosClient.put(
    `/garages/${garageId}`,
    garageData
  );
  return response.data;
};
