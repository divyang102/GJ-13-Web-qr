import React, { useState, useEffect, useMemo } from 'react';
import { MENU_DATA } from './data/menu';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';

// --- COMPONENTS ---

const AdminDashboard = ({ orders, setOrders, menu, setMenu }) => {
  const [newCategory, setNewCategory] = useState("");
  const [newItem, setNewItem] = useState({ name: "", price: "", icon: "", category: "" });

  const updateStatus = (id, status) => {
    const updated = orders.map(o => o.id === id ? { ...o, status } : o);
    setOrders(updated);
    localStorage.setItem('orders', JSON.stringify(updated));
  };

  const addCategory = () => {
    if (!newCategory) return;
    const updatedMenu = [...menu, { category: newCategory, items: [] }];
    setMenu(updatedMenu);
    localStorage.setItem('menu', JSON.stringify(updatedMenu));
    setNewCategory("");
  };

  const addItem = () => {
    if (!newItem.name || !newItem.price || !newItem.category) return;
    const updatedMenu = menu.map(cat => {
      if (cat.category === newItem.category) {
        return { 
          ...cat, 
          items: [...cat.items, { ...newItem, id: Date.now().toString(), price: Number(newItem.price) }] 
        };
      }
      return cat;
    });
    setMenu(updatedMenu);
    localStorage.setItem('menu', JSON.stringify(updatedMenu));
    setNewItem({ name: "", price: "", icon: "", category: "" });
  };

  const deleteItem = (catIdx, itemIdx) => {
    const updatedMenu = [...menu];
    updatedMenu[catIdx].items.splice(itemIdx, 1);
    setMenu(updatedMenu);
    localStorage.setItem('menu', JSON.stringify(updatedMenu));
  };

  return (
    <div className="admin-container">
      <header className="admin-nav">
        <h1 className="logo">Admin <span className="highlight">Panel</span></h1>
        <div className="admin-status-summary">
          <div className="status-pill"><div className="status-dot" style={{ background: '#ff4d4d' }}></div> Pending</div>
          <div className="status-pill"><div className="status-dot" style={{ background: '#ffc107' }}></div> Preparing</div>
          <div className="status-pill"><div className="status-dot" style={{ background: '#28a745' }}></div> Done</div>
        </div>
      </header>

      <section style={{ marginBottom: '3rem', background: 'var(--card-dark)', padding: '1.5rem', borderRadius: '16px' }}>
        <h3>Manage Menu</h3>
        <div style={{ display: 'flex', gap: '0.5rem', margin: '1rem 0' }}>
          <input 
            type="text" 
            placeholder="New Category Name" 
            value={newCategory} 
            onChange={e => setNewCategory(e.target.value)}
            style={{ flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid #444', background: '#333', color: 'white' }}
          />
          <button onClick={addCategory} className="add-btn" style={{ width: 'auto', padding: '0 1rem' }}>Add Category</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.5rem', marginTop: '1rem' }}>
          <select 
            value={newItem.category} 
            onChange={e => setNewItem({...newItem, category: e.target.value})}
            style={{ padding: '0.5rem', borderRadius: '8px', background: '#333', color: 'white' }}
          >
            <option value="">Select Category</option>
            {menu.map(c => <option key={c.category} value={c.category}>{c.category}</option>)}
          </select>
          <input type="text" placeholder="Item Name" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} style={{ padding: '0.5rem', borderRadius: '8px', background: '#333', color: 'white' }}/>
          <input type="number" placeholder="Price" value={newItem.price} onChange={e => setNewItem({...newItem, price: e.target.value})} style={{ padding: '0.5rem', borderRadius: '8px', background: '#333', color: 'white' }}/>
          <input type="text" placeholder="Emoji (Icon)" value={newItem.icon} onChange={e => setNewItem({...newItem, icon: e.target.value})} style={{ padding: '0.5rem', borderRadius: '8px', background: '#333', color: 'white' }}/>
          <button onClick={addItem} className="place-order-btn" style={{ padding: '0.5rem' }}>Add Item</button>
        </div>
      </section>

      <h2 style={{ margin: '2rem 0' }}>Incoming Orders ({orders.length})</h2>
      <div className="orders-grid">
        {orders.map((order) => (
          <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} key={order.id} className="order-card">
            <div className="order-header">
              <div className="table-no">Table: {order.table} | {order.customerName}</div>
              <div className={`order-status ${order.status}`}>{order.status}</div>
            </div>
            <div className="order-time">{new Date(order.timestamp).toLocaleTimeString()}</div>
            <div className="order-items">
              {order.items.map((i, idx) => (
                <div key={idx} className="order-item-row">
                  <span>{i.qty}x {i.name}</span>
                  <span>₹{i.price * i.qty}</span>
                </div>
              ))}
            </div>
            <div className="total-row"><span>Total</span><span>₹{order.total}</span></div>
            <div className="admin-actions">
              {order.status === 'pending' && <button className="action-btn btn-prepare" onClick={() => updateStatus(order.id, 'preparing')}>Prepare</button>}
              {order.status === 'preparing' && <button className="action-btn btn-done" onClick={() => updateStatus(order.id, 'done')}>Done</button>}
              <button 
                onClick={() => {
                  const filtered = orders.filter(o => o.id !== order.id);
                  setOrders(filtered);
                  localStorage.setItem('orders', JSON.stringify(filtered));
                }}
                className="action-btn"
                style={{ background: '#444' }}
              >
                Clear
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

const CustomerMenu = ({ orders, setOrders, menu }) => {
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [activeCategory, setActiveCategory] = useState(0);

  const [tableNumber, setTableNumber] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const tbl = params.get('table');
    return (tbl && ["1", "2", "3", "4"].includes(tbl)) ? tbl : "1";
  });

  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) return prev.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const changeQty = (id, delta) => {
    setCart(prev => prev.map(i => i.id === id ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0));
  };

  const placeOrder = async () => {
    if (cart.length === 0) return;
    if (!customerName.trim()) {
      alert("Please enter your name to place order");
      return;
    }
    const orderData = {
      id: Date.now().toString(),
      table: tableNumber,
      customerName: customerName,
      items: cart,
      total: totalPrice,
      timestamp: new Date().toISOString(),
      status: 'pending'
    };
    try {
      const updatedOrders = [orderData, ...orders];
      setOrders(updatedOrders);
      localStorage.setItem('orders', JSON.stringify(updatedOrders));
      setCart([]);
      setIsCartOpen(false);
      setShowSuccess(true);
    } catch (err) {
      console.error("Error saving order:", err);
      alert("Failed to place order.");
    }
  };

  return (
    <>
      <header className="header">
        <div className="header-content">
          <h1 className="logo">GJ 13 <span className="highlight">Special</span></h1>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button 
              onClick={() => setIsQRModalOpen(true)}
              style={{ 
                background: 'rgba(255,255,255,0.1)', 
                border: 'none', 
                color: 'white', 
                width: '32px', 
                height: '32px', 
                borderRadius: '50%',
                cursor: 'pointer'
              }}
            >
              <i className="fas fa-qrcode"></i>
            </button>
            <div style={{ position: 'relative' }}>
              <select 
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                style={{
                  background: 'var(--primary-color)',
                  color: 'black',
                  border: 'none',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '20px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  appearance: 'none',
                  textAlign: 'center'
                }}
              >
                <option value="1">Table 1</option>
                <option value="2">Table 2</option>
                <option value="3">Table 3</option>
                <option value="4">Table 4</option>
              </select>
            </div>
          </div>
        </div>
        <nav className="category-nav">
          {menu.map((cat, i) => (
            <a 
              key={i} 
              href={`#cat-${i}`} 
              className={`category-link ${activeCategory === i ? 'active' : ''}`}
              onClick={() => setActiveCategory(i)}
            >
              {cat.category}
            </a>
          ))}
        </nav>
      </header>

      <main className="menu-container">
        {menu.map((cat, i) => (
          <section key={i} id={`cat-${i}`} className="category-section">
            <h2 className="category-title">{cat.category}</h2>
            <div className="menu-items">
              {cat.items.map(item => (
                <div key={item.id} className="menu-item">
                  <div className="item-info">
                    <div className="item-name">{item.icon} {item.name}</div>
                    <div className="item-price">₹{item.price}</div>
                  </div>
                  <button className="add-btn" onClick={() => addToCart(item)}><i className="fas fa-plus"></i></button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>

      <AnimatePresence>
        {totalQty > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="cart-btn" 
            onClick={() => setIsCartOpen(true)}
          >
            <div className="cart-icon-wrapper">
              <i className="fas fa-shopping-basket"></i>
              <span className="cart-count">{totalQty}</span>
            </div>
            <div className="cart-label">View Order</div>
            <div className="cart-total-top">₹{totalPrice}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isCartOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="modal-content"
            >
              <div className="modal-header">
                <h2>Your Order</h2>
                <button className="close-btn" onClick={() => setIsCartOpen(false)}><i className="fas fa-times"></i></button>
              </div>
              <div className="cart-items">
                {cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-info">
                      <div className="item-name">{item.name}</div>
                      <div className="item-price">₹{item.price * item.qty}</div>
                    </div>
                    <div className="cart-controls">
                      <button className="qty-btn" onClick={() => changeQty(item.id, -1)}>-</button>
                      <span>{item.qty}</span>
                      <button className="qty-btn" onClick={() => changeQty(item.id, 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="cart-footer">
                <div style={{ marginBottom: '1rem' }}>
                  <input 
                    type="text" 
                    placeholder="Enter Your Name" 
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    style={{ 
                      width: '100%', 
                      padding: '1rem', 
                      borderRadius: '12px', 
                      background: 'rgba(255,255,255,0.05)', 
                      border: '1px solid #444', 
                      color: 'white',
                      fontSize: '1rem'
                    }}
                  />
                </div>
                <div className="total-row">
                  <span>Total Amount</span>
                  <span className="total-amount">₹{totalPrice}</span>
                </div>
                <button className="place-order-btn" onClick={placeOrder}>
                  Place Order <i className="fas fa-paper-plane"></i>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSuccess && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="success-overlay"
          >
            <motion.div 
              initial={{ scale: 0.8 }} 
              animate={{ scale: 1 }} 
              className="success-card"
            >
              <div className="success-icon"><i className="fas fa-check-circle"></i></div>
              <h2>Order Placed!</h2>
              <p>Your delicious food is being prepared.</p>
              <button className="secondary-btn" onClick={() => setShowSuccess(false)}>Got it</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isQRModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="success-overlay"
            onClick={() => setIsQRModalOpen(false)}
          >
            <motion.div 
              initial={{ scale: 0.8 }} 
              animate={{ scale: 1 }} 
              exit={{ scale: 0.8 }}
              className="success-card"
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-header">
                <h2>Table {tableNumber} QR</h2>
                <button className="close-btn" onClick={() => setIsQRModalOpen(false)}><i className="fas fa-times"></i></button>
              </div>
              <div style={{ background: 'white', padding: '1rem', borderRadius: '12px', display: 'inline-block', marginTop: '1rem' }}>
                <QRCodeSVG value={window.location.href} size={200} />
              </div>
              <p style={{ marginTop: '1.5rem', color: 'var(--text-grey)' }}>Scan this code to join Table {tableNumber}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// --- MAIN APP COMPONENT ---

function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState(MENU_DATA);

  useEffect(() => {
    // Load data from LocalStorage
    const savedOrders = localStorage.getItem('orders');
    if (savedOrders) setOrders(JSON.parse(savedOrders));

    const savedMenu = localStorage.getItem('menu');
    if (savedMenu) setMenu(JSON.parse(savedMenu));

    if (window.location.pathname.includes('admin')) {
      setIsAdmin(true);
    }

    // Live sync across tabs
    const handleStorageChange = (e) => {
      if (e.key === 'orders') setOrders(JSON.parse(e.newValue));
      if (e.key === 'menu') setMenu(JSON.parse(e.newValue));
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <div className="App">
      {isAdmin ? 
        <AdminDashboard orders={orders} setOrders={setOrders} menu={menu} setMenu={setMenu} /> : 
        <CustomerMenu orders={orders} setOrders={setOrders} menu={menu} />}
    </div>
  );
}

export default App;
