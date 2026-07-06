const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const personalRuleLastDigit = 9;

const menu = {
  pizzas: [
    { id: "margherita", name: "Margherita", price: 35 },
    { id: "vegetarian", name: "Vegetarian", price: 39 },
    { id: "pepperoni", name: "Pepperoni", price: 42 }
  ],
  sizes: [
    { id: "small", name: "Small", price: 0 },
    { id: "medium", name: "Medium", price: 8 },
    { id: "large", name: "Large", price: 15 }
  ],
  toppings: [
    { id: "olives", name: "Olives", price: 4 },
    { id: "mushrooms", name: "Mushrooms", price: 4 },
    { id: "corn", name: "Corn", price: 4 },
    { id: "onion", name: "Onion", price: 4.5 },
    { id: "extra_cheese", name: "Extra Cheese", price: 3.5 }
  ]
};

let orders = [];
let nextOrderId = 1;

function findPizza(pizzaId) {
  return menu.pizzas.find((pizza) => pizza.id === pizzaId);
}

function findSize(sizeId) {
  return menu.sizes.find((size) => size.id === sizeId);
}

function findTopping(toppingId) {
  return menu.toppings.find((topping) => topping.id === toppingId);
}

function validateOrderBody(body) {
  const { customerName, phone, deliveryAddress, pizzas } = body;

  if (!customerName || !phone || !deliveryAddress) {
    return "Customer name, phone, and delivery address are required.";
  }

  if (!Array.isArray(pizzas) || pizzas.length === 0) {
    return "Order must include at least one pizza.";
  }

  for (const pizzaItem of pizzas) {
    const pizza = findPizza(pizzaItem.pizzaId);
    const size = findSize(pizzaItem.sizeId);

    if (!pizza) {
      return `Invalid pizza ID: ${pizzaItem.pizzaId}`;
    }

    if (!size) {
      return `Invalid size ID: ${pizzaItem.sizeId}`;
    }

    const toppingIds = pizzaItem.toppingIds || [];

    if (!Array.isArray(toppingIds)) {
      return "toppingIds must be an array.";
    }

    if (toppingIds.length > 3) {
      return "A pizza cannot have more than three toppings.";
    }

    for (const toppingId of toppingIds) {
      const topping = findTopping(toppingId);

      if (!topping) {
        return `Invalid topping ID: ${toppingId}`;
      }
    }
  }

  return null;
}

function calculateTotal(pizzas) {
  let pizzaBaseTotal = 0;
  let sizeTotal = 0;
  let toppingsTotal = 0;

  const calculatedPizzas = pizzas.map((pizzaItem) => {
    const pizza = findPizza(pizzaItem.pizzaId);
    const size = findSize(pizzaItem.sizeId);
    const toppingIds = pizzaItem.toppingIds || [];

    const toppings = toppingIds.map((toppingId) => findTopping(toppingId));

    pizzaBaseTotal += pizza.price;
    sizeTotal += size.price;

    toppings.forEach((topping) => {
      toppingsTotal += topping.price;
    });

    const itemTotal =
      pizza.price +
      size.price +
      toppings.reduce((sum, topping) => sum + topping.price, 0);

    return {
      pizzaId: pizza.id,
      pizzaName: pizza.name,
      sizeId: size.id,
      sizeName: size.name,
      toppings: toppings.map((topping) => ({
        toppingId: topping.id,
        toppingName: topping.name,
        price: topping.price
      })),
      itemTotal
    };
  });

  let discount = 0;

  if (personalRuleLastDigit === 9 && pizzas.length >= 3) {
    discount = pizzaBaseTotal * 0.05;
  }

  const totalPrice = pizzaBaseTotal + sizeTotal + toppingsTotal - discount;

  return {
    calculatedPizzas,
    totalPrice: Number(totalPrice.toFixed(2)),
    discount: Number(discount.toFixed(2))
  };
}

const validTransitions = {
  new: "preparing",
  preparing: "ready",
  ready: "delivered",
  delivered: null
};

app.get("/api/menu", (req, res) => {
  res.status(200).json(menu);
});

app.post("/api/orders", (req, res) => {
  const validationError = validateOrderBody(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const { customerName, phone, deliveryAddress, pizzas } = req.body;
  const priceResult = calculateTotal(pizzas);

  const newOrder = {
    id: String(nextOrderId++),
    customerName,
    phone,
    deliveryAddress,
    pizzas: priceResult.calculatedPizzas,
    totalPrice: priceResult.totalPrice,
    discount: priceResult.discount,
    status: "new",
    paymentStatus: "paid",
    createdAt: new Date().toISOString()
  };

  orders.push(newOrder);

  res.status(201).json(newOrder);
});

app.get("/api/orders", (req, res) => {
  const { status } = req.query;

  if (!status) {
    return res.status(200).json(orders);
  }

  const filteredOrders = orders.filter((order) => order.status === status);

  res.status(200).json(filteredOrders);
});

app.get("/api/orders/:id", (req, res) => {
  const order = orders.find((item) => item.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  res.status(200).json(order);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const order = orders.find((item) => item.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ error: "Status is required." });
  }

  if (!Object.prototype.hasOwnProperty.call(validTransitions, status)) {
    return res.status(400).json({ error: "Invalid status value." });
  }

  const nextAllowedStatus = validTransitions[order.status];

  if (status !== nextAllowedStatus) {
    return res.status(409).json({
      error: `Invalid status transition from ${order.status} to ${status}.`
    });
  }

  order.status = status;

  res.status(200).json(order);
});

app.listen(PORT, () => {
  console.log(`Pizza server is running on port ${PORT}`);
});