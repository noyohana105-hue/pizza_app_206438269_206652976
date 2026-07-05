# Manual Testing

## Server Tests

### 1. Check Menu Endpoint

Open this URL in the browser:

```text
http://localhost:3001/api/menu
```

Expected result:

- The server returns the menu.
- The menu includes pizzas, sizes, and toppings.
- The required items appear:
  - Margherita
  - Vegetarian
  - Pepperoni
  - Small
  - Medium
  - Large
  - Olives
  - Mushrooms
  - Corn
  - Onion
  - Extra Cheese

---

### 2. Create New Order

Run the server:

```bash
cd server
npm start
```

Run the client:

```bash
cd client
npm run dev
```

Open the client:

```text
http://localhost:5173
```

Create a new order from the customer section.

Expected result:

- The order is created successfully.
- The server returns an order ID.
- The order status is `new`.
- The payment status is `paid`.
- The total price is calculated by the server.

---

### 3. Track Order Status

After creating an order, copy the order ID.

Enter the order ID in the tracking section.

Expected result:

- The system shows the current status of the order.
- The status should be `new`, `preparing`, `ready`, or `delivered`.

---

## Employee Tests

### 4. View Active Orders

Create an order first.

Go to the restaurant employee section.

Expected result:

- Orders with status `new` or `preparing` are displayed.
- Each order shows customer details, items, price, and status.

---

### 5. Update Order Status

Use the employee section to update the order status.

Expected legal updates:

```text
new -> preparing
preparing -> ready
```

Expected result:

- The order status is updated successfully.
- The list refreshes after the update.

---

### 6. Reject Illegal Status Transition

Try to update an order in a way that skips a status.

Example:

```text
new -> ready
```

Expected result:

- The server rejects the update.
- The server returns status code `409`.
- The client shows an error message.

---

## Delivery Tests

### 7. View Ready Orders

Update an order to status `ready`.

Go to the delivery section.

Expected result:

- Only orders with status `ready` are displayed.
- The order shows order ID, customer name, phone, and delivery address.

---

### 8. Mark Order as Delivered

Use the delivery section to mark the order as delivered.

Expected result:

- The order status changes from `ready` to `delivered`.
- The order is removed from the ready delivery list.

---

## Validation Tests

### 9. Missing Customer Details

Try to create an order without customer name, phone, or delivery address.

Expected result:

- The server returns status code `400`.
- The order is not saved.

---

### 10. No Pizzas in Order

Try to create an order without any pizzas.

Expected result:

- The server returns status code `400`.
- The order is not saved.

---

### 11. More Than Three Toppings

Try to create a pizza with more than three toppings.

Expected result:

- The server returns status code `400`.
- The order is not saved.

---

## Personal Rule Test

### 12. Noy's Personal Rule - Digit 9

Noy's ID is `206438269`, so the last digit is `9`.

Rule:

```text
In an order of three pizzas or more, there is a 5% discount on the base price of the pizzas.
```

Test:

- Add three or more pizzas to the cart.
- Create the order.

Expected result:

- The server applies a 5% discount.
- The discount applies only to the base price of the pizzas.
- The discount does not apply to size additions or toppings.

---

### 13. Rola's Personal Rule - Digit 6

Rola's ID is `206652976`, so the last digit is `6`.

Rule:

```text
It is not possible to order the same pizza in the same size more than twice in the same order.
```

Test:

- Add the same pizza with the same size more than twice.

Expected result if this rule is enabled:

- The server returns status code `400`.
- The order is not saved.