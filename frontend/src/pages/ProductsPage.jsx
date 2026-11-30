import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

function ProductTile({ product }) {
  return <Link className="product-card" to={`/products/${product._id}`}>
    <div className="product-visual">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <span aria-hidden="true">✦</span>}</div>
    <div className="product-card-info"><span className="category-tag">{product.category}</span><h3>{product.name}</h3>
      <div className="product-card-bottom"><strong>${product.price.toFixed(2)}</strong><span>{product.stock > 0 ? `${product.stock} in stock` : "Sold out"}</span></div></div>
  </Link>;
}

export function ProductDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { api.get(`/products/${id}`).then(({ data }) => setProduct(data.product)).catch((reason) => setError(getErrorMessage(reason))); }, [id]);

  async function addItem() {
    if (!user) return navigate("/login");
    try {
      await api.post("/cart", { productId: product._id, quantity });
      setMessage("Added to your cart.");
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  if (error && !product) return <p className="notice notice-error">{error}</p>;
  if (!product) return <p className="muted">Loading product…</p>;
  return <section className="detail-layout">
    <div className="detail-visual">{product.imageUrl ? <img src={product.imageUrl} alt={product.name} /> : <span>✦</span>}</div>
    <div className="detail-copy"><Link className="back-link" to="/products">← Back to shop</Link><p className="eyebrow">{product.category}</p><h1>{product.name}</h1>
      <strong className="detail-price">${product.price.toFixed(2)}</strong><p className="detail-description">{product.description}</p>
      <p className={product.stock ? "stock-available" : "stock-empty"}>{product.stock ? `${product.stock} available` : "Currently out of stock"}</p>
      {user?.role !== "admin" && <div className="detail-actions"><label>Quantity<input type="number" min="1" max={product.stock} value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} /></label>
        <button className="button button-primary" disabled={!product.stock || !Number.isInteger(quantity) || quantity < 1} onClick={addItem}>Add to cart</button></div>}
      {message && <p className="notice notice-success">{message}</p>}{error && <p className="notice notice-error">{error}</p>}
    </div>
  </section>;
}

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({ search: "", category: "", minPrice: "", maxPrice: "" });
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");

  async function loadProducts(event) {
    if (event) event.preventDefault();
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ""));
    try {
      const { data } = await api.get("/products", { params });
      setProducts(data.products);
      setError("");
    } catch (reason) { setError(getErrorMessage(reason)); }
  }

  useEffect(() => {
    api.get("/products").then(({ data }) => {
      setProducts(data.products);
      setCategories([...new Set(data.products.map((product) => product.category))].sort());
    }).catch((reason) => setError(getErrorMessage(reason)));
  }, []);

  function updateFilter(event) { setFilters({ ...filters, [event.target.name]: event.target.value }); }

  return <section>
    <div className="shop-heading"><div><p className="eyebrow">THE EVERYDAY EDIT</p><h1>Find your next favorite.</h1><p className="muted">Thoughtful picks for the things you use every day.</p></div><div className="shop-count">{products.length}<span> products</span></div></div>
    <form className="filter-bar" onSubmit={loadProducts}>
      <label className="search-field">Search<input name="search" placeholder="Try “headphones”" value={filters.search} onChange={updateFilter} /></label>
      <label>Category<select name="category" value={filters.category} onChange={updateFilter}><option value="">All categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label>Min price<input type="number" name="minPrice" min="0" placeholder="$0" value={filters.minPrice} onChange={updateFilter} /></label>
      <label>Max price<input type="number" name="maxPrice" min="0" placeholder="No limit" value={filters.maxPrice} onChange={updateFilter} /></label>
      <button className="button button-dark">Filter</button>
    </form>
    {error && <p className="notice notice-error">{error}</p>}
    {products.length ? <div className="product-grid">{products.map((product) => <ProductTile key={product._id} product={product} />)}</div> :
      <div className="empty-state"><span className="empty-icon">⌕</span><h2>No products found</h2><p>Try a different search or clear the filters.</p></div>}
  </section>;
}
