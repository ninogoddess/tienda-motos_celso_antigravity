import React, { useState, useEffect, useMemo } from 'react';
import { ShoppingCart, Search, X, Plus, Minus, Trash2, ArrowLeft, CheckCircle, PackageSearch, Zap } from 'lucide-react';
import { INITIAL_PRODUCTS } from './data/products';

export default function App() {
  // Global State
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('moto_cart');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Navigation State: 'home', 'detail', 'checkout', 'success'
  const [currentView, setCurrentView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Notification State
  const [notification, setNotification] = useState(null);

  // Persist cart
  useEffect(() => {
    localStorage.setItem('moto_cart', JSON.stringify(cart));
  }, [cart]);

  const showNotification = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // --- Cart Engine ---
  const getProductStock = (id) => products.find(p => p.id === id)?.stock || 0;
  
  const getCartQuantity = (id) => {
    const item = cart.find(c => c.id === id);
    return item ? item.quantity : 0;
  };

  const addToCart = (product, qty = 1) => {
    const stock = getProductStock(product.id);
    const existingQty = getCartQuantity(product.id);
    const newQty = existingQty + qty;

    if (newQty > stock) {
      showNotification(`Solo hay ${stock} unidades disponibles de este producto.`, 'error');
      return false;
    }

    setCart(prev => {
      const existing = prev.find(p => p.id === product.id);
      if (existing) {
        return prev.map(p => p.id === product.id ? { ...p, quantity: newQty } : p);
      }
      return [...prev, { ...product, quantity: qty }];
    });
    
    showNotification('Producto agregado al carrito');
    return true;
  };

  const updateCartQty = (id, newQty) => {
    const stock = getProductStock(id);
    
    if (newQty > stock) {
      showNotification(`Stock máximo alcanzado (${stock})`, 'error');
      return;
    }
    
    if (newQty <= 0) {
      removeFromCart(id);
      return;
    }
    
    setCart(prev => prev.map(p => p.id === id ? { ...p, quantity: newQty } : p));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(p => p.id !== id));
    showNotification('Producto eliminado del carrito');
  };

  const cartTotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  // --- Purchase Engine ---
  const confirmPurchase = () => {
    // Validate stock check right before buying
    const invalidItems = cart.filter(item => getProductStock(item.id) < item.quantity);
    if (invalidItems.length > 0) {
      showNotification('Algún producto en tu carrito se ha quedado sin stock.', 'error');
      return;
    }

    // Deduct stock
    setProducts(prev => prev.map(p => {
      const cartItem = cart.find(c => c.id === p.id);
      if (cartItem) {
        return { ...p, stock: p.stock - cartItem.quantity };
      }
      return p;
    }));

    setCart([]);
    setCurrentView('success');
    window.scrollTo(0, 0);
  };

  // --- Views Engine ---
  const navigate = (view, product = null) => {
    setCurrentView(view);
    setSelectedProduct(product);
    setIsCartOpen(false);
    window.scrollTo(0, 0);
  };

  return (
    <div className="app-layout">
      {/* HEADER */}
      <header className="header glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0 }}>
        <div className="container header-container">
          <div className="logo" style={{ cursor: 'pointer' }} onClick={() => navigate('home')}>
            <Zap color="var(--primary)" size={32} />
            MOTO<span>GEAR</span>
          </div>
          <div className="nav-actions">
            <button className="cart-btn" onClick={() => setIsCartOpen(true)}>
              <ShoppingCart size={24} />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      {/* NOTIFICATION */}
      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.type === 'success' ? <CheckCircle size={20} /> : <X size={20} />}
          {notification.msg}
        </div>
      )}

      {/* CART SIDEBAR */}
      <div className={`cart-overlay ${isCartOpen ? 'open' : ''}`}>
        <div className="cart-sidebar" onClick={e => e.stopPropagation()}>
          <div className="cart-header">
            <h2 className="cart-title">Tu Carrito</h2>
            <button className="close-btn" onClick={() => setIsCartOpen(false)}><X size={24} /></button>
          </div>
          
          <div className="cart-body">
            {cart.length === 0 ? (
              <div className="empty-cart">
                <PackageSearch size={64} style={{ opacity: 0.5 }} />
                <h3>Tu carrito está vacío</h3>
                <p>Explora nuestro catálogo para encontrar el mejor equipo.</p>
                <button className="btn btn-primary" onClick={() => { setIsCartOpen(false); navigate('home'); }}>
                  Ver Catálogo
                </button>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="cart-item">
                  <img src={item.image} alt={item.name} className="cart-item-img" />
                  <div className="cart-item-details">
                    <h4 className="cart-item-title">{item.name}</h4>
                    <div className="cart-item-price">${item.price.toFixed(2)}</div>
                    <div className="cart-item-actions">
                      <div className="mini-qty">
                        <button onClick={() => updateCartQty(item.id, item.quantity - 1)}>-</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.id, item.quantity + 1)}>+</button>
                      </div>
                      <button className="btn btn-danger" style={{ padding: '0.25rem 0.5rem' }} onClick={() => removeFromCart(item.id)}>
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          
          {cart.length > 0 && (
            <div className="cart-footer">
              <div className="cart-total">
                <span>Total:</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', padding: '1rem' }} onClick={() => navigate('checkout')}>
                Continuar al Checkout
              </button>
            </div>
          )}
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <main className="main-content container">
        {currentView === 'home' && <HomeView products={products} onProductClick={(p) => navigate('detail', p)} onAddToCart={(p) => addToCart(p, 1)} />}
        {currentView === 'detail' && <DetailView product={products.find(p => p.id === selectedProduct?.id)} onBack={() => navigate('home')} onAddToCart={addToCart} getCartQuantity={getCartQuantity} />}
        {currentView === 'checkout' && <CheckoutView cart={cart} total={cartTotal} onBack={() => navigate('home')} onConfirm={confirmPurchase} />}
        {currentView === 'success' && <SuccessView onBack={() => navigate('home')} />}
      </main>
    </div>
  );
}

