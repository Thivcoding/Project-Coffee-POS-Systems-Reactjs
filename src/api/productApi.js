import axios from "./axios";

export const getProducts = async () => {
  return await axios.get("/admin/products");
};

export const createProduct = async (data) => {
  return await axios.post("/admin/products", data);
};

export const updateProduct = async (id, data) => {
  // If data is FormData (with files), use POST + _method
  if (data instanceof FormData) {
    data.append('_method', 'PUT'); // Laravel uses this to treat POST as PUT
    return await axios.post(`/admin/products/${id}`, data);
  }

  // Otherwise, normal JSON PUT
  return await axios.put(`/admin/products/${id}`, data);
};

export const deleteProduct = async (id) => {
  return await axios.delete(`/admin/products/${id}`);
};

export const getProductsByCashier = async () => {
  return await axios.get("/cashier/products");
};