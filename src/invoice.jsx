import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

const BASE_URL = "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api";

const Invoice = () => {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");

  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    if (!orderId) { setError("No order ID provided."); setLoading(false); return; }

    fetch(`${BASE_URL}/orders.php?orderId=${orderId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) setOrder(data.order);
        else setError("Order not found.");
      })
      .catch(() => setError("Failed to load order."))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) return <div className="text-center py-5">Loading invoice...</div>;
  if (error)   return <div className="text-center py-5 text-danger">{error}</div>;

  const subtotal = order.items.reduce((sum, i) => sum + parseFloat(i.subtotal), 0);

  return (
    <>
      {/* Print styles — hides button when printing */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .invoice-box { box-shadow: none !important; border: none !important; }
        }
      `}</style>

      <div style={{ background: "#f5f5f5", minHeight: "100vh", padding: "2rem", color: "#000" }}>

        {/* Print button */}
        <div className="text-center mb-4 no-print">
          <button
            className="btn btn-dark px-5"
            onClick={() => window.print()}
          >
            🖨️ Print Invoice
          </button>
          <button
            className="btn btn-outline-secondary ms-2 px-4"
            onClick={() => window.close()}
          >
            ✕ Close
          </button>
        </div>

        {/* Invoice box */}
        <div
          className="invoice-box bg-white mx-auto p-5" style={{ color: "#000" }}
          style={{ maxWidth: "720px", boxShadow: "0 2px 16px rgba(0,0,0,0.1)" }}
        >
          {/* Header */}
          <div className="d-flex justify-content-between align-items-start mb-4">
            <div>
              <h2 className="fw-bold mb-0" style={{ letterSpacing: "0.15em" }}>UNIKO</h2>
              <p className="text-muted mb-0" style={{ fontSize: "0.82rem" }}>Fashion & Apparel</p>
            </div>
            <div className="text-end">
              <h5 className="fw-bold mb-1">INVOICE</h5>
              <p className="mb-0" style={{ fontSize: "0.82rem" }}>Order <strong>#{order.id}</strong></p>
              <p className="mb-0 text-muted" style={{ fontSize: "0.82rem" }}>
                {new Date(order.created_at).toLocaleDateString("en-US", {
                  year: "numeric", month: "long", day: "numeric"
                })}
              </p>
            </div>
          </div>

          <hr />

          {/* Bill to */}
          <div className="mb-4">
            <p className="text-muted mb-1" style={{ fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>Bill To</p>
            <p className="fw-semibold mb-0">{order.username}</p>
          </div>

          {/* Items table */}
          <table className="table table-borderless mb-0">
            <thead style={{ borderBottom: "2px solid #000" }}>
              <tr>
                <th style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>Item</th>
                <th className="text-center" style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>Qty</th>
                <th className="text-end" style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>Unit Price</th>
                <th className="text-end" style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i} style={{ borderBottom: "0.5px solid #eee" }}>
                  <td style={{ fontSize: "0.9rem" }}>{item.product_name}</td>
                  <td className="text-center" style={{ fontSize: "0.9rem" }}>{item.quantity}</td>
                  <td className="text-end" style={{ fontSize: "0.9rem" }}>₱{parseFloat(item.product_price).toFixed(2)}</td>
                  <td className="text-end" style={{ fontSize: "0.9rem" }}>₱{parseFloat(item.subtotal).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <hr />

          {/* Totals */}
          <div className="d-flex justify-content-end">
            <table style={{ minWidth: "240px" }}>
              <tbody>
                <tr>
                  <td className="text-muted pe-4" style={{ fontSize: "0.85rem" }}>Subtotal</td>
                  <td className="text-end fw-semibold" style={{ fontSize: "0.85rem" }}>₱{subtotal.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="text-muted pe-4" style={{ fontSize: "0.85rem" }}>Shipping</td>
                  <td className="text-end fw-semibold" style={{ fontSize: "0.85rem" }}>Free</td>
                </tr>
                <tr style={{ borderTop: "2px solid #000" }}>
                  <td className="pe-4 pt-2 fw-bold">Total</td>
                  <td className="text-end pt-2 fw-bold" style={{ fontSize: "1.1rem" }}>₱{parseFloat(order.total).toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <hr className="mt-4" />

          {/* Status + Footer */}
          <div className="d-flex justify-content-between align-items-center mt-3">
            <div>
              <span className="text-muted" style={{ fontSize: "0.78rem" }}>Status: </span>
              <span className={`badge ${
                order.status === "completed" ? "bg-success" :
                order.status === "pending"   ? "bg-warning text-dark" : "bg-danger"
              }`}>
                {order.status.toUpperCase()}
              </span>
            </div>
            <p className="text-muted mb-0" style={{ fontSize: "0.75rem" }}>
              Thank you for shopping with UNIKO.
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default Invoice;