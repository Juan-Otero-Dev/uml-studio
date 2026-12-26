// Diagrams to start from, grouped by kind.
const SHOP = `title Online shop
entity Customer {
  id: int PK
  email: text UK
  name: text
}
entity Orders {
  id: int PK
  customer_id: int FK
  placed_at: date
}
entity LineItem {
  order_id: int PK FK
  product_id: int PK FK
  quantity: int
}
entity Product {
  id: int PK
  title: text
  price: money
}
entity Category {
  id: int PK
  parent_id: int FK
  name: text
}

Customer ||--o{ Orders : places
Orders ||--|{ LineItem : contains
Product ||--o{ LineItem : sold as
Category |o..o{ Product : groups
Category |o..o{ Category : sits under`;

const CLINIC = `title Clinic
entity Patient {
  id: int PK
  name: text
  born: date
}
entity Doctor {
  id: int PK
  name: text
  speciality: text
}
entity Visit {
  id: int PK
  patient_id: int FK
  doctor_id: int FK
  starts_at: datetime
}
entity Prescription {
  id: int PK
  visit_id: int FK
  medicine: text
  dose: text
}
entity Invoice {
  id: int PK
  visit_id: int FK UK
  total: money
}

Patient ||--o{ Visit : books
Doctor ||--o{ Visit : sees
Visit ||--o{ Prescription : leads to
Visit ||--o| Invoice : billed by`;

const ORDERS = `title Orders
class Customer {
  +name: string
  +email: string
}
class Order {
  +id: string
  +placedAt: Date
  +total(): Money
}
class LineItem {
  +sku: string
  +quantity: number
}
interface Payable {
  +pay(amount: Money): Receipt
}
class GiftCard
class CreditCard

Customer "1" --> "*" Order : places
Order *-- "1..*" LineItem : contains
Order --> Payable : paid with
GiftCard ..|> Payable
CreditCard ..|> Payable`;

const PLAYER = `title Music player
interface Playable {
  +play(): void
  +length(): number
}
abstract class Track {
  +title: string
  +seconds: number
}
class Song {
  +artist: string
}
class Podcast {
  +episode: number
}
class Playlist {
  +name: string
  +add(item: Playable): void
  +shuffle(): void
}

Track ..|> Playable
Song --|> Track
Podcast --|> Track
Playlist o-- "*" Track : holds`;

const CHECKOUT = `title Checkout
actor Shopper
participant "Web store" as Store
participant Payments

Shopper -> Store: Add to cart
Store --> Shopper: Cart updated
Shopper -> Store: Pay now
Store -> Payments: Charge $45.00
Payments -> Payments: Fraud check
Payments --> Store: Approved
note over Store, Payments: Receipt saved
Store --> Shopper: Order confirmed`;

const SIGN_IN = `title Sign in with a code
actor Visitor
participant "Web app" as App
participant Accounts
participant "Text messages" as Texts

Visitor -> App: Enter phone number
App -> Accounts: Find account
Accounts --> App: Found
App -> Texts: Send 6-digit code
Texts --> Visitor: Code arrives
note over App, Accounts: The code works for 5 minutes
Visitor -> App: Enter the code
App -> Accounts: Check the code
Accounts --> App: Correct
App --> Visitor: Signed in`;

export const SAMPLES = {
  'Database (ERD)': [
    { label: 'Online shop', text: SHOP },
    { label: 'Clinic', text: CLINIC },
  ],
  'Classes': [
    { label: 'Orders', text: ORDERS },
    { label: 'Music player', text: PLAYER },
  ],
  'Sequence': [
    { label: 'Checkout', text: CHECKOUT },
    { label: 'Sign in with a code', text: SIGN_IN },
  ],
};
