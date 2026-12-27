# Interview notes: UML Studio

These are the choices I made and why, so I can defend every one of them in a conversation.

## Why write the parser and renderer myself

The established text-to-diagram tools are excellent, and most of them need a server, a Java runtime or a large library.
I wanted a page that opens from a folder and that I can explain line by line. Three kinds cover most of what a design
review needs: how the data hangs together, how the code hangs together and who calls whom.

## Why the syntax looks like it does

It follows the shape people already know from text diagram tools: `A -> B: text` for a message, `--|>` for inheritance
and `||--o{` for one-to-many. The parser rejects anything it doesn't understand instead of guessing.

## Why errors keep the last drawing on screen

While you type, the text is broken most of the time, halfway through a word or an arrow. Wiping the picture on every
keystroke makes the page flicker. The last good drawing stays, faded, with the error underneath, and the save buttons
turn off so nobody saves a picture that no longer matches the text.

## Why text width is estimated

Measuring text needs a browser, and the tests run in Node. An average character width keeps the layout the same in
both places, and every box gets padding to absorb the difference between fonts.

## Why the layout runs left to right

Screens and slides are wide, so columns use the space better than rows. The space between columns is kept free as lanes
for the lines, which is what stops a line from passing behind a box. A test fails if one does.

## Why the looks share one drawing engine

Bold, Neon and Sketch are drawn by the same layout code. A look only decides color, weight and whether the
pen wobbles. The wobble comes from a fixed seed, so the same text always gives the same drawing.

## Why color means something

In a database diagram the color comes from the keys: a table that stands alone, one that belongs to another and one
that joins two. The key is printed on the drawing, so the picture still explains itself after it leaves the page.

## Why the drawing can go straight into the page

Every label, name, and member is escaped before it becomes SVG. A test feeds in a `<script>` tag and checks that it
comes out as text. That is what makes it safe to place the SVG into the page directly.

## Why PNG is saved at twice the size

A PNG at the drawing's own size looks soft on a high-density screen and in slides. Twice the size stays sharp, and the
SVG is there for anyone who needs to scale it further.

## Why the code is public but not free for business use

I want people to be able to read the code, learn from it, and judge my work, and I also want businesses that profit
from it to pay for it. The PolyForm Noncommercial License does both: personal, study, research, charity, school, and
government use is free, and commercial use needs a license from me. I chose it over the Business Source License,
which turns fully open after at most four years, and over PolyForm Small Business, which is free for exactly the small
teams this tool is for. It is source-available, not open source, and the README says so plainly.

