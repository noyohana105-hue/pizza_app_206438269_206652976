# API Examples

## Get Menu

```http
GET /api/menu
```

Returns the pizza menu, sizes, and toppings.

Expected status:

```text
200 OK
```

---

## Create Order

```http
POST /api/orders
```

Example request body:

```json
{
  "customerName": "Noy",
  "phone": "0500000000",
  "deliveryAddress": "Kiryat Shmona",
  "pizzas": [
    {
      "pizzaId": "margherita",
      "sizeId": "medium",
      "toppingIds": ["olives", "corn"]
    }
  ]
}
```

Expected status:

```text
201 Created
```

---

## Get Order By ID

```http
GET /api/orders/:id
```

Expected status if the order exists:

```text
200 OK
```

Expected status if the order does not exist:

```text
404 Not Found
```

---

## Filter Orders By Status

```http
GET /api/orders?status=new
```

If there are no matching orders, the server returns an empty array.

Expected status:

```text
200 OK
```

---

## Update Order Status

```http
PATCH /api/orders/:id/status
```

Example request body:

```json
{
  "status": "preparing"
}
```

Legal status flow:

```text
new -> preparing -> ready -> delivered
```

Illegal transitions return:

```text
409 Conflict
```