import axios from "./axios";

// Get all sizes
export const getSizes = async () => {
  return await axios.get("/admin/sizes");
};

// Create size
export const createSize = async (data) => {
  return await axios.post("/admin/sizes", data);
};

// Update size
export const updateSize = async (id, data) => {
  return await axios.put(`/admin/sizes/${id}`, data);
};

// Delete size
export const deleteSize = async (id) => {
  return await axios.delete(`/admin/sizes/${id}`);
};
