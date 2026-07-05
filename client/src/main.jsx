import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API_URL = "http://localhost:3001/api";

/*
  Personal business rules:
  Rule 6:
  Cannot order the same pizza in the same size more than twice.

  Rule 9:
  If the order has 3 pizzas or more, the server gives 5% discount
  on base pizza prices only.
*/
const PERSONAL_RULES = [6, 9];

function App() {
  const [menu, setMenu] = useState(null);

  const [selectedPizzaId, setSelectedPizzaId] = useState("");
  const [selectedSizeId, setSelectedSizeId] = useState("small");
  const [selectedToppings, setSelectedToppings] = useState([]);

  const [cart, setCart] = useState([]);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const [confirmation, setConfirmation] = useState(null);
  const [trackOrderId, setTrackOrderId] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);

  const [employeeOrders, setEmployeeOrders] = useState([]);
  const [deliveryOrders, setDeliveryOrders] = useState([]);

  const [error, setError] = useState("");

  useEffect(() => {
    fetchMenu();
  }, []);

  async function fetchMenu() {
    try {
      const response = await fetch(`${API_URL}/menu`);
      const data = await response.json();

      setMenu(data);

      if (data.pizzas.length > 0) {
        setSelectedPizzaId(data.pizzas[0].id);
      }
    } catch (err) {
      setError("Could not load menu from server.");
    }
  }

  async function refreshEmployeeOrders() {
    try {
      const newResponse = await fetch(`${API_URL}/orders?status=new`);
      const preparingResponse = await fetch(`${API_URL}/orders?status=preparing`);

      const newOrders = await newResponse.json();
      const preparingOrders = await preparingResponse.json();

      setEmployeeOrders([...newOrders, ...preparingOrders]);
    } catch (err) {
      setError("Could not load employee orders.");
    }
  }

  async function refreshDeliveryOrders() {
    try {
      const response = await fetch(`${API_URL}/orders?status=ready`);
      const data = await response.json();

      setDeliveryOrders(data);
    } catch (err) {
      setError("Could not load delivery orders.");
    }
  }

  function getPizzaById(id) {
    return menu.pizzas.find((pizza) => pizza.id === id);
  }

  function getSizeById(id) {
    return menu.sizes.find((size) => size.id === id);
  }

  function getToppingById(id) {
    return menu.toppings.find((topping) => topping.id === id);
  }

  function toggleTopping(toppingId) {
    setError("");

    setSelectedToppings((prev) => {
      if (prev.includes(toppingId)) {
        return prev.filter((id) => id !== toppingId);
      }

      if (prev.length >= 3) {
        setError("You can choose up to 3 toppings for one pizza.");
        return prev;
      }

      return [...prev, toppingId];
    });
  }

  function countSamePizzaAndSize(pizzaId, sizeId) {
    return cart.filter((item) => item.pizzaId === pizzaId && item.sizeId === sizeId).length;
  }

  function addPizzaToCart() {
    setError("");

    if (!selectedPizzaId || !selectedSizeId) {
      setError("Please choose pizza and size.");
      return;
    }

    if (
      PERSONAL_RULES.includes(6) &&
      countSamePizzaAndSize(selectedPizzaId, selectedSizeId) >= 2
    ) {
      setError("Personal rule: You cannot order the same pizza in the same size more than twice.");
      return;
    }

    const pizza = getPizzaById(selectedPizzaId);
    const size = getSizeById(selectedSizeId);
    const toppings = selectedToppings.map((id) => getToppingById(id));

    const itemTotal =
      pizza.price +
      size.price +
      toppings.reduce((sum, topping) => sum + topping.price, 0);

    const cartItem = {
      localId: Date.now(),
      pizzaId: pizza.id,
      pizzaName: pizza.name,
      sizeId: size.id,
      sizeName: size.name,
      toppingIds: selectedToppings,
      toppings,
      itemTotal: Number(itemTotal.toFixed(2))
    };

    setCart((prev) => [...prev, cartItem]);
    setSelectedToppings([]);
  }

  function removeFromCart(localId) {
    setCart((prev) => prev.filter((item) => item.localId !== localId));
  }

  function getEstimatedTotalBeforeDiscount() {
    return Number(cart.reduce((sum, item) => sum + item.itemTotal, 0).toFixed(2));
  }

  function getEstimatedPizzaBaseSubtotal() {
    return Number(
      cart
        .reduce((sum, item) => {
          const pizza = getPizzaById(item.pizzaId);
          return sum + pizza.price;
        }, 0)
        .toFixed(2)
    );
  }

  function getEstimatedDiscount() {
    if (PERSONAL_RULES.includes(9) && cart.length >= 3) {
      return Number((getEstimatedPizzaBaseSubtotal() * 0.05).toFixed(2));
    }

    return 0;
  }

  function getEstimatedTotalAfterDiscount() {
    return Number(
      (getEstimatedTotalBeforeDiscount() - getEstimatedDiscount()).toFixed(2)
    );
  }

  async function checkout() {
    setError("");
    setConfirmation(null);

    if (!customerName || !phone || !deliveryAddress) {
      setError("Please enter name, phone and delivery address.");
      return;
    }

    if (cart.length === 0) {
      setError("Cart must include at least one pizza.");
      return;
    }

    const orderBody = {
      customerName,
      phone,
      deliveryAddress,
      pizzas: cart.map((item) => ({
        pizzaId: item.pizzaId,
        sizeId: item.sizeId,
        toppingIds: item.toppingIds
      }))
    };

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(orderBody)
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not create order.");
        return;
      }

      setConfirmation(data);
      setCart([]);
      setCustomerName("");
      setPhone("");
      setDeliveryAddress("");

      refreshEmployeeOrders();
      refreshDeliveryOrders();
    } catch (err) {
      setError("Server error while creating order.");
    }
  }

  async function trackOrder() {
    setError("");
    setTrackedOrder(null);

    if (!trackOrderId) {
      setError("Please enter order id.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/orders/${trackOrderId}`);
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Order not found.");
        return;
      }

      setTrackedOrder(data);
    } catch (err) {
      setError("Could not track order.");
    }
  }

  async function updateOrderStatus(orderId, status) {
    setError("");

    try {
      const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not update order status.");
        return;
      }

      refreshEmployeeOrders();
      refreshDeliveryOrders();

      if (trackedOrder && trackedOrder.id === orderId) {
        setTrackedOrder(data);
      }
    } catch (err) {
      setError("Server error while updating status.");
    }
  }

  if (!menu) {
    return <div className="app">Loading menu...</div>;
  }

  return (
    <div className="app">
      <div className="hero">
        <div>
          <div className="hero-badge">Fresh & Hot</div>
          <h1>Pizza Order App</h1>
          <p>Build your pizza, choose toppings, and place your order.</p>
        </div>

        <div className="pizza-illustration">🍕</div>
      </div>

      {error && <div className="error">{error}</div>}

      <section data-testid="menu-list">
        <h2>Menu</h2>

        <div className="menu-boxes">
          <div>
            <h3>Pizzas</h3>
            {menu.pizzas.map((pizza) => (
              <p key={pizza.id}>
                {pizza.name} | ₪{pizza.price}
              </p>
            ))}
          </div>

          <div>
            <h3>Sizes</h3>
            {menu.sizes.map((size) => (
              <p key={size.id}>
                {size.name} | ₪{size.price}
              </p>
            ))}
          </div>

          <div>
            <h3>Toppings</h3>
            {menu.toppings.map((topping) => (
              <p key={topping.id}>
                {topping.name} | ₪{topping.price}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2>Customer Screen</h2>

        <label>Choose Pizza</label>
        <select
          value={selectedPizzaId}
          onChange={(event) => setSelectedPizzaId(event.target.value)}
        >
          {menu.pizzas.map((pizza) => (
            <option key={pizza.id} value={pizza.id}>
              {pizza.name} - ₪{pizza.price}
            </option>
          ))}
        </select>

        <label>Choose Size</label>
        <select
          value={selectedSizeId}
          onChange={(event) => setSelectedSizeId(event.target.value)}
        >
          {menu.sizes.map((size) => (
            <option key={size.id} value={size.id}>
              {size.name} - ₪{size.price}
            </option>
          ))}
        </select>

        <h3>Toppings</h3>

        <div className="toppings-list">
          {menu.toppings.map((topping) => (
            <label className="topping-item" key={topping.id}>
              <input
                type="checkbox"
                checked={selectedToppings.includes(topping.id)}
                onChange={() => toggleTopping(topping.id)}
              />
              {topping.name} + ₪{topping.price}
            </label>
          ))}
        </div>

        <button onClick={addPizzaToCart}>Add Pizza to Cart</button>
      </section>

      <section data-testid="cart">
        <h2>Cart</h2>

        {cart.length === 0 && <p>Your cart is empty.</p>}

        {cart.map((item) => (
          <div className="cart-item" key={item.localId}>
            <strong>
              {item.pizzaName} - {item.sizeName}
            </strong>

            <p>
              Toppings:{" "}
              {item.toppings.length > 0
                ? item.toppings.map((topping) => topping.name).join(", ")
                : "None"}
            </p>

            <p>Item total: ₪{item.itemTotal}</p>

            <button onClick={() => removeFromCart(item.localId)}>Remove</button>
          </div>
        ))}
      </section>

      <section data-testid="order-summary-panel">
        <h2>Order Summary</h2>

        <p>Estimated total before discount: ₪{getEstimatedTotalBeforeDiscount()}</p>

        {PERSONAL_RULES.includes(9) && cart.length >= 3 && (
          <div className="discount-box">
            <p>Personal rule: 5% discount on base pizza prices only.</p>
            <p>Pizza base subtotal only: ₪{getEstimatedPizzaBaseSubtotal()}</p>
            <p>Estimated discount: ₪{getEstimatedDiscount()}</p>
            <p>Estimated total after discount: ₪{getEstimatedTotalAfterDiscount()}</p>
          </div>
        )}

        <label>Customer Name</label>
        <input
          value={customerName}
          onChange={(event) => setCustomerName(event.target.value)}
          placeholder="Enter full name"
        />

        <label>Phone</label>
        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Enter phone number"
        />

        <label>Delivery Address</label>
        <input
          value={deliveryAddress}
          onChange={(event) => setDeliveryAddress(event.target.value)}
          placeholder="Enter delivery address"
        />

        <button data-testid="checkout-button" onClick={checkout}>
          Fake Payment & Create Order
        </button>
      </section>

      {confirmation && (
        <section data-testid="order-confirmation" className="success">
          <h2>Order Confirmation</h2>
          <p>Order ID: {confirmation.id}</p>
          <p>Status: {confirmation.status}</p>
          <p>Payment Status: {confirmation.paymentStatus}</p>
          <p>Pizza Base Subtotal: ₪{confirmation.pizzaBaseSubtotal}</p>
          <p>Size And Topping Subtotal: ₪{confirmation.sizeAndToppingSubtotal}</p>
          <p>Subtotal Before Discount: ₪{confirmation.subtotalBeforeDiscount}</p>
          <p>Discount: ₪{confirmation.discount}</p>
          <p>Delivery Fee: ₪{confirmation.deliveryFee}</p>
          <p>Total Price From Server: ₪{confirmation.totalPrice}</p>
        </section>
      )}

      <section>
        <h2>Track Order Status</h2>

        <input
          value={trackOrderId}
          onChange={(event) => setTrackOrderId(event.target.value)}
          placeholder="Enter order id"
        />

        <button onClick={trackOrder}>Track Order</button>

        {trackedOrder && (
          <div className="order-card">
            <p>Order ID: {trackedOrder.id}</p>
            <p>Status: {trackedOrder.status}</p>
            <p>Total: ₪{trackedOrder.totalPrice}</p>
            <p>Discount: ₪{trackedOrder.discount}</p>
          </div>
        )}
      </section>

      <section data-testid="employee-orders">
        <h2>Restaurant Employee Screen</h2>

        <button onClick={refreshEmployeeOrders}>Load Active Orders</button>

        {employeeOrders.length === 0 && <p>No active orders.</p>}

        {employeeOrders.map((order) => (
          <div className="order-card" key={order.id}>
            <h3>Order #{order.id}</h3>

            <p>Customer: {order.customerName}</p>
            <p>Status: {order.status}</p>
            <p>Total: ₪{order.totalPrice}</p>

            {order.pizzas.map((pizza, index) => (
              <p key={index}>
                {pizza.pizzaName} - {pizza.sizeName} - ₪{pizza.itemTotal}
              </p>
            ))}

            {order.status === "new" && (
              <button onClick={() => updateOrderStatus(order.id, "preparing")}>
                Move to Preparing
              </button>
            )}

            {order.status === "preparing" && (
              <button onClick={() => updateOrderStatus(order.id, "ready")}>
                Move to Ready
              </button>
            )}
          </div>
        ))}
      </section>

      <section data-testid="delivery-orders">
        <h2>Delivery Person Screen</h2>

        <button onClick={refreshDeliveryOrders}>Load Ready Orders</button>

        {deliveryOrders.length === 0 && <p>No orders ready for delivery.</p>}

        {deliveryOrders.map((order) => (
          <div className="order-card" key={order.id}>
            <h3>Order #{order.id}</h3>

            <p>Customer: {order.customerName}</p>
            <p>Phone: {order.phone}</p>
            <p>Address: {order.deliveryAddress}</p>
            <p>Status: {order.status}</p>

            <button onClick={() => updateOrderStatus(order.id, "delivered")}>
              Mark As Delivered
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);