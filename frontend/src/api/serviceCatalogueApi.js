import axiosClient from "./axiosClient";

const GARAGE_ID = 1;

export const getServices = async () => {
  const response = await axiosClient.get(
    `/garages/${GARAGE_ID}/services`
  );
  return response.data;
};

export const createService = async (service) => {
  const response = await axiosClient.post(
    `/garages/${GARAGE_ID}/services`,
    service
  );
  return response.data;
};

export const updateService = async (serviceId, service) => {
  const response = await axiosClient.put(
    `/garages/${GARAGE_ID}/services/${serviceId}`,
    service
  );
  return response.data;
};

export const updateServiceStatus = async (serviceId, active) => {
  const response = await axiosClient.patch(
    `/garages/${GARAGE_ID}/services/${serviceId}/active`,
    null,
    {
      params: { active },
    }
  );
  return response.data;
};
