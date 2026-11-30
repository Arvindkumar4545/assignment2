import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../services/api.js";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/orders/my-orders").then(({ data }) => setOrders(data.orders)).catch((reason) => setError(getErrorMessage(reason)));
  }, []);

  return <section>
    <div className="page-heading"><div><p className="eyebrow">ORDER HISTORY</p><h1>My orders</h1></div></div>
    {error && <p className="notice notice-error">{error}</p>}
    {orders.length ? <div className="order-list">{orders.map((order) => <article className="panel order-card" key={order._id}>
      <div className="order-top"><div><p className="eyebrow">ORDER #{order._id.slice(-8).toUpperCase()}</p><span className="muted">{new Date(order.createdAt).toLocaleDateString()}</span></div><span className={`status-pill status-${order.status.toLowerCase()}`}>{order.status}</span></div>
      <div className="order-items">{order.items.map((item) => <div className="order-item" key={`${item.product}-${item.productName}`}><span>{item.productName} <span className="muted">× {item.quantity}</span></span><strong>${item.subtotal.toFixed(2)}</strong></div>)}</div>
      <div className="order-total"><span>Total</span><strong>${order.totalAmount.toFixed(2)}</strong></div>
    </article>)}</div> :
      !error && <div className="empty-state"><span className="empty-icon">↗</span><h2>No orders just yet</h2><p>Your placed orders will show up here.</p></div>}
  </section>;
}
