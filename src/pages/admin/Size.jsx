import React, { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Card,
  Spinner,
  Row,
  Col,
  Pagination,
} from "react-bootstrap";
import {
  getSizes,
  createSize,
  updateSize,
  deleteSize,
} from "../../api/sizeApi";

const Sizes = () => {
  const [sizes, setSizes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [formData, setFormData] = useState({ name: "", sort_order: "", id: null });
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Fetch Sizes
  const fetchSizes = async () => {
    setIsLoading(true);
    try {
      const { data } = await getSizes();
      setSizes(data);
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSizes();
  }, []);

  // Search Filter
  const filteredSizes = sizes.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredSizes.length / itemsPerPage);
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSizes = filteredSizes.slice(indexOfFirst, indexOfLast);

  // Show Add Modal
  const handleShowAdd = () => {
    setIsEdit(false);
    setFormData({ name: "", sort_order: "", id: null });
    setShowModal(true);
  };

  // Show Edit Modal
  const handleShowEdit = (size) => {
    setIsEdit(true);
    setFormData({
      id: size.id,
      name: size.name,
      sort_order: size.sort_order,
    });
    setShowModal(true);
  };

  const handleCloseModal = () => setShowModal(false);

  // Form Change
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isEdit) {
        await updateSize(formData.id, formData);
      } else {
        await createSize(formData);
      }

      fetchSizes();
      handleCloseModal();
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Delete
  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this size?")) {
      setIsLoading(true);
      try {
        await deleteSize(id);
        fetchSizes();
      } catch (error) {
        console.error(error.response?.data || error.message);
      } finally {
        setIsLoading(false);
      }
    }
  };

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
          <h3 className="fw-bold">Size Management</h3>
        </Col>
        <Col md="auto">
          <Button onClick={handleShowAdd} disabled={isLoading}>
            + Add Size
          </Button>
        </Col>
      </Row>

      {/* SEARCH */}
      <Row className="mb-3">
        <Col md={4}>
          <Form.Control
            placeholder="Search size..."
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
                    <th>Name</th>
                    <th>Sort Order</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody className="align-middle">
                  {currentSizes.map((s, index) => (
                    <tr key={s.id}>
                      <td>{indexOfFirst + index + 1}</td>
                      <td>{s.name}</td>
                      <td>{s.sort_order || "-"}</td>
                      <td>
                        <Button
                          size="sm"
                          variant="warning"
                          className="me-2"
                          onClick={() => handleShowEdit(s)}
                          disabled={isLoading}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDelete(s.id)}
                          disabled={isLoading}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              <Pagination className="justify-content-center">
                {[...Array(totalPages)].map((_, index) => (
                  <Pagination.Item
                    key={index}
                    active={index + 1 === currentPage}
                    onClick={() => setCurrentPage(index + 1)}
                  >
                    {index + 1}
                  </Pagination.Item>
                ))}
              </Pagination>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Modal */}
      <Modal show={showModal} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>{isEdit ? "Edit Size" : "Add Size"}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Size Name</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Sort Order</Form.Label>
              <Form.Control
                type="number"
                name="sort_order"
                value={formData.sort_order}
                onChange={handleChange}
              />
            </Form.Group>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="secondary" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
};

export default Sizes;
