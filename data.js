// Product data, taken from the Figma file. Image files live in assets/img/<id>.jpg
window.STILLE_PRODUCTS = [
  { id: "side-table", name: "3-Piece Side Table", detail: "Alvaro Ucha Rodriguez, aluminum", price: 249, badge: "New", cat: "Tables", w: 18, h: 20, isNew: 1 },
  { id: "glass-candle", name: "Fragile Glass Candle", detail: "Wood wick, glass beaker", price: 66, cat: "Objects", w: 4, h: 6, isNew: 2 },
  { id: "hangi-tutti", name: "Hangi.Tutti", detail: "Alvaro Ucha Rodriguez, aluminum hook", price: 75, cat: "Objects", w: 6, h: 10, isNew: 3 },
  { id: "birch-table", name: "Birch work table", detail: "Plywood, made to order", price: 1900, badge: "One of one", cat: "Tables", w: 60, h: 29, isNew: 4 },
  { id: "walnut-bench", name: "Low walnut bench", detail: "Solid walnut, 1960s", price: 1450, badge: "Vintage", cat: "Seating", w: 48, h: 16, isNew: 5 },
  { id: "maple-table", name: "Maple coffee table", detail: "Solid maple, oil finish", price: 1150, cat: "Tables", w: 40, h: 16, isNew: 6 },
  { id: "sideboard-olive", name: "Modular sideboard, olive", detail: "Steel and chrome, 1990s", price: 3800, badge: "Vintage", cat: "Storage", w: 59, h: 29, isNew: 7, page: "product.html" },
  { id: "drawer-pedestal", name: "Drawer pedestal, cream", detail: "Lacquered steel", price: 890, cat: "Storage", w: 16, h: 28, isNew: 8 },
  { id: "totem-lamp", name: "Totem floor lamp", detail: "Oak, paper shade", price: 980, cat: "Lighting", w: 14, h: 62, isNew: 9 },
  { id: "credenza-beige", name: "Credenza, beige", detail: "Steel, 1990s", price: 3200, badge: "Vintage", cat: "Storage", w: 72, h: 30, isNew: 10 },
  { id: "pedestal-oak", name: "Pedestal stand, oak", detail: "Solid oak", price: 420, cat: "Tables", w: 12, h: 30, isNew: 11 },
  { id: "plywood-stool", name: "Bent plywood stool", detail: "Ash plywood", price: 380, badge: "New", cat: "Seating", w: 16, h: 18, isNew: 12 },
  { id: "block-lamp", name: "Block table lamp", detail: "Walnut base, linen shade", price: 460, cat: "Lighting", w: 10, h: 18, isNew: 13 },
  { id: "paper-lamp", name: "Crumple paper lamp", detail: "Paper, oak base", price: 220, cat: "Lighting", w: 12, h: 16, isNew: 14 },
  { id: "fold-shelf", name: "Fold wall shelf", detail: "Bent aluminum", price: 160, cat: "Storage", w: 24, h: 8, isNew: 15 },
  { id: "hook-rail", name: "Wall hook rail", detail: "Aluminum and oak", price: 210, cat: "Storage", w: 30, h: 4, isNew: 16 },
  { id: "cylinder-sconce", name: "Cylinder wall sconce", detail: "Ash veneer", price: 340, cat: "Lighting", w: 5, h: 10, isNew: 17 },
  { id: "sun-tray", name: "Sun tray", detail: "Cast aluminum", price: 64, cat: "Objects" },
  { id: "steel-coasters", name: "Steel coasters, set of 4", detail: "Polished stainless", price: 36, cat: "Objects" },
  { id: "incense-holder", name: "Incense holder", detail: "Black iron, three feet", price: 38, cat: "Objects" },
  { id: "wall-vase", name: "Wall vase", detail: "Glass tube, steel clip", price: 54, badge: "Back in stock", cat: "Objects" },
  { id: "oval-tray", name: "Oval tray", detail: "Polished stainless", price: 45, cat: "Objects" },
  { id: "spoon-rest", name: "Spoon rest", detail: "Cast aluminum", price: 32, cat: "Objects" },
  { id: "fruit-bowl", name: "Fruit bowl, footed", detail: "Spun aluminum", price: 120, cat: "Objects" },
  { id: "candle-sconce", name: "Candle sconce", detail: "Steel and glass", price: 88, cat: "Lighting" }
];

// Furniture page order and the vintage flag used by the filter chips
window.STILLE_FURNITURE = [
  "side-table", "birch-table", "walnut-bench", "maple-table",
  "@editorial", "sideboard-olive", "drawer-pedestal",
  "totem-lamp", "credenza-beige", "pedestal-oak", "plywood-stool",
  "block-lamp", "paper-lamp", "fold-shelf", "hook-rail"
];
