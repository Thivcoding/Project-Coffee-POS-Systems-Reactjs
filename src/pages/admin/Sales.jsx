import React, { useState, useEffect, useRef } from "react";
import {
  Table,
  Button,
  Row,
  Col,
  Form,
  Spinner,
  Pagination,
  Card,
  Modal,
} from "react-bootstrap";
import dayjs from "dayjs";
import { getSales, deleteSale } from "../../api/saleApi";
import { useReactToPrint } from "react-to-print";
import "../../style/invoice.css";

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const itemsPerPage = 5;
  const printRef = useRef(null);

  // Fetch sales
  const fetchSales = async () => {
    setIsLoading(true);
    try {
      const { data } = await getSales();
      setSales(data);
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // Delete sale
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this sale?")) {
      try {
        await deleteSale(id);
        fetchSales();
      } catch (error) {
        alert(error.response?.data?.message || "Failed to delete sale");
      }
    }
  };

  // Filter sales by search & date
  const filteredSales = sales.filter((s) => {
    const saleDate = dayjs(s.sale_date).format("YYYY-MM-DD");
    const matchesSearch =
      s.sale_id.toString().includes(search.trim()) ||
      s.user?.username?.toLowerCase().includes(search.trim().toLowerCase());
    const inDateRange =
      (!startDate || saleDate >= startDate) &&
      (!endDate || saleDate <= endDate);
    return matchesSearch && inDateRange;
  });

  // Pagination
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSales = filteredSales.slice(indexOfFirst, indexOfLast);

  // Total amount
  const totalAmount = filteredSales.reduce(
    (sum, s) => sum + parseFloat(s.total_amount || 0),
    0
  );

  // Modal handlers
  const handleView = (sale) => {
    setSelectedSale(sale);     
    setShowModal(true);
    console.log("Sale clicked:", sale);
  };

  // useEffect(() => {
  //   if (selectedSale) {
  //     console.log("selectedSale updated:", selectedSale);
  //   }
  // }, [selectedSale]);

  const handleClose = () => {
    setShowModal(false);
    setSelectedSale(null);
  };

  
  // Print
   const handlePrint = useReactToPrint({
      contentRef: printRef,
      documentTitle: "Invoice",
    });

  

  return (
    <div className="container mt-3">
       {/* Fullscreen Loading Overlay */}
             {isLoading && (
                 <div
                   style={{
                     position: "fixed",
                     top: 0,
                     left: 0,
                     width: "100vw",
                     height: "100vh",
                     backgroundColor: "rgba(0, 0, 0, 0.34)",
                     backdropFilter: "blur(4px)",
                     zIndex: 9999,
                     display: "flex",
                     justifyContent: "center",
                     alignItems: "center",
                   }}
                 >
                   <div
                     className="d-flex align-items-center p-4 rounded shadow"
                     style={{ backgroundColor: "white", minWidth: 220 }}
                   >
                     <Spinner
                       animation="border"
                       role="status"
                       style={{ width: 60, height: 60, color: "#0d6efd" }}
                     />
                     <div className="ms-3">
                         <h6 className="fw-bold mb-2 text-dark">Loading...</h6>
                         <p className="text-secondary mb-0" style={{fontSize:"14px"}} >Please wait a moment...</p>
                     </div>
                   </div>
                 </div>
               )}

      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">Sales Management</h3>
        </Col>
      </Row>

      {/* Filters */}
      <Row className="mb-3">
        <Col md={3}>
          <Form.Control
            placeholder="Search by ID or User..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Col>
        <Col md="auto">
          <Button
            onClick={() => {
              setSearch("");
              setStartDate("");
              setEndDate("");
              fetchSales();
            }}
          >
            Reset
          </Button>
        </Col>
      </Row>

      {/* Table */}
      <Card>
        <Card.Body>
          <Table hover responsive>
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Sale ID</th>
                <th>Customer</th>
                <th>Total Items</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentSales.map((s, idx) => (
                <tr key={s.sale_id}>
                  <td>{indexOfFirst + idx + 1}</td>
                  <td>{s.sale_id}</td>
                  <td>{s.user?.username || "-"}</td>
                  <td>{s.details?.reduce((sum, d) => sum + d.quantity, 0)}</td>
                  <td>${parseFloat(s.total_amount || 0).toFixed(2)}</td>
                  <td>{s.status}</td>
                  <td>{dayjs(s.sale_date).format("DD/MM/YYYY HH:mm")}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="primary"
                      className="me-2"
                      onClick={() => handleView(s)}
                    >
                      View
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDelete(s.sale_id)}
                      disabled={s.status === "paid"}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
              {currentSales.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center">
                    No sales found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>

          <Pagination className="justify-content-center">
            {[...Array(totalPages)].map((_, i) => (
              <Pagination.Item
                key={i}
                active={i + 1 === currentPage}
                onClick={() => setCurrentPage(i + 1)}
              >
                {i + 1}
              </Pagination.Item>
            ))}
          </Pagination>

          <div className="text-end fw-bold mt-3">
            Total Amount: ${totalAmount.toFixed(2)}
          </div>
        </Card.Body>
      </Card>

      {/* Modal */}
      <Modal show={showModal} onHide={handleClose} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Sale Invoice</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {selectedSale && (
            <div ref={printRef} className="invoice-container">
              {/* Header */}
              <div className="invoice-header">
                <h2 className="store-name">My POS Coffee Shop</h2>
                <p className="store-address">Phnom Penh, Cambodia</p>
              </div>

              {/* Sale Info */}
              <div className="invoice-info d-flex justify-content-between">
                <div>
                  <p>
                    <strong>Invoice No:</strong> {selectedSale.sale_id}
                  </p>
                  <p>
                    <strong>Date:</strong>{" "}
                    {dayjs(selectedSale.sale_date).format("DD/MM/YYYY HH:mm")}
                  </p>
                </div>
                <div>
                  <p>
                    <strong>Customer:</strong>{" "}
                    {selectedSale.user?.username || "Walk-in"}
                  </p>
                  <p>
                    <strong>Status:</strong> {selectedSale.status}
                  </p>
                </div>
              </div>

              {/* Products Table */}
              <Table hover responsive className="invoice-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.details?.map((item, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>{item.product?.product_name}</td>
                      <td>{item.size?.name || "-"}</td>
                      <td>{item.quantity}</td>
                      <td>${parseFloat(item.price).toFixed(2)}</td>
                      <td>${parseFloat(item.subtotal).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {/* Total & Payment */}
              <div className="invoice-total text-end">
                <h4>Total: ${parseFloat(selectedSale.total_amount).toFixed(2)}</h4>
              </div>

              {selectedSale.payment && (
                <div className="invoice-payment mt-3">
                  <p>
                    <strong>Payment Method:</strong>{" "}
                    {selectedSale.payment.method}
                  </p>
                  <p>
                    <strong>Paid Amount:</strong>{" "}
                    ${parseFloat(selectedSale.payment.paid_amount).toFixed(2)}
                  </p>
                  <p>
                    <strong>Change:</strong>{" "}
                    ${parseFloat(selectedSale.payment.change_amount).toFixed(2)}
                  </p>
                  <p>
                    <strong>Currency:</strong> {selectedSale.payment.currency}
                  </p>
                </div>
              )}

              {/* Footer */}
              <div className="invoice-footer mt-3 text-center">
                <p>Thank you for your purchase ❤️</p>
              </div>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="success"
            onClick={handlePrint}
            disabled={!selectedSale}
          >
            Print Invoice
          </Button>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Sales;