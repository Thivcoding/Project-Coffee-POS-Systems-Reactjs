import React, { useState, useEffect } from "react";
import { Table, Button, Card, Spinner, Pagination, Modal, Row, Col, Form } from "react-bootstrap";
import { getSales, deleteSale } from "../../api/saleApi"; // Make sure this API returns the JSON you showed
import dayjs from "dayjs";

const Sales = () => {
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const itemsPerPage = 5;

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

  // Filter by username or sale_id
  const filteredSales = sales.filter(
    (s) =>
      s.sale_id.toString().includes(search) ||
      s.user?.username?.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSales = filteredSales.slice(indexOfFirst, indexOfLast);

  // View sale details
  const handleView = (sale) => {
    setSelectedSale(sale);
    setShowModal(true);
  };
  const handleClose = () => setShowModal(false);

  return (
    <div className="container mt-2">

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

      <Row className="mb-4 align-items-center">
        <Col>
          <h3 className="fw-bold">Sales Management</h3>
        </Col>
      </Row>

      {/* SEARCH */}
      <Row className="mb-3">
        <Col md={4}>
          <Form.Control
            placeholder="Search by sale ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={isLoading}
          />
        </Col>
      </Row>

      <Card className="shadow-sm border-0">
        <Card.Body>
          {!isLoading && (
            <>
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
                  {currentSales.map((s, index) => (
                    <tr key={s.sale_id}>
                      <td>{indexOfFirst + index + 1}</td>
                      <td>{s.sale_id}</td>
                      <td>{s.user?.username}</td>
                      <td>{s.details?.reduce((sum, d) => sum + d.quantity, 0)}</td>
                      <td>{s.total_amount}</td>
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

              {/* Pagination */}
              <Pagination className="justify-content-center">
                {[...Array(totalPages)].map((_, idx) => (
                  <Pagination.Item
                    key={idx}
                    active={idx + 1 === currentPage}
                    onClick={() => setCurrentPage(idx + 1)}
                  >
                    {idx + 1}
                  </Pagination.Item>
                ))}
              </Pagination>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Sale Details Modal */}
      <Modal show={showModal} onHide={handleClose} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Sale Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedSale ? (
            <>
              <p>
                <strong>Sale ID:</strong> {selectedSale.sale_id}
              </p>
              <p>
                <strong>Customer:</strong> {selectedSale.user?.username}
              </p>
              <p>
                <strong>Status:</strong> {selectedSale.status}
              </p>
              <p>
                <strong>Date:</strong> {dayjs(selectedSale.sale_date).format("DD/MM/YYYY HH:mm")}
              </p>

              <Table hover responsive>
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.details?.map((d, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>
                        {d.product?.product_name} ({d.size?.name})
                      </td>
                      <td>{d.quantity}</td>
                      <td>{d.price}</td>
                      <td>{d.subtotal}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              <p className="text-end fw-bold">Total: {selectedSale.total_amount}</p>

              {/* Payment Info */}
              {selectedSale.payment && (
                <div className="mt-3">
                  <p>
                    <strong>Payment Method:</strong> {selectedSale.payment.method}
                  </p>
                  <p>
                    <strong>Paid Amount:</strong> {selectedSale.payment.paid_amount}
                  </p>
                  <p>
                    <strong>Change:</strong> {selectedSale.payment.change_amount}
                  </p>
                  <p>
                    <strong>Currency:</strong> {selectedSale.payment.currency}
                  </p>
                </div>
              )}
            </>
          ) : (
            <p>No data</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Sales;
