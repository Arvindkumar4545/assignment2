import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Layout() {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/products"><span className="brand-mark">M</span> marketway</Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/products">Shop</NavLink>
          {user?.role === "customer" && <><NavLink to="/cart">Cart</NavLink><NavLink to="/orders">My orders</NavLink></>}
          {user?.role === "admin" && <><NavLink to="/admin">Dashboard</NavLink><NavLink to="/admin/products">Products</NavLink><NavLink to="/admin/orders">Orders</NavLink></>}
        </nav>
        <div className="account-nav">
          {user ? <><span className="user-greeting">{user.name}</span><button className="button button-quiet button-small" onClick={signOut}>Sign out</button></> :
            <><Link className="button button-quiet button-small" to="/login">Sign in</Link><Link className="button button-primary button-small" to="/register">Create account</Link></>}
        </div>
      </header>
      <main className="page-wrap"><Outlet /></main>
      <footer className="site-footer"><span>Marketway</span><span>A clear, simple demo store for learning full-stack development.</span></footer>
    </div>
  );
}