// --- VIEWS COMPONENTS ---

function HomeView({ products, onProductClick, onAddToCart }) {
  const [filter, setFilter] = useState('Todos');
  const [search, setSearch] = useState('');

  const categories = ['Todos', 'Cascos', 'Guantes', 'Chaquetas', 'Frenos'];

  const filteredProducts = products.filter(p => {
    const matchCat = filter === 'Todos' || p.category === filter;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <>
      <section className="hero">
        <h1>Equípate para la ruta</h1>
        <p>Encuentra el mejor equipo y accesorios de alto rendimiento para motociclistas exigentes. Calidad y seguridad en cada viaje.</p>
      </section>

      <div className="filters-bar">
        <div className="category-pills">
          {categories.map(cat => (
            <button key={cat} className={`pill ${filter === cat ? 'active' : ''}`} onClick={() => setFilter(cat)}>
              {cat}
            </button>
          ))}
        </div>
        <div className="search-wrapper">
          <Search className="search-icon" size={20} />
          <input 
            type="text" 
            placeholder="Buscar productos..." 
            className="input-base search-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="product-grid">
        {filteredProducts.map(product => {
          const isOut = product.stock === 0;
          return (
            <div key={product.id} className="product-card glass-panel" onClick={() => onProductClick(product)}>
              <div className="product-image-container">
                <img src={product.image} alt={product.name} className="product-image" loading="lazy" />
                <div className={`stock-badge ${isOut ? 'stock-out' : product.stock < 5 ? 'stock-low' : 'stock-ok'}`}>
                  {isOut ? 'Agotado' : `Stock: ${product.stock}`}
                </div>
              </div>
              <div className="product-info">
                <div className="product-category">{product.category}</div>
                <h3 className="product-name">{product.name}</h3>
                <div className="product-price">${product.price.toFixed(2)}</div>
                <button 
                  className="btn btn-primary" 
                  disabled={isOut}
                  onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                >
                  <ShoppingCart size={18} /> {isOut ? 'Sin Stock' : 'Agregar'}
                </button>
              </div>
            </div>
          );
        })}
        {filteredProducts.length === 0 && (
           <div className="empty-cart" style={{ gridColumn: '1 / -1', marginTop: '3rem' }}>
             <h3>No se encontraron productos</h3>
             <p>Intenta con otros términos de búsqueda.</p>
           </div>
        )}
      </div>
    </>
  );
}

function DetailView({ product, onBack, onAddToCart, getCartQuantity }) {
  const [qty, setQty] = useState(1);
  
  if (!product) return null;

  const isOut = product.stock === 0;
  const inCart = getCartQuantity(product.id);
  const maxAvailable = product.stock - inCart;

  const handleAdd = () => {
    if (onAddToCart(product, qty)) {
      setQty(1); // Reset qty on success
    }
  };

  return (
    <>
      <button className="btn" style={{ marginBottom: '2rem', padding: '0', color: 'var(--text-muted)' }} onClick={onBack}>
        <ArrowLeft size={20} /> Volver al catálogo
      </button>

      <div className="detail-grid">
        <div className="detail-image-wrapper">
          <img src={product.image} alt={product.name} className="detail-image" />
        </div>
        <div className="detail-content">
          <div className="detail-header">
            <div className="product-category" style={{ fontSize: '1rem' }}>{product.category}</div>
            <h1 className="detail-title">{product.name}</h1>
            <div className="detail-price">${product.price.toFixed(2)}</div>
            <div className="detail-stock">
              <span className={`stock-badge ${isOut ? 'stock-out' : product.stock < 5 ? 'stock-low' : 'stock-ok'}`} style={{ position: 'static' }}>
                {isOut ? 'Agotado' : `${product.stock} Disponibles`}
              </span>
              {inCart > 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>({inCart} en carrito)</span>}
            </div>
          </div>
          
          <div className="detail-desc">
            {product.description}
          </div>

          {!isOut && (
            <div className="cart-actions-wrapper">
              <div className="qty-selector">
                <button className="qty-btn" disabled={qty <= 1} onClick={() => setQty(q => q - 1)}><Minus size={18} /></button>
                <span className="qty-value">{qty}</span>
                <button className="qty-btn" disabled={qty >= maxAvailable} onClick={() => setQty(q => q + 1)}><Plus size={18} /></button>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', fontSize: '1.2rem', padding: '1rem' }} disabled={maxAvailable <= 0} onClick={handleAdd}>
                {maxAvailable <= 0 ? 'Stock máximo en carrito' : 'Agregar al Carrito'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function CheckoutView({ cart, total, onBack, onConfirm }) {
  if (cart.length === 0) {
    return (
      <div className="empty-cart">
        <h3>Tu carrito está vacío</h3>
        <button className="btn btn-outline" onClick={onBack}>Volver al catálogo</button>
      </div>
    );
  }

  return (
    <>
      <button className="btn" style={{ marginBottom: '2rem', padding: '0', color: 'var(--text-muted)' }} onClick={onBack}>
        <ArrowLeft size={20} /> Volver al catálogo
      </button>
      <h1 className="page-title">Checkout</h1>
      
      <div className="checkout-grid">
        <div className="checkout-form">
          <div className="checkout-section glass-panel">
            <h3>Datos de Envío</h3>
            <div className="form-group">
              <label>Nombre Completo</label>
              <input type="text" className="input-base" placeholder="Ej. Juan Pérez" />
            </div>
            <div className="form-group">
              <label>Dirección</label>
              <input type="text" className="input-base" placeholder="Av. Principal 123" />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Ciudad</label>
                <input type="text" className="input-base" />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Código Postal</label>
                <input type="text" className="input-base" />
              </div>
            </div>
          </div>
          
          <div className="checkout-section glass-panel">
            <h3>Datos de Pago</h3>
            <div className="form-group">
              <label>Número de Tarjeta (Simulado)</label>
              <input type="text" className="input-base" placeholder="**** **** **** ****" />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Vencimiento</label>
                <input type="text" className="input-base" placeholder="MM/AA" />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>CVV</label>
                <input type="text" className="input-base" placeholder="***" />
              </div>
            </div>
          </div>
        </div>

        <div className="checkout-summary">
          <div className="checkout-section glass-panel" style={{ position: 'sticky', top: '100px' }}>
            <h3>Resumen del Pedido</h3>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '1rem', marginBottom: '1rem' }}>
              {cart.map(item => (
                <div key={item.id} className="summary-item">
                  <span style={{ color: 'var(--text-muted)' }}>{item.quantity}x {item.name}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="summary-item" style={{ fontSize: '1.2rem', fontWeight: 700, margin: '1.5rem 0' }}>
              <span>Total Final</span>
              <span>${total.toFixed(2)}</span>
            </div>
            
            <button className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1.2rem' }} onClick={onConfirm}>
              Confirmar Compra
            </button>
            <button className="btn btn-outline" style={{ width: '100%', marginTop: '1rem' }} onClick={onBack}>
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function SuccessView({ onBack }) {
  return (
    <div className="success-container glass-panel">
      <div className="success-icon">
        <CheckCircle size={40} />
      </div>
      <h1 style={{ marginBottom: '1rem' }}>¡Compra Confirmada!</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
        Tu pedido ha sido procesado con éxito. Hemos descontado el stock de nuestro inventario en tiempo real.
      </p>
      <button className="btn btn-primary" onClick={onBack}>
        Volver al Catálogo
      </button>
    </div>
  );
}
