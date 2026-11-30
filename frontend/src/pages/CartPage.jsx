import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api.js";

export default function CartPage() {
  const [cart, setCart] = useState({ items: [], totalAmount: 0 });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadCart() {
    try {
      const { data } = await api.get("/cart");
      setCart(data.cart);
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }
  useEffect(() => { loadCart(); }, []);

  async function update(productId, quantity) {
    try {
      const { data } = await api.patch(`/cart/${productId}`, { quantity });
      setCart(data.cart);
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  async function remove(productId) {
    try {
      const { data } = await api.delete(`/cart/${productId}`);
      setCart(data.cart);
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  async function checkout() {
    try {
      const { data } = await api.post("/orders");
      setMessage(`Order ${data.order._id.slice(-6)} placed successfully.`);
      await loadCart();
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  async function clearCart() {
    try {
      const { data } = await api.delete("/cart");
      setCart(data.cart);
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  return <section>
    <div className="page-heading"><div><p className="eyebrow">YOUR BAG</p><h1>Shopping cart</h1></div>{cart.items.length > 0 && <button className="button button-quiet" onClick={clearCart}>Clear cart</button>}</div>
    {error && <p className="notice notice-error">{error}</p>}{message && <p className="notice notice-success">{message} <Link to="/orders">View your orders</Link></p>}
    {cart.items.length === 0 ? <div className="empty-state"><span className="empty-icon">◌</span><h2>Your cart is waiting</h2><p>Browse the store and add something you love.</p><Link className="button button-primary" to="/products">Explore products</Link></div> :
      <div className="cart-layout"><div className="panel cart-list">{cart.items.map(({ product, quantity, subtotal }) => <article className="cart-row" key={product._id}>
        <Link className="cart-thumb" to={`/products/${product._id}`}>{product.imageUrl ? <img src={product.imageUrl} alt="" /> : "✦"}</Link>
        <div className="cart-product"><span className="category-tag">{product.category}</span><Link to={`/products/${product._id}`}><h3>{product.name}</h3></Link><span className="muted">${product.price.toFixed(2)} each</span></div>
        <input aria-label={`Quantity for ${product.name}`} className="quantity-input" type="number" min="1" max={product.stock} value={quantity} onChange={(event) => update(product._id, Number(event.target.value))} />
        <strong className="line-total">${subtotal.toFixed(2)}</strong>
        <button className="remove-button" aria-label={`Remove ${product.name}`} onClick={() => remove(product._id)}>×</button>
      </article>)}</div>
      <aside className="panel summary-card"><p className="eyebrow">ORDER SUMMARY</p><div className="summary-line"><span>Items ({cart.items.length})</span><span>${cart.totalAmount.toFixed(2)}</span></div><div className="summary-line"><span>Shipping</span><span className="stock-available">Free</span></div><hr /><div className="summary-line summary-total"><strong>Total</strong><strong>${cart.totalAmount.toFixed(2)}</strong></div><button className="button button-primary button-wide" onClick={checkout}>Place order</button><p className="muted small-copy">Stock is checked again when you place your order.</p></aside></div>}
  </section>;
}
