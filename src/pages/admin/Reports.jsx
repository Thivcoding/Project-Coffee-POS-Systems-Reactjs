import React, { useEffect, useState } from "react";
import { Table, Button, Row, Col, Form, Spinner, Pagination } from "react-bootstrap";
import dayjs from "dayjs";
import { getSales } from "../../api/saleApi";

const Reports = () => {
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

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

  // Filter sales
  const filteredSales = sales.filter((sale) => {
    const saleDate = dayjs(sale.sale_date).format("YYYY-MM-DD");
    const matchesSearch =
      sale.sale_id.toString().includes(search) ||
      sale.user?.name.toLowerCase().includes(search.toLowerCase());
    const inDateRange =
      (!startDate || saleDate >= startDate) &&
      (!endDate || saleDate <= endDate);
    return matchesSearch && inDateRange;
  });

  // Pagination logic
  const indexOfLast = currentPage * rowsPerPage;
  const indexOfFirst = indexOfLast - rowsPerPage;
  const currentSales = filteredSales.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredSales.length / rowsPerPage);

  const totalAmount = filteredSales.reduce((sum, sale) => sum + sale.total_amount, 0);

  return (
    <div className="container mt-4">
      <h2>Sales Reports</h2>

      {/* Filters */}
      <Row className="mb-3">
        <Col md={3}>
          <Form.Control
            type="text"
            placeholder="Search by ID or User..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            placeholder="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            placeholder="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Col>
        <Col md="auto">
          <Button onClick={fetchSales}>Reset</Button>
        </Col>
      </Row>

      {isLoading ? (
        <div className="text-center my-3">
          <Spinner animation="border" role="status" />
        </div>
      ) : (
        <>
          <Table striped bordered hover responsive>
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Invoice ID</th>
                <th>User</th>
                <th>Date</th>
                <th>Total Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {currentSales.map((sale, index) => (
                <tr key={sale.sale_id}>
                  <td>{indexOfFirst + index + 1}</td>
                  <td>{sale.sale_id}</td>
                  <td>{sale.user?.name || "-"}</td>
                  <td>{dayjs(sale.sale_date).format("YYYY-MM-DD HH:mm")}</td>
                  <td>${sale.total_amount.toFixed(2)}</td>
                  <td>{sale.status}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          {/* Pagination */}
          <Pagination className="justify-content-center">
            <Pagination.Prev
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage === 1}
            />
            {[...Array(totalPages)].map((_, i) => (
              <Pagination.Item
                key={i + 1}
                active={i + 1 === currentPage}
                onClick={() => setCurrentPage(i + 1)}
              >
                {i + 1}
              </Pagination.Item>
            ))}
            <Pagination.Next
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage === totalPages}
            />
          </Pagination>

          <div className="mt-3 fw-bold">
            Total Amount: ${totalAmount.toFixed(2)}
          </div>
        </>
      )}
    </div>
  );
};

export default Reports;
