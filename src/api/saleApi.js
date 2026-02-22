import axios from "./axios";

// Admin sales
export const getSales = async () => {
  return await axios.get("/admin/sales");
};

export const deleteSale = async (id) =>{
  return await axios.delete(`/admin/sales/${id}`);
}
export const getReports = async () => {
  return await axios.get("/admin/reports/sales");
};

// Get all cashier sales
export const getCashierSales = async () => {
  return await axios.get("/cashier/sales");
};

// Get single sale by ID
export const getSaleById  = async (id) => {
  return await axios.get(`/cashier/sales/${id}`);
};