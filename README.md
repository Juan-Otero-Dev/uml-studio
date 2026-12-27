# UML Studio

Type a few lines of text and get a database, class or sequence diagram that is ready to share.

Every design review I have sat in reaches the same moment. Someone opens a drawing tool, spends twenty minutes nudging
boxes and the diagram is out of date by the next sprint.

A diagram written as text keeps up, because changing one arrow is changing one line. This page draws while I type,
keeps the boxes apart and lets me switch the whole look with one click.

![A field is typed into a table and the diagram redraws, then the same diagram switches from Bold to Neon to Sketch](docs/demo.gif)

## Try it

You need a browser and any static file server. From the project folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 and pick one of the six demos under **Open**. There is nothing to install and your diagrams
never leave the page.

## Pick a look

| Choice | Options |
|---|---|
| Look | Bold for slides, Neon for dark screens, Sketch for ideas that are still moving |
| Notation (databases) | Crow's foot, UML counts or Chen |
| Lines | Right angle, curved or straight |

Color carries meaning in every look. In a database diagram it tells you whether a table stands alone, belongs to
another table or joins two together, and the key above the drawing says which is which.

![Classes for a music player in the Neon look](docs/class-diagram.png)

## Work on the canvas

- **Point** at a box and its links light up while the rest fades.
- **Click** anything in the drawing to jump to its line of text.
- **Add** a table, a link, a class or a message from the toolbar when you don't remember the syntax.
- **Drag** to move around and pinch to zoom. **Fit** brings it all back.
- **Save** an SVG, a PNG at twice the size or copy the picture straight into a document.

## Database diagrams

```text
title Online shop
entity Customer {
  id: int PK
  email: text UK
}
entity Orders {
  id: int PK
  customer_id: int FK
}
Customer ||--o{ Orders : places
```

`PK` marks a primary key, `FK` a foreign key and `UK` a unique one. Each end of a link says how many: `||` is exactly
one, `|o` is zero or one, `|{` is one or more and `o{` is zero or more. Use `..` in place of `--` for a dashed link.

## Class diagrams

```text
class Order {
  +id: string
  +total(): Money
}
interface Payable
Customer "1" --> "*" Order : places
Order *-- LineItem : contains
GiftCard ..|> Payable
```

| Arrow | Means | Drawn as |
|---|---|---|
| `--\|>` | inherits from | solid line, hollow triangle |
| `..\|>` | implements | dashed line, hollow triangle |
| `*--` | owns its parts | filled diamond on the owner |
| `o--` | holds its parts | hollow diamond on the holder |
| `-->` | knows about | solid line, open arrow |
| `..>` | depends on | dashed line, open arrow |
| `--` | is linked to | plain line |

## Sequence diagrams

```text
title Checkout
actor Shopper
participant "Web store" as Store
Shopper -> Store: Add to cart
Store --> Shopper: Cart updated
Store -> Store: Save cart
note over Store: Kept for 30 days
```

`->` is a call and `-->` is a reply. A participant appears the first time a message names it, so you only declare one
to set its order, give it a longer name or make it an `actor`.

![A checkout sequence in the Sketch look](docs/sequence-diagram.png)

## When a line is wrong

The page names the line and what it expected. The last good drawing stays on screen, faded, and saving is off until
the text reads again.

## Good to know

- Large diagrams get small on a phone. They are easier to read on a wider screen.
- The Sketch look uses a handwriting font from your own device, so its lettering differs between computers.

## Tests

```sh
npm test
```

The tests cover the three parsers, the drawing and the page's helpers. They fail if a line runs
behind a box or two boxes overlap. They need Node 20 or newer and install nothing.

## License

The code is public so anyone can read it, learn from it, and try it. It is not free for business use.

- **Free:** personal projects, study, research, teaching, charities, schools, and government use, under the
  [PolyForm Noncommercial License 1.0.0](LICENSE).
- **Paid:** using it in a business, for a client, or in a product you sell needs a commercial license. See
  [madastack.com/licensing](https://www.madastack.com/licensing).

This is source-available software, not open source.
