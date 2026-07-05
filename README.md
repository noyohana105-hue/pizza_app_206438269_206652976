# Pizza Order App

## Students

Student 1: NOY_OHANA  
ID: 206438269

Student 2: ROLA_DAGASH  
ID: 206652976

Repository link: https://github.com/noyohana105-hue/pizza_app_206438269_206652976

## Project Description

This project is a simple pizza ordering system based on the UML design from the previous assignment.

The system includes:

- Customer screen
- Restaurant employee screen
- Delivery person screen
- Server-side order validation
- Server-side price calculation
- In-memory order storage
- Legal order status transitions

## Technologies

Server:

- Node.js
- Express
- REST API
- cors

Client:

- React
- Vite

## Project Structure

```text
pizza_app_206438269/
├── server/
│   ├── package.json
│   └── index.js
├── client/
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       └── style.css
└── README.md
```
## Additional Documentation Files

The project also includes:

- `TESTING.md` - manual testing instructions
- `API_EXAMPLES.md` - examples of API requests and responses
- `.env.example` - example environment configuration

## How to Run the Server

```bash
cd server
npm install
npm start
```

The server runs on:

```text
http://localhost:3001
```

The server uses the environment variable `PORT`.  
If `PORT` is not defined, it uses port `3001`.

## How to Run the Client

```bash
cd client
npm install
npm run dev
```

The client usually runs on:

```text
http://localhost:5173
```

## API Endpoints

```text
GET /api/menu
POST /api/orders
GET /api/orders/:id
GET /api/orders?status=<status>
PATCH /api/orders/:id/status
```

## Required Order Request Body

Creating an order must use these exact field names:

```json
{
  "customerName": "Noy",
  "phone": "0500000000",
  "deliveryAddress": "Kiryat Shmona",
  "pizzas": [
    {
      "pizzaId": "margherita",
      "sizeId": "medium",
      "toppingIds": ["olives"]
    }
  ]
}
```

## Where is the Price Calculated and Why?

The total price is calculated on the server in `server/index.js`.

The price is calculated on the server because the server is the source of truth.  
The client can show an estimated price, but the system must not trust prices that come from the browser.

## Personal Rules

The personal rule is selected by the last digit of the student's ID.

### Noy's Personal Rule

Noy Ohana's ID is `206438269`, so the last digit is `9`.

The rule digit is set here:

```js
const personalRuleLastDigit = 9;
```

inside:

```text
server/index.js
```

Noy's rule:

```text
Digit 9: In an order of three pizzas or more, there is a 5% discount on the base price of the pizzas.
```

The discount applies only to the base price of the pizzas.  
It does not apply to size additions, toppings, or delivery fees.

### Rola's Personal Rule

Rola Dagash's ID is `206652976`, so the last digit is `6`.

If Rola's rule is used, the rule digit should be set here:

```js
const personalRuleLastDigit = 6;
```

inside:

```text
server/index.js
```

Rola's rule:

```text
Digit 6: It is not possible to order the same pizza in the same size more than twice in the same order.
```

This means that in one order, the customer cannot add more than two pizzas with the same pizza type and the same size.

## Changes from Assignment 1

The original UML design was used as the base for this implementation.

Small implementation changes were made:

- The system has no real users or login.
- Payment is simulated.
- Orders are stored in memory only.
- Screens are implemented as sections on one React page.

These changes were made because the current assignment asks for a simple working system and not a full commercial product.

## Questions

### 1. What is the difference between the client side and the server side?

The client side is the React interface that the user sees and uses.  
The customer, restaurant employee, and delivery person use the client side through the browser.

The server side is the Express API.  
It validates data, calculates prices, saves orders in memory, returns order information, and updates order status.

### 2. Where is the total price calculated and why?

The total price is calculated on the server in `server/index.js`.

This is done because the server should not trust values sent from the browser.  
The client may show an estimated price, but the final price must come from the server.

### 3. What happens when a customer sends an invalid order?

The server returns status code `400` with an error message.  
The order is not saved.

An invalid order can be an order without customer name, phone, delivery address, or pizzas.  
It can also be an order with an invalid pizza, invalid size, invalid topping, or too many toppings.

### 4. What happens after the simulated payment succeeds?

The server creates a new order.

The order receives:

- A unique order ID
- Customer details
- Pizza details
- Total price calculated by the server
- Payment status `paid`
- Order status `new`
- Creation date and time

Then the server returns the order confirmation to the client.

### 5. What is your personal rule?

Noy Ohana's ID is `206438269`, so the last digit is `9`.

Noy's rule is:

```text
In an order of three pizzas or more, there is a 5% discount on the base price of the pizzas.
```

The discount applies only to the base price of the pizzas.  
It does not apply to size additions, toppings, or delivery fees.

Rola Dagash's ID is `206652976`, so the last digit is `6`.

Rola's rule is:

```text
It is not possible to order the same pizza in the same size more than twice in the same order.
```

This means that the customer cannot add more than two pizzas with the same pizza type and the same size in one order.

### 6. What was the most challenging part of the assignment?

The most challenging part was connecting the client and server while keeping the validation and price calculation on the server.

### 7. What is one design decision you made and why?

We decided to keep all screens on one React page with separate sections for customer, employee, and delivery person.

This keeps the project simple, clear, and easy to test, while still supporting all required actions.