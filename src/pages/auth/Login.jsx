import React, { useState, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setError("");
  setSuccess("");

  try {
    const loggedUser = await login({ email, password });

    if (loggedUser.role === "admin") {
      setSuccess("Welcome to Admin Dashboard");
      setTimeout(() => navigate("/admin"), 1500);

    } else if (loggedUser.role === "cashier") {
      setSuccess("Welcome to Coffee Shop, Cashier Dashboard");
      setTimeout(() => navigate("/cashier/products"), 1500);

    } else {
      setSuccess("Welcome Customer");
      setTimeout(() => navigate("/"), 1500);
    }

  } catch (err) {
    setError("Login failed");
  } finally {
    setLoading(false);
  }
};


  return (
    <div>
      <h3 className="text-center mb-4 text-light">Login</h3>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label text-light">Email</label>
          <input
            type="email"
            className="form-control"
            placeholder="Enter email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label className="form-label text-light">Password</label>
          <input
            type="password"
            className="form-control"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <button
          type="submit"
          className="btn btn-primary w-100"
          disabled={loading}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="text-center mt-3 text-light">
        Don't have an account? <Link to="/register" className="fw-bolder text-info">Register</Link>
      </p>
    </div>
  );
};

export default Login;
