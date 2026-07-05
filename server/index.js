const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

/*
  Personal business rules:
  Rule 6:
  Cannot order the same pizza in the same size more than twice in one order.

  Rule 9:
  If the order has 3 pizzas or more, give 5% discount on base pizza prices only.
  The discount does not apply to size prices, toppings or delivery fees.
*/
const personalRules = [6, 9];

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

const orders = [];
let nextOrderId = 1;

const validStatuses = ["new", "preparing", "ready", "delivered"];

const validTransitions = {
  new: "preparing",
  preparing: "ready",
  ready: "delivered",
  delivered: null
};

function findPizza(pizzaId) {
  return menu.pizzas.find((pizza) => pizza.id === pizzaId);
}

function findSize(sizeId) {
  return menu.sizes.find((size) => size.id === sizeId);
}

function findTopping(toppingId) {
  return menu.toppings.find((topping) => topping.id === toppingId);
}

function validateOrderInput(body) {
  const { customerName, phone, deliveryAddress, pizzas } = body;

  if (!customerName || !phone || !deliveryAddress) {
    return "Customer name, phone and delivery address are required.";
  }

  if (!Array.isArray(pizzas) || pizzas.length === 0) {
    return "Order must include at least one pizza.";
  }

  const pizzaSizeCounter = {};

  for (const pizzaItem of pizzas) {
    const { pizzaId, sizeId, toppingIds } = pizzaItem;

    const pizza = findPizza(pizzaId);
    if (!pizza) {
      return `Invalid pizza id: ${pizzaId}`;
    }

    const size = findSize(sizeId);
    if (!size) {
      return `Invalid size id: ${sizeId}`;
    }

    if (!Array.isArray(toppingIds)) {
      return "toppingIds must be an array.";
    }

    if (toppingIds.length > 3) {
      return "Cannot choose more than three toppings for one pizza.";
    }

    for (const toppingId of toppingIds) {
      const topping = findTopping(toppingId);

      if (!topping) {
        return `Invalid topping id: ${toppingId}`;
      }
    }

    if (personalRules.includes(6)) {
      const key = `${pizzaId}_${sizeId}`;
      pizzaSizeCounter[key] = (pizzaSizeCounter[key] || 0) + 1;

      if (pizzaSizeCounter[key] > 2) {
        return "Personal rule: Cannot order the same pizza in the same size more than twice.";
      }
    }
  }

  return null;
}

function calculateTotal(pizzas) {
  let pizzaBaseSubtotal = 0;
  let sizeAndToppingSubtotal = 0;

  const calculatedPizzas = pizzas.map((pizzaItem) => {
    const pizza = findPizza(pizzaItem.pizzaId);
    const size = findSize(pizzaItem.sizeId);
    const toppings = pizzaItem.toppingIds.map((toppingId) => findTopping(toppingId));

    const toppingsTotal = toppings.reduce((sum, topping) => sum + topping.price, 0);
    const itemTotal = pizza.price + size.price + toppingsTotal;

    /*
      This is the important part:
      pizzaBaseSubtotal includes ONLY the base pizza price.
      It does not include size or toppings.
    */
    pizzaBaseSubtotal += pizza.price;

    /*
      Size and toppings are saved separately,
      because the 5% discount must NOT apply to them.
    */
    sizeAndToppingSubtotal += size.price + toppingsTotal;

    return {
      pizzaId: pizza.id,
      pizzaName: pizza.name,
      pizzaPrice: pizza.price,
      sizeId: size.id,
      sizeName: size.name,
      sizePrice: size.price,
      toppings: toppings.map((topping) => ({
        id: topping.id,
        name: topping.name,
        price: topping.price
      })),
      itemTotal: Number(itemTotal.toFixed(2))
    };
  });

  const subtotalBeforeDiscount = pizzaBaseSubtotal + sizeAndToppingSubtotal;

  let discount = 0;

  /*
    Rule 9:
    The discount is calculated ONLY from pizzaBaseSubtotal.
    It does not apply to size prices, toppings or delivery fee.
  */
  if (personalRules.includes(9) && pizzas.length >= 3) {
    discount = pizzaBaseSubtotal * 0.05;
  }

  const deliveryFee = 0;

  const totalPrice = subtotalBeforeDiscount - discount + deliveryFee;

  return {
    calculatedPizzas,
    pizzaBaseSubtotal: Number(pizzaBaseSubtotal.toFixed(2)),
    sizeAndToppingSubtotal: Number(sizeAndToppingSubtotal.toFixed(2)),
    subtotalBeforeDiscount: Number(subtotalBeforeDiscount.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    deliveryFee: Number(deliveryFee.toFixed(2)),
    totalPrice: Number(totalPrice.toFixed(2))
  };
}

app.get("/api/menu", (req, res) => {
  res.status(200).json(menu);
});

app.get("/api/orders", (req, res) => {
  const { status } = req.query;

  if (!status) {
    return res.status(200).json(orders);
  }

  const filteredOrders = orders.filter((order) => order.status === status);
  return res.status(200).json(filteredOrders);
});

app.post("/api/orders", (req, res) => {
  const validationError = validateOrderInput(req.body);

  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const { customerName, phone, deliveryAddress, pizzas } = req.body;
  const priceData = calculateTotal(pizzas);

  const newOrder = {
    id: String(nextOrderId++),
    customerName,
    phone,
    deliveryAddress,
    pizzas: priceData.calculatedPizzas,
    pizzaBaseSubtotal: priceData.pizzaBaseSubtotal,
    sizeAndToppingSubtotal: priceData.sizeAndToppingSubtotal,
    subtotalBeforeDiscount: priceData.subtotalBeforeDiscount,
    discount: priceData.discount,
    deliveryFee: priceData.deliveryFee,
    totalPrice: priceData.totalPrice,
    status: "new",
    paymentStatus: "paid",
    createdAt: new Date().toISOString()
  };

  orders.push(newOrder);

  return res.status(201).json(newOrder);
});

app.get("/api/orders/:id", (req, res) => {
  const order = orders.find((orderItem) => orderItem.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  return res.status(200).json(order);
});

app.patch("/api/orders/:id/status", (req, res) => {
  const order = orders.find((orderItem) => orderItem.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  const { status } = req.body;

  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: "Invalid or missing status." });
  }

  const allowedNextStatus = validTransitions[order.status];

  if (status !== allowedNextStatus) {
    return res.status(409).json({
      error: "Invalid status transition.",
      currentStatus: order.status,
      allowedNextStatus
    });
  }

  order.status = status;

  return res.status(200).json(order);
});

app.listen(PORT, () => {
  console.log(`Pizza server is running on port ${PORT}`);
});