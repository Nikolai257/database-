import React, { useState, useEffect } from "react";
import { CheckCircle, XCircle } from "lucide-react";

const BASE_URL = "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api";

const Employee = () => {
  const [orders, setOrders] = useState(() => {
    const stored = localStorage.getItem("orders");
    return stored ? JSON.parse(stored) : [
      { id: 1, client: "Juan Dela Amin",  items: "Shirt x2, Cap x1",        total: 1597, status: "pending",   date: "Nov 23, 2025", employee: "Employee A" },
      { id: 2, client: "Maria Gando",     items: "",                          total: 1299, status: "completed", date: "Nov 23, 2025", employee: "Employee B" },
      { id: 3, client: "Pedro Andrei",    items: "Sneakers x1, Shirt x1",    total: 3098, status: "pending",   date: "Nov 22, 2025", employee: "Employee A" },
    ];
  });

  const [selectedOrder, setSelectedOrder] = useState(null);

  // ── Restock state ──
  const [products, setProducts]       = useState([]);
  const [stockInputs, setStockInputs] = useState({});
  const [restockMsg, setRestockMsg]   = useState({});
  const [loadingStock, setLoadingStock] = useState(false);
  const [activeTab, setActiveTab]     = useState("orders"); // "orders" | "restock"

  useEffect(() => {
    localStorage.setItem("orders", JSON.stringify(orders));
  }, [orders]);

  // Fetch products when restock tab is opened
  useEffect(() => {
    if (activeTab === "restock") fetchProducts();
  }, [activeTab]);

  const fetchProducts = async () => {
    setLoadingStock(true);
    try {
      const res  = await fetch(`${BASE_URL}/products.php`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
        const inputs = {};
        data.products.forEach(p => { inputs[p.id] = p.stock; });
        setStockInputs(inputs);
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoadingStock(false);
    }
  };

  const handleRestock = async (product) => {
    const newStock = parseInt(stockInputs[product.id]);
    if (isNaN(newStock) || newStock < 0) return;

    try {
      const res  = await fetch(`${BASE_URL}/products.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, stock: newStock }),
      });
      const data = await res.json();
      if (data.success) {
        // Update local product list
        setProducts(products.map(p => p.id === product.id ? { ...p, stock: newStock } : p));
        // Also sync to localStorage so the shop page reflects it immediately
        const stored = JSON.parse(localStorage.getItem("products") || "[]");
        const updated = stored.map(p => p.id === product.id ? { ...p, stock: newStock } : p);
        localStorage.setItem("products", JSON.stringify(updated));
        // Show saved message
        setRestockMsg(prev => ({ ...prev, [product.id]: true }));
        setTimeout(() => setRestockMsg(prev => ({ ...prev, [product.id]: false })), 2000);
      }
    } catch (err) {
      console.error("Restock failed:", err);
    }
  };

  const getStockBadge = (stock) => {
    if (stock <= 0) return <span className="badge bg-danger">Out of stock</span>;
    if (stock <= 5) return <span className="badge bg-warning text-dark">Low — {stock} left</span>;
    return <span className="badge bg-success">{stock} in stock</span>;
  };

  // Order status flow: to_pay → to_ship → to_receive → completed
  const STATUS_FLOW = ["to_pay", "to_ship", "to_receive", "completed"];

  // Normalize legacy "pending" status to "to_pay"
  const normalizeStatus = (status) => status === "pending" ? "to_pay" : status;

  const getNextStatus = (current) => {
    current = normalizeStatus(current);
    const idx = STATUS_FLOW.indexOf(current);
    return idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
  };

  const updateStatus = async (id, newStatus) => {
    // Update in DB
    try {
      await fetch(`${BASE_URL}/orders.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateStatus", orderId: id, status: newStatus }),
      });
    } catch (err) { console.error("Status update failed:", err); }
    // Update locally
    const updated = orders.map(o => o.id === id ? { ...o, status: newStatus } : o);
    setOrders(updated);
    localStorage.setItem("orders", JSON.stringify(updated));
    setSelectedOrder(prev => prev ? { ...prev, status: newStatus } : null);
  };

  const getStatusColor = (status) => {
    if (status === "to_pay")     return "warning";
    if (status === "to_ship")    return "primary";
    if (status === "to_receive") return "info";
    if (status === "completed")  return "success";
    if (status === "cancelled")  return "danger";
    return "secondary";
  };

  const getStatusLabel = (status) => {
    if (status === "to_pay")     return "To Pay";
    if (status === "to_ship")    return "To Ship";
    if (status === "to_receive") return "To Receive";
    if (status === "completed")  return "Completed";
    if (status === "cancelled")  return "Cancelled";
    return status;
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("userRole");
    localStorage.removeItem("username");
    localStorage.removeItem("userId");
    window.location.href = "/";
  };

  return (
    <div className="min-vh-100 bg-light" style={{ color: "#000" }}>

      {/* ── Header ── */}
      <header className="bg-white shadow-sm py-3">
        <div className="container d-flex justify-content-between align-items-center" style={{ color: "#000" }}>
          <div className="d-flex align-items-center gap-2">
            <img src="/UNIKO.png" alt="UNIKO" style={{ height: "40px" }} />
            <h2 className="mb-0" style={{ color: "#000" }}>UNIKO</h2>
            <span className="badge bg-dark">Employee</span>
          </div>
          <button className="btn btn-dark" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <div className="container py-4">

        {/* ── Stats ── */}
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h3>{orders.length}</h3>
                <p className="text-muted mb-0">Total Orders</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h3 className="text-warning">{orders.filter(o => o.status === "pending").length}</h3>
                <p className="text-muted mb-0">Pending</p>
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card text-center">
              <div className="card-body">
                <h3 className="text-success">{orders.filter(o => o.status === "completed").length}</h3>
                <p className="text-muted mb-0">Completed</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs ── */}
        <ul className="nav nav-tabs mb-3">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "orders" ? "active" : ""}`}
              onClick={() => setActiveTab("orders")}
            >
              Client Orders
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === "restock" ? "active" : ""}`}
              onClick={() => setActiveTab("restock")}
            >
              Restock Products
            </button>
          </li>
        </ul>

        {/* ── Orders Tab ── */}
        {activeTab === "orders" && (
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Client Orders</h5>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>ID</th>
                      <th>Client</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-4">No orders available</td>
                      </tr>
                    ) : (
                      orders.map((order, index) => (
                        <tr key={`${order.id}-${index}`}>
                          <td>#{order.id}</td>
                          <td>{order.client}</td>
                          <td>{order.items || "N/A"}</td>
                          <td>₱{order.total.toLocaleString()}</td>
                          <td>{order.date}</td>
                          <td>
                            <span className={`badge bg-${getStatusColor(order.status)}`}>
                              {order.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <button className="btn btn-sm btn-outline-primary" onClick={() => setSelectedOrder(order)}>
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── Restock Tab ── */}
        {activeTab === "restock" && (
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">Manage Stock</h5>
            </div>
            <div className="card-body p-0">
              {loadingStock ? (
                <p className="text-center text-muted py-4">Loading products...</p>
              ) : products.length === 0 ? (
                <p className="text-center text-muted py-4">No products found</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Product</th>
                        <th>Price</th>
                        <th>Current Stock</th>
                        <th>New Stock</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(product => (
                        <tr key={product.id}>
                          <td className="fw-semibold">{product.name}</td>
                          <td>₱{parseFloat(product.price).toLocaleString()}</td>
                          <td>{getStockBadge(parseInt(product.stock))}</td>
                          <td style={{ width: "140px" }}>
                            <input
                              type="number"
                              className="form-control form-control-sm"
                              min="0"
                              value={stockInputs[product.id] ?? product.stock}
                              onChange={e => setStockInputs(prev => ({ ...prev, [product.id]: e.target.value }))}
                            />
                          </td>
                          <td>
                            <button
                              className="btn btn-sm btn-dark"
                              onClick={() => handleRestock(product)}
                            >
                              Update
                            </button>
                            {restockMsg[product.id] && (
                              <span className="text-success ms-2" style={{ fontSize: "0.82rem" }}>
                                ✓ Saved
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Order Details Modal ── */}
      {selectedOrder && (
        <>
          <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50" style={{ zIndex: 1040 }} onClick={() => setSelectedOrder(null)} />
          <div className="position-fixed top-50 start-50 translate-middle bg-white rounded shadow p-4" style={{ zIndex: 1050, width: "90%", maxWidth: "500px", color: "#000" }}>
            <div className="d-flex justify-content-between mb-3">
              <h4>Order #{selectedOrder.id}</h4>
              <button className="btn-close" onClick={() => setSelectedOrder(null)} />
            </div>
            <p><strong>Client:</strong> {selectedOrder.client}</p>
            <p><strong>Items:</strong> {selectedOrder.items || "N/A"}</p>
            <p><strong>Total:</strong> ₱{selectedOrder.total.toLocaleString()}</p>
            <p><strong>Date:</strong> {selectedOrder.date}</p>
            <p><strong>Status:</strong> <span className={`badge bg-${getStatusColor(selectedOrder.status)}`}>{getStatusLabel(selectedOrder.status)}</span></p>

            {/* Order tracker */}
            <div className="my-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                {["to_pay","to_ship","to_receive","completed"].map((step, i, arr) => {
                  const idx = arr.indexOf(normalizeStatus(selectedOrder.status));
                  const done = i <= idx;
                  return (
                    <div key={step} className="text-center flex-fill">
                      <div style={{
                        width: 28, height: 28, borderRadius: "50%",
                        background: done ? "#198754" : "#dee2e6",
                        color: done ? "#fff" : "#888",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        margin: "0 auto", fontSize: 13, fontWeight: 600
                      }}>{i + 1}</div>
                      <div style={{ fontSize: "0.65rem", marginTop: 3, color: done ? "#198754" : "#888" }}>
                        {step === "to_pay" ? "To Pay" : step === "to_ship" ? "To Ship" : step === "to_receive" ? "To Receive" : "Completed"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action buttons */}
            {normalizeStatus(selectedOrder.status) !== "completed" && selectedOrder.status !== "cancelled" && (() => {
              const next = getNextStatus(normalizeStatus(selectedOrder.status));
              return (
                <div className="d-flex gap-2 mt-2">
                  {next && (
                    <button className="btn btn-success flex-fill" onClick={() => updateStatus(selectedOrder.id, next)}>
                      <CheckCircle size={16} className="me-1" />
                      Move to {getStatusLabel(next)}
                    </button>
                  )}
                  <button className="btn btn-danger flex-fill" onClick={() => updateStatus(selectedOrder.id, "cancelled")}>
                    <XCircle size={16} className="me-1" /> Cancel
                  </button>
                </div>
              );
            })()}
            <div className="mt-3">
              <button
                className="btn btn-outline-dark w-100"
                onClick={() => window.open(`/invoice?orderId=${selectedOrder.id}`, "_blank")}
              >
                🖨️ Print Invoice
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Employee;