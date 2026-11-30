import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api.js";

export function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api.get("/products"), api.get("/orders")])
      .then(([productResponse, orderResponse]) => {
        setProducts(productResponse.data.products);
        setOrders(orderResponse.data.orders);
      })
      .catch((reason) => setError(getErrorMessage(reason)));
  }, []);
  const customers = new Set(orders.map((order) => order.user?._id).filter(Boolean)).size;
  const lowStock = products.filter((product) => product.stock < 5);

  return <section>
    <div className="page-heading"><div><p className="eyebrow">STORE OVERVIEW</p><h1>Good morning, admin.</h1><p className="muted">A quick look at how your store is doing.</p></div></div>
    {error && <p className="notice notice-error">{error}</p>}
    <div className="stat-grid"><div className="panel stat-card"><span>Total products</span><strong>{products.length}</strong><span className="stat-icon">▦</span></div><div className="panel stat-card"><span>Total orders</span><strong>{orders.length}</strong><span className="stat-icon">↗</span></div><div className="panel stat-card"><span>Customers with orders</span><strong>{customers}</strong><span className="stat-icon">♡</span></div><div className="panel stat-card"><span>Low inventory</span><strong>{lowStock.length}</strong><span className="stat-icon">!</span></div></div>
    <div className="dashboard-columns"><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">LATEST ACTIVITY</p><h2>Recent orders</h2></div><Link to="/admin/orders" className="text-link">View all →</Link></div>
      {orders.slice(0, 5).map((order) => <div className="compact-row" key={order._id}><div><strong>{order.user?.name || "Customer"}</strong><span>{new Date(order.createdAt).toLocaleDateString()}</span></div><div><strong>${order.totalAmount.toFixed(2)}</strong><span className={`status-pill status-${order.status.toLowerCase()}`}>{order.status}</span></div></div>)}
      {!orders.length && <p className="muted">No orders have been placed yet.</p>}
    </section><section className="panel data-panel"><div className="panel-heading"><div><p className="eyebrow">INVENTORY CHECK</p><h2>Stock to watch</h2></div><Link to="/admin/products" className="text-link">Manage →</Link></div>
      {lowStock.slice(0, 6).map((product) => <div className="compact-row" key={product._id}><div><strong>{product.name}</strong><span>{product.category}</span></div><strong className={product.stock === 0 ? "stock-empty" : "stock-warning"}>{product.stock} left</strong></div>)}
      {!lowStock.length && <p className="muted">Everything has healthy stock levels.</p>}
    </section></div>
    <p className="dashboard-footnote">Customer count reflects customers who have placed at least one order.</p>
  </section>;
}

const emptyProduct = { name: "", description: "", price: "", category: "", stock: "", imageUrl: "" };

export function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function refresh() {
    const { data } = await api.get("/products");
    setProducts(data.products);
  }
  useEffect(() => { refresh().catch((reason) => setError(getErrorMessage(reason))); }, []);

  function edit(product) {
    setEditingId(product._id);
    setForm({ name: product.name, description: product.description, price: product.price, category: product.category, stock: product.stock, imageUrl: product.imageUrl || "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    const details = { ...form, price: Number(form.price), stock: Number(form.stock) };
    try {
      if (editingId) await api.put(`/products/${editingId}`, details);
      else await api.post("/products", details);
      setMessage(editingId ? "Product updated." : "Product created.");
      setEditingId(null);
      setForm(emptyProduct);
      await refresh();
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  async function remove(productId) {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;
    try { await api.delete(`/products/${productId}`); await refresh(); }
    catch (reason) { setError(getErrorMessage(reason)); }
  }

  return <section>
    <div className="page-heading"><div><p className="eyebrow">CATALOG</p><h1>Manage products</h1></div></div>
    {error && <p className="notice notice-error">{error}</p>}{message && <p className="notice notice-success">{message}</p>}
    <form className="panel product-form" onSubmit={save}><div className="panel-heading"><div><p className="eyebrow">{editingId ? "EDIT ITEM" : "NEW ITEM"}</p><h2>{editingId ? "Update product details" : "Add a product"}</h2></div></div>
      <div className="form-grid"><label>Product name<input required minLength="2" maxLength="120" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Category<input required maxLength="80" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
        <label>Price ($)<input required type="number" min="0" step="0.01" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
        <label>Stock<input required type="number" min="0" step="1" value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} /></label>
        <label className="wide-field">Image URL <span className="muted">(optional)</span><input type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
        <label className="wide-field">Description<textarea required maxLength="2000" rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      </div>
      <div className="form-actions"><button className="button button-primary">{editingId ? "Save changes" : "Add product"}</button>{editingId && <button type="button" className="button button-quiet" onClick={() => { setEditingId(null); setForm(emptyProduct); }}>Cancel</button>}</div>
    </form>
    <div className="panel table-panel"><div className="panel-heading"><div><p className="eyebrow">YOUR CATALOG</p><h2>All products <span className="muted">({products.length})</span></h2></div></div>
      <div className="table-scroll"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>
        {products.map((product) => <tr key={product._id}><td><strong>{product.name}</strong></td><td>{product.category}</td><td>${product.price.toFixed(2)}</td><td>{product.stock}</td><td className="table-actions"><button className="text-button" onClick={() => edit(product)}>Edit</button><button className="text-button danger-text" onClick={() => remove(product._id)}>Delete</button></td></tr>)}
      </tbody></table>{products.length === 0 && <p className="muted table-empty">No products yet. Add the first one above.</p>}</div>
    </div>
  </section>;
}

export function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function refresh() {
    const { data } = await api.get("/orders");
    setOrders(data.orders);
  }
  useEffect(() => { refresh().catch((reason) => setError(getErrorMessage(reason))); }, []);

  async function updateStatus(orderId, status) {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setMessage("Order status updated.");
      setError("");
      await refresh();
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  return <section><div className="page-heading"><div><p className="eyebrow">FULFILLMENT</p><h1>Customer orders</h1></div></div>
    {error && <p className="notice notice-error">{error}</p>}{message && <p className="notice notice-success">{message}</p>}
    {orders.length ? <div className="order-list">{orders.map((order) => <article className="panel admin-order" key={order._id}>
      <div className="order-top"><div><p className="eyebrow">ORDER #{order._id.slice(-8).toUpperCase()}</p><strong>{order.user?.name || "Customer"}</strong><span className="muted admin-email">{order.user?.email}</span><span className="muted">{new Date(order.createdAt).toLocaleString()}</span></div>
        <label className="status-select">Status<select value={order.status} onChange={(event) => updateStatus(order._id, event.target.value)}>{["Pending", "Processing", "Shipped", "Delivered"].map((status) => <option key={status}>{status}</option>)}</select></label></div>
      <div className="order-items">{order.items.map((item) => <div className="order-item" key={`${item.product}-${item.productName}`}><span>{item.productName} <span className="muted">× {item.quantity}</span></span><strong>${item.subtotal.toFixed(2)}</strong></div>)}</div>
      <div className="order-total"><span>Total</span><strong>${order.totalAmount.toFixed(2)}</strong></div>
    </article>)}</div> : !error && <div className="empty-state"><h2>No orders to fulfill</h2><p>New customer orders will appear here.</p></div>}
  </section>;
}
