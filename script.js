"use strict";
/* If the browser blocks storage (private mode, strict settings), keep working in memory instead of crashing. */
for (const n of ["localStorage", "sessionStorage"]) {
  try { window[n].getItem("x"); } catch { const mem = {}; try { Object.defineProperty(window, n, {configurable: true, value: {getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {}, key: () => null, length: 0}}); } catch {} }
}
/* If a page element is missing (for example an out-of-date index.html), do nothing instead of crashing. */
const STUB = new Proxy(function () {}, {get: (t, k) => k === "style" || k === "dataset" ? {} : k === "classList" ? {add() {}, remove() {}, toggle() {}} : k === "value" ? "" : k === Symbol.toPrimitive ? () => "" : STUB, set: () => true, apply: () => STUB});
function showFatal(msg) {
  const g = document.getElementById("gate"); if (!g) return;
  g.hidden = false; g.innerHTML = '<div class="gate-card" style="grid-column:1/-1;margin:auto"><h1>Something went wrong</h1><p>Please refresh with Ctrl+Shift+R. If this message stays, make sure index.html, index.css and script.js are all the newest versions and are in the same folder.</p><p class="muted" style="font-family:monospace;font-size:.85rem">' + String(msg).replace(/[<>&]/g, "") + "</p></div>";
}
window.addEventListener("error", e => { if (!window.__ready) showFatal(e.message); });
/* ========= EDIT YOUR BUSINESS DETAILS HERE ========= */
const BRAND = {
  whatsapp: "2348145285482",            // country code + number, no + or spaces
  instagram: "",   // e.g. "https://instagram.com/yourhandle"  (leave "" to hide it from the website)
  facebook: "",    // e.g. "https://facebook.com/yourpage"
  tiktok: "",      // e.g. "https://tiktok.com/@yourhandle"
  email: "",       // e.g. "hello@yourbusiness.com"
  phone: "+234 814 528 5482",
  bank: { name: "Wema Bank", account: "0446072968", holder: "Flourish motunrayo oluwafikunayomi binutu" }
};
const ADMIN_PW = "flourish2026"; // change this. NOTE: front-end only, see README note in chat
const CATS = ["Wool tops","Crochet dresses","Cardigans","Sweaters","Crochet bags","Custom-made outfits","Accessories"];
const SIZES = ["XS","S","M","L","XL","XXL"];
const STATUS = ["Order received","Payment confirmed","Being made / packed","Ready","Completed"];
const FAQ = [
 ["How do I place an order?","Add items to your cart, choose your colour and size, then go to checkout and enter your details. You will get an order number to track your order."],
 ["Which payment methods do you accept?","Bank transfer, or card or bank payment through a secure payment link. After paying, send your proof of payment and order number on WhatsApp. Your order is confirmed once we receive it."],
 ["How do custom orders work?","Send your design idea, colour and size on the Custom orders page. We reply with a price and timeline, start after a 50% deposit, and most custom pieces take 1–3 weeks to make."],
 ["Can I return or exchange an item?","Yes, within 7 days if it is unworn and unwashed. Custom items can only be returned if faulty. See the policy above."],
 ["How should I wash wool and crochet?","Hand wash cold with a gentle wool detergent, press out water in a towel and dry flat. Never wring or tumble dry."]
];

/* ========= helpers ========= */
const $ = (s, r = document) => r.querySelector(s) || STUB;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money = n => "₦" + Number(n).toLocaleString("en-NG");
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { toast("This browser could not save your changes (storage is full).", 7000); } };
function toast(m, ms = 2500) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), ms); }

/* Placeholder artwork: knitted-look SVG tinted by colour. Real photos can be uploaded in the admin. */
const TINTS = {Coral:"#E0626B",Cream:"#F3E9D8",Beige:"#DCC8A8",Brown:"#9A7459",Pink:"#F3C9CF","Dusty rose":"#D99AA6",Sage:"#B7C4A8",Lilac:"#CDBFDD",White:"#FAF7F2"};
function art(p, i = 0) {
  const c = TINTS[p.colors[i % p.colors.length]] || "#E9DDCA";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><pattern id="k" width="16" height="20" patternUnits="userSpaceOnUse"><path d="M2 2l6 8 6-8M2 12l6 8 6-8" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="2.4" stroke-linecap="round"/></pattern></defs><rect width="400" height="500" fill="${c}"/><rect width="400" height="500" fill="url(#k)"/><rect x="60" y="360" width="280" height="90" rx="14" fill="#fff" fill-opacity=".8"/><text x="200" y="402" font-family="Georgia,serif" font-size="26" text-anchor="middle" fill="#7A5C47">${esc(p.name).slice(0,24)}</text><text x="200" y="432" font-family="sans-serif" font-size="16" text-anchor="middle" fill="#7A5C47">${esc(p.cat)}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
/* ========= online mode (Firebase). Active only when firebase-config.js has your project details ========= */
const CLOUD = {on: false, fs: null, auth: null, m: {}};
const ccol = c => CLOUD.m.collection(CLOUD.fs, c), cdoc = (c, id) => CLOUD.m.doc(CLOUD.fs, c, id);
const isAdminEmail = e => (window.ADMIN_EMAILS || []).map(x => x.toLowerCase()).includes((e || "").toLowerCase());
async function cset(c, id, d, quiet) { if (!CLOUD.on) return true; try { await CLOUD.m.setDoc(cdoc(c, id), d); return true; } catch (e) { if (!quiet) { console.error(e); toast("Could not save online: " + (e.code || e.message), 8000); } return false; } }
async function cdel(c, id) { if (!CLOUD.on) return; try { await CLOUD.m.deleteDoc(cdoc(c, id)); } catch (e) { console.warn(e); } }
const plain = o => JSON.parse(JSON.stringify(o));
const cloudProd = p => p && cset("products", String(p.id), plain(p));
const cloudProdDel = id => cdel("products", String(id));
async function syncCatalogue() {
  if (!CLOUD.on) return;
  try {
    const d = await CLOUD.m.getDoc(cdoc("site", "catalogue")); if (d.exists() && d.data().v === CATALOGUE_V) return;
    const keep = seed(); products.filter(p => !keep.some(k => k.id === p.id)).forEach(p => cloudProdDel(p.id));
    products = keep; products.forEach(cloudProd); await cset("site", "catalogue", {v: CATALOGUE_V}); refreshViews(); toast("The online shop was updated to your new product list", 6000);
  } catch (e) { console.warn(e); }
}
async function cloudInit() {
  const cfg = window.FIREBASE_CONFIG; if (!cfg || !cfg.apiKey) return;
  try {
    const V = "https://www.gstatic.com/firebasejs/10.12.2/";
    const [A, F, U] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-firestore.js"), import(V + "firebase-auth.js")]);
    const app = A.initializeApp(cfg);
    CLOUD.m = {...F, ...U}; CLOUD.fs = F.getFirestore(app); CLOUD.auth = U.getAuth(app);
    await U.setPersistence(CLOUD.auth, U.browserSessionPersistence);
    CLOUD.on = true;
  } catch (e) { CLOUD.err = e.message || String(e); console.warn("Online mode unavailable, using this browser only", e); }
}
let _rv;
const refreshViews = () => { cancelAnimationFrame(_rv); _rv = requestAnimationFrame(() => { const v = location.hash.slice(1) || "home"; if (v === "home") renderHome(); else if (v === "shop") renderShop(); }); };
function cloudListen() {
  const m = CLOUD.m, waits = [];
  const sub = (ref, fn) => waits.push(new Promise(done => { let first = true; m.onSnapshot(ref, s => { fn(s); if (first) { first = false; done(); } else refreshViews(); }, e => { console.warn(e); done(); }); }));
  sub(ccol("products"), s => { products = s.docs.map(d => d.data()).sort((a, b) => a.id - b.id); });
  sub(ccol("images"), s => { s.docs.forEach(d => { IDB.cache[d.id] = d.data().d; }); });
  sub(ccol("reviews"), s => { reviews = s.docs.map(d => d.data()).sort((a, b) => ((a.date || "") < (b.date || "") ? -1 : 1)); });
  return Promise.race([Promise.all(waits), new Promise(r => setTimeout(r, 6000))]);
}
let adminListening = false, myOrders = [], myOrdersLoaded = false;
function startAdminListeners() {
  if (adminListening || !CLOUD.on) return; adminListening = true;
  const m = CLOUD.m, again = () => { if (location.hash === "#admin" && ["ord", "cus", "req"].includes(adminTab)) renderAdmin(); };
  const byDate = (a, b) => ((a.date || a.date_sent || "") < (b.date || b.date_sent || "") ? -1 : 1);
  m.onSnapshot(ccol("orders"), s => { orders = s.docs.map(d => d.data()).sort(byDate); again(); }, e => console.warn(e));
  m.onSnapshot(ccol("customs"), s => { customReqs = s.docs.map(d => d.data()).sort(byDate); again(); }, e => console.warn(e));
  m.onSnapshot(ccol("subs"), s => { subs = s.docs.map(d => d.data().email); again(); }, e => console.warn(e));
}
async function loadMyOrders() {
  const u = CLOUD.auth.currentUser; if (!u) return;
  try { const s = await CLOUD.m.getDocs(CLOUD.m.query(ccol("orders"), CLOUD.m.where("uid", "==", u.uid))); myOrders = s.docs.map(d => d.data()).sort((a, b) => (a.date < b.date ? -1 : 1)); if (location.hash === "#account") renderAccount(); } catch (e) { console.warn(e); }
}
async function cloudOrder(o) {
  if (!(await cset("orders", o.id, o))) return false;
  const keys = [await hashPw(o.email.toLowerCase(), "ff"), await hashPw(o.phone.replace(/\s/g, ""), "ff")];
  return cset("tracks", o.id, {status: 0, total: o.total, date: o.date, keys});
}
function cloudOrderStatus(o) { cset("orders", o.id, plain(o)); if (CLOUD.on) CLOUD.m.updateDoc(cdoc("tracks", o.id), {status: o.status}).catch(e => console.warn(e)); }
function applyStock(o) {
  if (!CLOUD.on || o.status < 1 || o.stockApplied) return;
  o.items.forEach(i => { const p = byId(i.id); if (p) { p.stock = Math.max(0, p.stock - i.qty); p.sold += i.qty; cloudProd(p); } });
  o.stockApplied = true;
}
const authMsg = err => ({"auth/invalid-credential": "Email or password is incorrect", "auth/wrong-password": "Email or password is incorrect", "auth/user-not-found": "Email or password is incorrect", "auth/email-already-in-use": "That email already has an account. Please sign in.", "auth/weak-password": "Password must be at least 6 characters", "auth/too-many-requests": "Too many tries. Please wait a moment and try again."}[err.code] || ("Sign in failed: " + (err.code || err.message)));
async function cloudSignup(f, em) {
  try {
    const cr = await CLOUD.m.createUserWithEmailAndPassword(CLOUD.auth, em, f.pw), name = f.name.trim(), phone = f.phone.trim();
    await CLOUD.m.updateProfile(cr.user, {displayName: name}); cset("users", cr.user.uid, {name, phone}, true);
    setSession({name, phone, email: em}); toast("Account created. Welcome!"); afterLogin();
  } catch (err) { toast(authMsg(err), 6000); }
}
async function cloudSignin(f) {
  try {
    const u = (await CLOUD.m.signInWithEmailAndPassword(CLOUD.auth, f.email.trim(), f.pw)).user; let phone = "";
    try { const d = await CLOUD.m.getDoc(cdoc("users", u.uid)); if (d.exists()) phone = d.data().phone || ""; } catch {}
    setSession({name: u.displayName || u.email, phone, email: u.email}); toast("Signed in"); afterLogin();
  } catch (err) { toast(authMsg(err), 6000); }
}
async function cloudAdminLogin(f) {
  try {
    const u = (await CLOUD.m.signInWithEmailAndPassword(CLOUD.auth, f.email.trim(), f.pw)).user;
    if (!isAdminEmail(u.email)) { await CLOUD.m.signOut(CLOUD.auth); return toast("That account is not an admin account", 6000); }
    adminOn = true; sessionStorage.setItem("ff_admin", "1"); setSession({guest: true, admin: true, name: "Admin", email: u.email, phone: ""});
    startAdminListeners(); syncCatalogue(); location.hash = "admin"; renderAdmin(); toast("Welcome back");
  } catch (err) { toast(authMsg(err), 6000); }
}
function watchAuth() {
  CLOUD.m.onAuthStateChanged(CLOUD.auth, u => {
    if (u && isAdminEmail(u.email)) { startAdminListeners(); syncCatalogue(); }
    else if (adminOn) { adminOn = false; sessionStorage.removeItem("ff_admin"); if (session && session.admin) setSession(null); }
  });
}
function cloudStatusHtml() {
  if (CLOUD.on) return '<b>✓ Online mode:</b> changes are saved for every customer. <button class="link" data-act="testCloud">Test saving</button>';
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg || !cfg.apiKey) return "<b>⚠ Online saving is OFF.</b> firebase-config.js is empty, so your edits are saved only in this browser and customers on other devices will not see them. Follow ONLINE-SETUP.txt.";
  return "<b>⚠ Could not connect to Firebase.</b> Check the values in firebase-config.js and your internet connection. " + esc(CLOUD.err || "");
}
async function testCloud() {
  try { await CLOUD.m.setDoc(cdoc("site", "_test"), {t: Date.now()}); const d = await CLOUD.m.getDoc(cdoc("site", "_test")); toast(d.exists() ? "Saving to the cloud works ✓" : "Saved, but could not read it back", 6000); }
  catch (e) { toast("Cloud saving FAILED: " + (e.code || e.message), 9000); }
}
function addReview(r) { if (CLOUD.on) { r.id = "r" + Date.now() + Math.random().toString(36).slice(2, 5); cset("reviews", r.id, r); } reviews.push(r); }

/* Photos live in IndexedDB (much larger than localStorage); products and settings keep only small "idb:" references. */
const IDB = {db: null, cache: {}};
function idbOpen() { return new Promise(res => { try { const r = indexedDB.open("ff-images", 1); r.onupgradeneeded = () => r.result.createObjectStore("img"); r.onsuccess = () => { IDB.db = r.result; res(); }; r.onerror = () => res(); } catch { res(); } }); }
function idbAll() { return new Promise(res => { if (!IDB.db) return res(); const out = {}, c = IDB.db.transaction("img").objectStore("img").openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else { IDB.cache = out; res(); } }; c.onerror = () => res(); }); }
function idbPut(k, v) { IDB.cache[k] = v; if (!IDB.db) return Promise.resolve(false); return new Promise(res => { const tx = IDB.db.transaction("img", "readwrite"); tx.objectStore("img").put(v, k); tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => res(false); }); }
function idbDel(k) { if (typeof k !== "string" || !k.startsWith("idb:")) return; delete IDB.cache[k]; if (CLOUD.on) cdel("images", k); if (IDB.db) IDB.db.transaction("img", "readwrite").objectStore("img").delete(k); }
const resolveImg = v => (typeof v === "string" && v.startsWith("idb:")) ? (IDB.cache[v] || "") : v;
const freeImgs = p => (p?.imgs || []).forEach(idbDel);
async function storeImg(prefix, url) { const id = "idb:" + prefix + "-" + Date.now() + Math.random().toString(36).slice(2, 6); if (CLOUD.on) { if (!(await cset("images", id, {d: url}))) return null; IDB.cache[id] = url; return id; } return (await idbPut(id, url)) ? id : url; }
const imgs = p => (p.imgs && p.imgs.length) ? (p.imgs.map(resolveImg).filter(Boolean).length ? p.imgs.map(resolveImg).filter(Boolean) : [0, 1, 2].map(i => art(p, i))) : [0, 1, 2].map(i => art(p, i));

/* ========= data ========= */
/* Bump CATALOGUE_V whenever the product list below changes: every browser and the online shop then switch to this list. */
const CATALOGUE_V = 6;
const seed = () => [
  ["Scarlet Medallion Mini Dress", "Crochet dresses", 48000, "A halter-neck crochet mini dress in rich scarlet red, with open medallion work and a scalloped hem. Wear it over a slip or swimwear.", ["Scarlet red"], ["S", "M", "L", "XL"], 6, "scarlet-mini-dress", 6],
  ["Coral Crochet Halter Dress", "Crochet dresses", 38000, "A fitted coral crochet dress with a tie-back halter neck and open stripe detail at the waist.", ["Coral"], ["S", "M", "L", "XL"], 6, "coral-halter-dress", 11],
  ["Sky Cloud Chunky Sweater", "Sweaters", 35000, "A cropped chunky-knit sweater in soft sky blue, decorated with fluffy white cloud patches. Warm, cosy and playful.", ["Sky blue"], ["S", "M", "L", "XL"], 8, "sky-cloud-sweater", 12],
  ["Lilac Crochet Shoulder Bag", "Crochet bags", 22000, "A roomy hand-crocheted shoulder bag in lilac purple with a wide, comfortable strap. Sturdy stitches that hold their shape.", ["Lilac purple"], ["One size"], 10, "lilac-shoulder-bag", 10],
  ["Sunshine Open-Knit Crop Top", "Wool tops", 16000, "A bright yellow open-knit crop top with long flared sleeves. Layer it over a vest top for an easy, breezy look.", ["Yellow"], ["S", "M", "L"], 10, "yellow-crop-top", 13],
  ["Striped Crochet Tube Top", "Wool tops", 14000, "A fitted crochet tube top in soft stripes that fade from cream to chocolate brown, with ribbed edges.", ["Cream to brown stripes"], ["XS", "S", "M", "L"], 10, "striped-tube-top", 9],
  ["Green Scarf & Beanie", "Accessories", 18000, "A chunky ribbed crochet scarf and matching beanie in olive green, sold together as a set. Soft, thick and warm.", ["Olive green"], ["One size"], 12, "green-scarf-beanie-set", 5],
  ["White Crochet Leg Warmers", "Accessories", 12000, "Slouchy ribbed crochet leg warmers in clean white. Wear them over boots, trainers or jeans.", ["White"], ["One size"], 12, "leg-warmers", 4],
  ["Cat Paw Fingerless Gloves", "Accessories", 9000, "Cute cream fingerless gloves with burgundy paw pads and a heart on each palm.", ["Cream and burgundy"], ["One size"], 15, "cat-paw-gloves", 3],
  ["Spider Fingerless Gloves", "Accessories", 8000, "Black fingerless gloves with a white spider motif, crocheted in soft, stretchy yarn.", ["Black and white"], ["One size"], 15, "spider-gloves", 2],
  ["Crochet Hair Bows", "Accessories", 5000, "Two hand-crocheted hair bows, one cream and one chocolate brown. Easy to clip into place.", ["Cream", "Chocolate brown"], ["One size"], 25, "hair-bows", 8],
  ["Crochet Ruffle Scrunchies", "Accessories", 6000, "Four soft crochet ruffle scrunchies in grey, black, blue and pink-red. Gentle on hair.", ["Grey, black, blue and pink-red"], ["One size"], 25, "scrunchies-set", 7],
  ["Crochet Rainbow Scrunchies", "Accessories", 7500, "A bright pack of hand-crocheted ruffle scrunchies in mixed colours and two-tone edges.", ["Mixed colours"], ["One size"], 25, "scrunchies-rainbow", 14],
  ["Satin Bonnet", "Accessories", 4500, "Smooth satin sleeping bonnets with an elastic band that protect your hair and keep its shine overnight.", ["Champagne"], ["One size"], 25, "satin-bonnet", 1],
  ["Satin Hair Bows", "Accessories", 4000, "Big, soft satin hair bows with a smooth finish. Clip one in for an instant elegant look.", ["Red", "Hot pink", "Blush", "Lilac"], ["One size"], 25, "satin-hair-bows", 15],
  ["Satin Scrunchies", "Accessories", 3000, "Silky satin scrunchies that are gentle on your hair and keep their shine. Available in many colours.", ["Royal blue", "Champagne", "Orange", "Purple", "Red", "Silver", "Blush", "Gold", "Ivory", "Olive green", "Pink", "Yellow", "Lilac", "Black", "Brown", "Teal", "Turquoise", "Periwinkle"], ["One size"], 40, "satin-scrunchies", 16]
].map((a, i) => ({id: i + 1, name: a[0], cat: a[1], price: a[2], disc: 0, desc: a[3], colors: a[4], sizes: a[5], stock: a[6], sold: 0, added: a[8], imgs: ["images/products/" + a[7] + ".jpg"]}));
const seedReviews = () => [];
let products = (load("ff_seedv", 0) === CATALOGUE_V && load("ff_products", null)) || seed();
save("ff_seedv", CATALOGUE_V);
let reviews = load("ff_reviews", null) || seedReviews();
let orders = load("ff_orders", []);
let customReqs = load("ff_custom", []);
let subs = load("ff_subs", []);
let cart = load("ff_cart", []);
products.forEach(p => { if ("old" in p) { if (p.old) { p.disc = Math.round((1 - p.price / p.old) * 100); p.price = p.old; } else p.disc = p.disc || 0; delete p.old; } });
function eff(p) { return p.disc ? Math.round(p.price * (100 - p.disc) / 100) : p.price; }
const persistNow = () => { if (CLOUD.on) return; save("ff_products", products); save("ff_reviews", reviews); save("ff_orders", orders); save("ff_custom", customReqs); save("ff_subs", subs); save("ff_cart", cart); };
let _pt;
const persist = () => { clearTimeout(_pt); _pt = setTimeout(persistNow, 350); };
addEventListener("pagehide", persistNow);
persistNow();

const avg = pid => { const r = reviews.filter(x => x.pid === pid); return r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0; };
const stars = n => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
const byId = id => products.find(p => p.id === +id);

/* ========= product cards ========= */
function card(p) {
  const newest = [...products].sort((a, b) => b.added - a.added).slice(0, 4).some(x => x.id === p.id);
  const a = avg(p.id);
  return `<article class="card" data-act="open" data-id="${p.id}" tabindex="0" role="button" aria-label="View ${esc(p.name)}">
    <img src="${imgs(p)[0]}" alt="${esc(p.name)}" loading="lazy">
    <div class="in"><div>${newest ? '<span class="badge">New</span>' : ""}${p.disc ? `<span class="badge">-${p.disc}%</span>` : ""}${p.stock <= 0 ? '<span class="badge">Sold out</span>' : ""}</div>
    <h3>${esc(p.name)}</h3><span class="muted">${esc(p.cat)}</span>
    ${a ? `<span class="stars" aria-label="${a.toFixed(1)} out of 5">${stars(a)}</span>` : ""}
    <span class="price">${money(eff(p))}${p.disc ? `<s>${money(p.price)}</s>` : ""}</span></div></article>`;
}

/* ========= views ========= */
const VIEWS = ["home","shop","about","custom","track","info","contact","checkout","admin","account"];
function route() {
  let v = location.hash.slice(1) || "home";
  if (!VIEWS.includes(v)) v = "home";
  if (v === "checkout" && !session) { sessionStorage.setItem("ff_next", "checkout"); location.hash = "account"; return; }
  $$(".view").forEach(s => s.classList.toggle("on", s.id === "v-" + v));
  $$("nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + v));
  $("#nav").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
  closeCart(); closeModal(); window.scrollTo({top: 0, behavior: "instant"});
  if (v === "home") renderHome();
  if (v === "shop") { renderShop(); onlySale = false; }
  if (v === "checkout") renderCheckout();
  if (v === "admin") renderAdmin();
  if (v === "account") renderAccount();
}

function renderHome() {
  const top = [...products].sort((a, b) => b.added - a.added);
  $("#homeCats").innerHTML = CATS.map(c => `<button class="cat" data-act="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
  $("#newGrid").innerHTML = top.slice(0, 4).map(card).join("");
  $("#bestGrid").innerHTML = [...products].sort((a, b) => b.sold - a.sold).slice(0, 4).map(card).join("");
  const sale = products.filter(p => p.disc).length;
  $("#offers").innerHTML = `<div><h3>Made for you</h3><p>Choose your own colour and size on any custom order.</p></div>
    ${sale ? `<div><h3>${sale} pieces on sale</h3><p>Selected pieces are reduced while stock lasts.</p><a class="btn sm" href="#shop" data-act="sale">See sale items</a></div>` : `<div><h3>New pieces weekly</h3><p>Follow us on Instagram to see new handmade pieces first.</p><a class="btn sm" href="#shop">Browse the shop</a></div>`}
    <div><h3>Bundle and save</h3><p>Order a beanie and scarf set, or three scrunchies, and pay less than buying separately.</p></div>`;
  const rv = [...reviews].reverse().slice(0, 3);
  $("#homeReviews").innerHTML = !rv.length ? '<p class="muted">Reviews from our customers will appear here.</p>' : rv.map(r => `<div class="rev"><span class="stars">${stars(r.rating)}</span><p>${esc(r.text)}</p><b>${esc(r.name)}</b><div class="muted">on ${esc(byId(r.pid)?.name || "a Flourish piece")}</div></div>`).join("");
}

function fillSelect(sel, label, items) {
  const cur = sel.value;
  sel.innerHTML = `<option value="">${label}</option>` + items.map(i => `<option>${esc(i)}</option>`).join("");
  sel.value = items.includes(cur) ? cur : "";
}
let onlySale = false;
function renderShop() {
  fillSelect($("#fCat"), "All categories", CATS);
  const SZ = [...SIZES, "S/M", "L/XL", "One size"]; fillSelect($("#fSize"), "Any size", [...new Set(products.flatMap(p => p.sizes))].sort((a, b) => (SZ.indexOf(a) < 0 ? 99 : SZ.indexOf(a)) - (SZ.indexOf(b) < 0 ? 99 : SZ.indexOf(b))));
  fillSelect($("#fColor"), "Any colour", [...new Set(products.flatMap(p => p.colors))].sort());
  const q = $("#q").value.trim().toLowerCase(), cat = $("#fCat").value, size = $("#fSize").value, col = $("#fColor").value, max = +$("#fPrice").value;
  const list = products.filter(p => (!q || (p.name + p.desc + p.cat).toLowerCase().includes(q)) && (!cat || p.cat === cat) && (!size || p.sizes.includes(size)) && (!col || p.colors.includes(col)) && (!max || eff(p) <= max) && (!onlySale || p.disc));
  $("#count").textContent = `${list.length} item${list.length === 1 ? "" : "s"}` + (onlySale ? " on sale" : "");
  $("#shopGrid").innerHTML = list.length ? list.map(card).join("") : "<p>No products match. Try clearing a filter.</p>";
}
["#q","#fCat","#fSize","#fColor","#fPrice"].forEach(s => $(s).addEventListener("input", () => { onlySale = false; renderShop(); }));

/* ========= product modal ========= */
let sel = {};
function openProduct(id) {
  const p = byId(id); if (!p) return;
  sel = {id: p.id, color: p.colors[0], size: p.sizes[0], qty: 1, img: 0};
  drawProduct();
  $("#modal").hidden = false; document.body.style.overflow = "hidden";
}
function drawProduct() {
  const p = byId(sel.id), im = imgs(p), rv = reviews.filter(r => r.pid === p.id), a = avg(p.id);
  $("#mbox").innerHTML = `<button class="mclose" data-act="closeModal" aria-label="Close">✕</button>
  <div class="pd"><div><img src="${im[sel.img] || im[0]}" alt="${esc(p.name)}"><div class="thumbs">${im.map((s, i) => `<img src="${s}" alt="Photo ${i + 1}" data-act="thumb" data-i="${i}" class="${i === sel.img ? "on" : ""}">`).join("")}</div></div>
  <div><span class="muted">${esc(p.cat)}</span><h2 style="margin:.1em 0 .3em">${esc(p.name)}</h2>
  <p class="price" style="font-size:1.3rem">${money(eff(p))}${p.disc ? `<s>${money(p.price)}</s> <span class="badge">-${p.disc}%</span>` : ""}</p>
  ${a ? `<p class="stars">${stars(a)} <span class="muted">(${rv.length})</span></p>` : ""}
  <p>${esc(p.desc)}</p>
  <b>Colour: ${esc(sel.color)}</b><div class="opts">${p.colors.map(c => `<button data-act="pcolor" data-v="${esc(c)}" class="${c === sel.color ? "on" : ""}">${esc(c)}</button>`).join("")}</div>
  <b>Size: ${esc(sel.size)}</b> <a href="#info" class="muted" style="font-size:.9rem">Size guide</a><div class="opts">${p.sizes.map(s => `<button data-act="psize" data-v="${esc(s)}" class="${s === sel.size ? "on" : ""}">${esc(s)}</button>`).join("")}</div>
  <div class="qty"><button data-act="pq" data-d="-1" aria-label="Fewer">−</button><span>${sel.qty}</span><button data-act="pq" data-d="1" aria-label="More">+</button>
  <span class="muted">${p.stock > 0 ? p.stock + " in stock" : "Sold out"}</span></div><br>
  <button class="btn" data-act="addCart" ${p.stock <= 0 ? "disabled" : ""}>${p.stock > 0 ? "Add to cart" : "Sold out"}</button></div></div>
  <h3 style="margin:1.5rem 0 .5rem;font-size:1.6rem">Reviews</h3>
  ${rv.length ? rv.map(r => `<div class="rev" style="margin-bottom:.5rem"><span class="stars">${stars(r.rating)}</span> <b>${esc(r.name)}</b><p style="margin:0">${esc(r.text)}</p></div>`).join("") : '<p class="muted">No reviews yet. Be the first.</p>'}
  <form class="form" id="revForm" data-id="${p.id}"><label>Your name<input name="name" required maxlength="40"></label>
  <label>Rating<select name="rating"><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="2">2 stars</option><option value="1">1 star</option></select></label>
  <label class="full">Your review<textarea name="text" rows="2" required maxlength="500"></textarea></label><button class="btn sm">Post review</button></form>`;
}
function closeModal() { $("#modal").hidden = true; document.body.style.overflow = ""; }

/* ========= cart ========= */
const lineP = l => byId(l.id);
const subtotal = () => cart.reduce((s, l) => s + (lineP(l) ? eff(lineP(l)) : 0) * l.qty, 0);
function renderCart() {
  cart = cart.filter(l => lineP(l));
  $("#cartCount").textContent = cart.reduce((s, l) => s + l.qty, 0);
  $("#cartItems").innerHTML = cart.length ? cart.map((l, i) => { const p = lineP(l); return `<div class="ci"><img src="${imgs(p)[0]}" alt="">
    <div><b>${esc(p.name)}</b><div class="muted">${esc(l.color)} · ${esc(l.size)}</div><div>${money(eff(p) * l.qty)}</div>
    <div class="qty"><button data-act="cq" data-i="${i}" data-d="-1" aria-label="Fewer">−</button><span>${l.qty}</span><button data-act="cq" data-i="${i}" data-d="1" aria-label="More">+</button>
    <button class="link" data-act="rm" data-i="${i}">Remove</button></div></div></div>`; }).join("") : '<p class="muted">Your cart is empty.</p>';
  $("#cartTotal").textContent = money(subtotal());
  $("#toCheckout").style.display = cart.length ? "" : "none";
  save("ff_cart", cart);
}
const openCart = () => { $("#drawer").hidden = false; renderCart(); };
const closeCart = () => { $("#drawer").hidden = true; };

/* ========= checkout ========= */
function renderCheckout() {
  const empty = !cart.length;
  $("#coForm").hidden = empty; if (!empty) $("#coDone").innerHTML = "";
  $("#coEmpty").innerHTML = empty && !$("#coDone").innerHTML ? 'Your cart is empty. <a href="#shop">Browse the shop</a>.' : "";
  if (empty) return;
  $("#coSummary").innerHTML = cart.map(l => `<div><span>${esc(lineP(l).name)} (${esc(l.color)}, ${esc(l.size)}) × ${l.qty}</span><span>${money(eff(lineP(l)) * l.qty)}</span></div>`).join("")
    + `<div><span>Subtotal</span><span>${money(subtotal())}</span></div><div class="t"><span>Total</span><span>${money(subtotal())}</span></div>`;
  if (session && !session.guest) { const f = $("#coForm"); [["name", session.name], ["email", session.email], ["phone", session.phone]].forEach(([k, v]) => { if (f[k] && !f[k].value && v) f[k].value = v; }); }
  $("#payNote").innerHTML = payNoteHtml();
  payInfo();
}
function payNoteHtml(oid) {
  const b = BRAND.bank;
  return `<div class="paynote" role="alert"><p class="pn-title">IMPORTANT: HOW TO PAY</p>
    <p><b>1. Pay the total to this account:</b></p>
    <p class="pn-acct"><b>${esc(b.name)}</b><br><b>${esc(b.account)}</b><br><b>${esc(b.holder)}</b></p>
    <p><b>2. Then SEND YOUR PROOF OF PAYMENT and your ORDER${oid ? " (order number " + esc(oid) + ")" : ""} on WhatsApp to ${esc(BRAND.phone)}.</b></p>
    <p class="pn-warn"><b>Your order is NOT confirmed until we receive your proof of payment.</b></p></div>`;
}
function payInfo() {
  const m = $("input[name=pay]:checked").value, b = BRAND.bank;
  $("#payInfo").innerHTML = m === "Bank transfer" ? `Use the account details in the red box above, then <b>send your proof of payment on WhatsApp</b>.`
    : "After you place the order we will send a secure Paystack payment link to your email and WhatsApp. We never see or store your card details.";
}
$("#coForm").addEventListener("change", renderCheckout);
$("#coForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  for (const l of cart) { const p = lineP(l); if (p.stock < l.qty) return toast(`Only ${p.stock} left of ${p.name}. Please update your cart.`); }
  const id = CLOUD.on ? "FF-" + Math.random().toString(36).slice(2, 8).toUpperCase() : "FF-" + (1001 + orders.length);
  const o = {id, date: new Date().toISOString(), name: f.name, phone: f.phone, email: f.email, note: f.note, pay: f.pay, status: 0, uid: (CLOUD.on && CLOUD.auth.currentUser) ? CLOUD.auth.currentUser.uid : "",
    items: cart.map(l => ({id: l.id, name: lineP(l).name, color: l.color, size: l.size, qty: l.qty, price: eff(lineP(l))})), total: subtotal()};
  if (CLOUD.on) { if (!(await cloudOrder(o))) return; } else { cart.forEach(l => { const p = lineP(l); p.stock -= l.qty; p.sold += l.qty; }); orders.push(o); }
  cart = []; persist(); renderCart(); e.target.reset();
  const msg = encodeURIComponent(`Hello Flourish Fashion, this is my PROOF OF PAYMENT for order ${o.id}.\nName: ${o.name}\nItems: ${o.items.map(i => `${i.name} (${i.color}, ${i.size}) x${i.qty}`).join("; ")}\nTotal: ${money(o.total)}\nPaid by: ${o.pay}. I am attaching my payment screenshot.`);
  $("#coForm").hidden = true; $("#coEmpty").innerHTML = "";
  $("#coDone").innerHTML = `<div class="summary"><h2 style="margin-top:0">Thank you, ${esc(o.name)}!</h2><p>Your order number is <b>${o.id}</b>. Keep it to track your order.</p><p>Total: <b>${money(o.total)}</b> · Payment: ${esc(o.pay)}</p>
    ${payNoteHtml(o.id)}
    <a class="btn" target="_blank" rel="noopener" href="https://wa.me/${BRAND.whatsapp}?text=${msg}">Send proof of payment on WhatsApp</a> <a class="btn ghost" href="#track">Track order</a></div>`;
});

/* ========= forms: custom, newsletter, track, reviews ========= */
$("#customSize").innerHTML = SIZES.map(s => `<option>${s}</option>`).join("") + "<option>Custom measurements</option>";
$("#customForm").addEventListener("submit", e => {
  e.preventDefault();
  const r = Object.fromEntries(new FormData(e.target)); r.date_sent = new Date().toISOString(); r.ref = "CU-" + (CLOUD.on ? Math.random().toString(36).slice(2, 7).toUpperCase() : 101 + customReqs.length);
  if (CLOUD.on) cset("customs", r.ref, r); else { customReqs.push(r); persist(); } e.target.reset();
  toast("Request sent. Your reference is " + r.ref);
  window.open(`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(`Hello Flourish Fashion, custom request ${r.ref}: ${r.item}, ${r.color}, size ${r.size}. ${r.design}`)}`, "_blank", "noopener");
});
$("#newsForm").addEventListener("submit", e => {
  e.preventDefault(); const m = $("#newsEmail").value.trim().toLowerCase();
  if (CLOUD.on) cset("subs", encodeURIComponent(m), {email: m, date: new Date().toISOString()}, true); else { if (!subs.includes(m)) subs.push(m); persist(); } e.target.reset(); toast("You are subscribed. Welcome!");
});
$("#trackForm").addEventListener("submit", async e => {
  e.preventDefault();
  const id = $("#tId").value.trim().toUpperCase(), c = $("#tContact").value.trim().toLowerCase();
  let o = null;
  if (CLOUD.on) {
    try { const d = await CLOUD.m.getDoc(cdoc("tracks", id)); if (d.exists()) { const t = d.data(), k1 = await hashPw(c, "ff"), k2 = await hashPw(c.replace(/\s/g, ""), "ff"); if (t.keys.includes(k1) || t.keys.includes(k2)) o = {id, ...t}; } } catch (err) { console.warn(err); }
  } else o = orders.find(x => x.id === id && (x.email.toLowerCase() === c || x.phone.replace(/\s/g, "") === c.replace(/\s/g, "")));
  $("#trackResult").innerHTML = o ? `<h2>Order ${o.id}</h2><p>Placed ${new Date(o.date).toLocaleDateString("en-NG", {dateStyle: "long"})} · ${money(o.total)}</p>
    <div class="steps">${STATUS.map((s, i) => `<span class="${i <= o.status ? "done" : ""}">${s}</span>`).join("")}</div>
    <p>Current status: <b>${STATUS[o.status]}</b></p>` : "<p>We could not find that order. Check the order number and the phone or email you used.</p>";
});

/* ========= admin (front-end demo: see note in chat about real security) ========= */
let adminOn = sessionStorage.getItem("ff_admin") === "1", adminTab = "prod", editId = null;
$("#loginForm").addEventListener("submit", e => {
  e.preventDefault();
  if (CLOUD.on) return toast("Log out, then use the Admin tab on the welcome screen.", 5000);
  if ($("#adminPw").value === ADMIN_PW) { adminOn = true; sessionStorage.setItem("ff_admin", "1"); $("#adminPw").value = ""; renderAdmin(); } else toast("Incorrect password");
});
$("#logout").addEventListener("click", () => { acctTab = "in"; adminOn = false; sessionStorage.removeItem("ff_admin"); if (CLOUD.on) CLOUD.m.signOut(CLOUD.auth); setSession(null); renderAdmin(); });
$$(".tabs [data-t]").forEach(b => b.addEventListener("click", () => { adminTab = b.dataset.t; editId = null; renderAdmin(); }));
function renderAdmin() {
  $("#loginForm").hidden = adminOn; $("#adminBox").hidden = !adminOn; $("#cloudStatus").innerHTML = cloudStatusHtml();
  if (!adminOn) return;
  $$(".tabs [data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === adminTab));
  const B = $("#adminBody");
  if (adminTab === "prod") {
    const e = products.find(p => p.id === editId) || {name: "", cat: CATS[0], price: "", disc: 0, stock: "", colors: [], sizes: [], desc: ""};
    B.innerHTML = `${CLOUD.on && products.length ? '<p class="muted">Online shop: <button class="link" data-act="resetCatalog">Reset the shop to my 14 products</button> (this removes any other products and restores the original prices).</p>' : ""}${CLOUD.on && !products.length ? '<h2>Your online shop is empty</h2><button class="btn" data-act="seedCloud">Add my catalogue</button>' : ""}<h2>${editId ? "Edit product" : "Add product"}</h2>
    <form class="form" id="pForm"><label>Name<input name="name" required value="${esc(e.name)}"></label>
    <label>Category<select name="cat">${CATS.map(c => `<option ${c === e.cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
    <label>Full price (₦)<input type="number" min="0" name="price" required value="${esc(e.price)}"></label>
    <label>Discount % (0 for none)<input type="number" min="0" max="90" name="disc" value="${e.disc || 0}"></label>
    <label>Stock<input type="number" min="0" name="stock" required value="${esc(e.stock)}"></label>
    <label>Photos (optional)<input type="file" name="photos" accept="image/*" multiple></label>
    <label class="full">Colours (comma separated)<input name="colors" required value="${esc(e.colors.join(", "))}" placeholder="Cream, Pink, Sage"></label>
    <label class="full">Sizes (comma separated)<input name="sizes" required value="${esc(e.sizes.join(", "))}" placeholder="S, M, L or One size"></label>
    <label class="full">Description<textarea name="desc" rows="3" required>${esc(e.desc)}</textarea></label>
    <button class="btn">${editId ? "Save changes" : "Add product"}</button> ${editId ? '<button type="button" class="btn ghost" data-act="cancelEdit">Cancel</button>' : ""}</form>
    <h2>Discounts</h2><form class="form" id="bulkForm"><label>Category<select name="cat"><option value="">All categories</option>${CATS.map(c => `<option>${esc(c)}</option>`).join("")}</select></label><label>Discount % (0 removes discounts)<input type="number" name="pct" min="0" max="90" required></label><button class="btn sm full">Apply discount to category</button></form>
    <h2>All products</h2><div class="scroll"><table><tr><th>Product</th><th>Full price</th><th>Discount %</th><th>Stock</th><th>Sold</th><th></th></tr>
    ${products.map(p => `<tr><td>${esc(p.name)}</td><td><input type="number" min="0" value="${p.price}" data-act="setPrice" data-id="${p.id}"></td><td><input type="number" min="0" max="90" value="${p.disc || 0}" data-act="setDisc" data-id="${p.id}"></td><td><input type="number" min="0" value="${p.stock}" data-act="setStock" data-id="${p.id}"></td><td>${p.sold}</td>
    <td><button class="link" data-act="open" data-id="${p.id}">Preview</button> <button class="link" data-act="edit" data-id="${p.id}">Edit</button> <button class="link" data-act="del" data-id="${p.id}">Delete</button></td></tr>`).join("")}</table></div>`;
    $("#pForm").addEventListener("submit", saveProduct);
  } else if (adminTab === "ord") {
    B.innerHTML = `<h2>Orders (${orders.length})</h2><div class="scroll"><table><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr>
    ${[...orders].reverse().map(o => `<tr><td>${o.id}<br><span class="muted">${new Date(o.date).toLocaleDateString()}</span></td><td style="white-space:normal">${esc(o.name)}<br>${esc(o.phone)}<br>${esc(o.email)}${o.note ? "<br><i>" + esc(o.note) + "</i>" : ""}</td><td style="white-space:normal">${o.items.map(i => `${esc(i.name)} (${esc(i.color)}, ${esc(i.size)}) ×${i.qty}`).join("<br>")}</td><td>${money(o.total)}</td><td>${esc(o.pay)}</td>
    <td><select data-act="status" data-id="${o.id}">${STATUS.map((s, i) => `<option value="${i}" ${i === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("") || '<tr><td colspan="6">No orders yet.</td></tr>'}</table></div>`;
  } else if (adminTab === "cus") {
    const m = {}; orders.forEach(o => { const k = o.email.toLowerCase(); (m[k] = m[k] || {name: o.name, phone: o.phone, email: o.email, n: 0, spent: 0, items: []}); m[k].n++; m[k].spent += o.total; o.items.forEach(i => m[k].items.push(i.name)); });
    B.innerHTML = `<h2>Customers and purchases</h2><div class="scroll"><table><tr><th>Customer</th><th>Contact</th><th>Orders</th><th>Spent</th><th>Bought</th></tr>
    ${Object.values(m).map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.email)}<br>${esc(c.phone)}</td><td>${c.n}</td><td>${money(c.spent)}</td><td style="white-space:normal">${[...new Set(c.items)].map(esc).join(", ")}</td></tr>`).join("") || '<tr><td colspan="5">No customers yet.</td></tr>'}</table></div>
    <h2>Newsletter subscribers (${subs.length})</h2><p>${subs.map(esc).join(", ") || "None yet."}</p>`;
  } else {
    B.innerHTML = `<h2>Custom requests (${customReqs.length})</h2><div class="scroll"><table><tr><th>Ref</th><th>Customer</th><th>Request</th></tr>
    ${[...customReqs].reverse().map(r => `<tr><td>${esc(r.ref)}</td><td>${esc(r.name)}<br>${esc(r.phone)}<br>${esc(r.email)}</td><td style="white-space:normal">${esc(r.item)}, ${esc(r.color)}, size ${esc(r.size)}${r.date ? ", needed by " + esc(r.date) : ""}<br>${esc(r.design)}</td></tr>`).join("") || '<tr><td colspan="3">None yet.</td></tr>'}</table></div>`;
  }
}
const readImg = (f, max = 700) => new Promise(res => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * k; c.height = im.height * k; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); let q = .8, u = c.toDataURL("image/jpeg", q); while (u.length > 900000 && q > .4) { q -= .1; u = c.toDataURL("image/jpeg", q); } res(u); }; im.onerror = () => res(null); im.src = r.result; }; r.readAsDataURL(f); });
async function saveProduct(e) {
  e.preventDefault();
  const f = new FormData(e.target), list = s => f.get(s).split(",").map(x => x.trim()).filter(Boolean);
  const photos = (await Promise.all([...f.getAll("photos")].filter(x => x.size).map(x => readImg(x)))).filter(Boolean);
  const ids = []; for (const u of photos) { const nid = await storeImg("prod", u); if (nid) ids.push(nid); }
  const data = {name: f.get("name").trim(), cat: f.get("cat"), price: +f.get("price"), disc: Math.min(90, Math.max(0, +f.get("disc") || 0)), stock: +f.get("stock"), colors: list("colors"), sizes: list("sizes"), desc: f.get("desc").trim()};
  if (editId) { const p = byId(editId); Object.assign(p, data); if (ids.length) { freeImgs(p); p.imgs = ids; } }
  else products.push({...data, id: Math.max(0, ...products.map(p => p.id)) + 1, sold: 0, added: Math.max(0, ...products.map(p => p.added)) + 1, imgs: ids});
  cloudProd(editId ? byId(editId) : products[products.length - 1]); persist(); toast(editId ? "Product updated" : "Product added"); editId = null; renderAdmin();
}

/* ========= static content ========= */
$("#faq").innerHTML = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
$("#contactList").innerHTML = [
  [`https://wa.me/${BRAND.whatsapp}`, "WhatsApp: chat with us", true],
  [BRAND.instagram, "Instagram", true], [BRAND.facebook, "Facebook", true], [BRAND.tiktok, "TikTok", true],
  [BRAND.email && `mailto:${BRAND.email}`, "Email: " + BRAND.email, false],
  [BRAND.phone && `tel:${BRAND.phone.replace(/\s/g, "")}`, "Phone: " + BRAND.phone, false]
].filter(x => x[0]).map(([u, t, ext]) => `<li><a href="${esc(u)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(t)}</a></li>`).join("");
$("#socials").innerHTML = [["Instagram", BRAND.instagram], ["Facebook", BRAND.facebook], ["TikTok", BRAND.tiktok], ["WhatsApp", "https://wa.me/" + BRAND.whatsapp]].filter(x => x[1]).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("");
$("#yr").textContent = new Date().getFullYear();

/* ========= global events ========= */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-act]"); if (!t) return;
  const a = t.dataset.act, id = t.dataset.id;
  if (a === "open") openProduct(id);
  else if (a === "closeModal") closeModal();
  else if (a === "thumb") { sel.img = +t.dataset.i; drawProduct(); }
  else if (a === "pcolor") { sel.color = t.dataset.v; drawProduct(); }
  else if (a === "psize") { sel.size = t.dataset.v; drawProduct(); }
  else if (a === "pq") { sel.qty = Math.max(1, Math.min(byId(sel.id).stock || 1, sel.qty + +t.dataset.d)); drawProduct(); }
  else if (a === "addCart") {
    const l = cart.find(x => x.id === sel.id && x.color === sel.color && x.size === sel.size);
    const have = cart.filter(x => x.id === sel.id).reduce((s, x) => s + x.qty, 0);
    if (have + sel.qty > byId(sel.id).stock) return toast("Not enough stock for that quantity");
    l ? l.qty += sel.qty : cart.push({id: sel.id, color: sel.color, size: sel.size, qty: sel.qty});
    closeModal(); openCart(); toast("Added to cart");
  }
  else if (a === "cq") { const l = cart[+t.dataset.i]; l.qty += +t.dataset.d; if (l.qty < 1) cart.splice(+t.dataset.i, 1); else if (l.qty > lineP(l).stock) { l.qty = lineP(l).stock; toast("That is all we have in stock"); } renderCart(); }
  else if (a === "rm") { cart.splice(+t.dataset.i, 1); renderCart(); }
  else if (a === "cat") { $("#q").value = ""; onlySale = false; location.hash = "shop"; renderShop(); $("#fCat").value = t.dataset.cat; renderShop(); }
  else if (a === "sale") { onlySale = true; }
  else if (a === "signout") { acctTab = "in"; adminOn = false; sessionStorage.removeItem("ff_admin"); if (CLOUD.on) CLOUD.m.signOut(CLOUD.auth); setSession(null); location.hash = "home"; toast("You are logged out"); }
  else if (a === "atab") { acctTab = t.dataset.at; renderGate(); }
  else if (a === "testCloud") testCloud();
  else if (a === "resetCatalog") { if (confirm("Delete every product and restore the original 14? Your price and stock edits will be lost.")) { const keep = seed(); products.filter(p => !keep.some(k => k.id === p.id)).forEach(p => cloudProdDel(p.id)); products = keep; products.forEach(cloudProd); renderAdmin(); toast("Shop reset"); } }
  else if (a === "seedCloud") { products = seed(); products.forEach(cloudProd); renderAdmin(); toast("Sample products added"); }
  else if (a === "edit") { editId = +id; renderAdmin(); window.scrollTo({top: 0, behavior: "instant"}); }
  else if (a === "cancelEdit") { editId = null; renderAdmin(); }
  else if (a === "del") { if (confirm("Delete this product?")) { freeImgs(byId(id)); products = products.filter(p => p.id !== +id); cloudProdDel(id); persist(); renderAdmin(); } }
});
document.addEventListener("change", async e => {
  const t = e.target, a = t.dataset?.act; if (!a) return;
  if (a === "setPrice") { byId(t.dataset.id).price = Math.max(0, +t.value); cloudProd(byId(t.dataset.id)); persist(); toast("Price updated"); }
  if (a === "setDisc") { byId(t.dataset.id).disc = Math.min(90, Math.max(0, +t.value || 0)); cloudProd(byId(t.dataset.id)); persist(); toast("Discount updated"); }
  if (a === "setStock") { byId(t.dataset.id).stock = Math.max(0, +t.value); cloudProd(byId(t.dataset.id)); persist(); toast("Stock updated"); }
  if (a === "status") { const o = orders.find(x => x.id === t.dataset.id); o.status = +t.value; applyStock(o); cloudOrderStatus(o); persist(); toast("Status updated"); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(); closeCart(); }
  if (e.key === "Enter" && e.target.matches(".card")) openProduct(e.target.dataset.id);
});
document.addEventListener("submit", e => {
  if (e.target.id !== "revForm") return;
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
  addReview({pid: +e.target.dataset.id, name: f.name.trim(), rating: +f.rating, text: f.text.trim(), date: new Date().toISOString().slice(0, 10)});
  persist(); drawProduct(); toast("Thank you for your review");
});
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
$("#cartBtn").addEventListener("click", openCart);
$("#acctBtn").addEventListener("click", () => { location.hash = "account"; });
$("#closeCart").addEventListener("click", closeCart);
$("#toCheckout").addEventListener("click", closeCart);
$("#burger").addEventListener("click", () => { const o = $("#nav").classList.toggle("open"); $("#burger").setAttribute("aria-expanded", o); });
/* ========= customer accounts ========= */
let users = load("ff_users", []);
let session = null; try { session = JSON.parse(sessionStorage.getItem("ff_session")); } catch {}
localStorage.removeItem("ff_session");
function setSession(x) { session = x; myOrdersLoaded = false; x ? sessionStorage.setItem("ff_session", JSON.stringify(x)) : sessionStorage.removeItem("ff_session"); renderAcctBtn(); updateGate(); }
async function hashPw(pw, salt) {
  const d = new TextEncoder().encode(salt + pw);
  if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest("SHA-256", d); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
  let h = 5381; for (const b of d) h = ((h << 5) + h + b) | 0; return "w" + h;
}
function renderAcctBtn() { $("#logoutBtn").hidden = !(session || adminOn); $("#dashBtn").hidden = !adminOn; $("#acctBtn").textContent = session ? (session.admin ? "Admin" : session.guest ? "Guest" : "Hi, " + session.name.split(" ")[0]) : "Sign in"; }
let acctTab = "in";
function renderAccount() {
  const B = $("#acctBox");
  if (session) {
    const mine = session.guest ? [] : CLOUD.on ? [...myOrders].reverse() : orders.filter(o => o.email.toLowerCase() === session.email.toLowerCase()).reverse();
    if (CLOUD.on && !session.guest && !myOrdersLoaded) { myOrdersLoaded = true; loadMyOrders(); }
    B.innerHTML = `<h1>${session.guest ? "Shopping as guest" : "My account"}</h1>
      <p>${session.guest ? "Create an account any time to keep your order history." : `Signed in as <b>${esc(session.name)}</b> (${esc(session.email)}).`}</p>
      <button class="btn ghost" data-act="signout">Sign out</button> ${cart.length ? '<a class="btn" href="#checkout">Go to checkout</a>' : '<a class="btn" href="#shop">Continue shopping</a>'}
      ${session.guest ? "" : `<h2>My orders</h2>` + (mine.length ? `<div class="scroll"><table><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th></tr>${mine.map(o => `<tr><td>${o.id}</td><td>${new Date(o.date).toLocaleDateString()}</td><td>${money(o.total)}</td><td>${STATUS[o.status]}</td></tr>`).join("")}</table></div>` : '<p class="muted">No orders yet.</p>')}`;
    return;
  }
  B.innerHTML = ""; updateGate();
}
function updateGate() { const show = !(session || adminOn); $("#gate").hidden = !show; if (show) renderGate(); }
function renderGate() {
  const t = (k, l) => `<button data-act="atab" data-at="${k}" class="${acctTab === k ? "on" : ""}">${l}</button>`;
  const form = acctTab === "up" ? `<form class="form" id="signupForm"><label>Full name<input name="name" required autocomplete="name"></label><label>Phone<input name="phone" required autocomplete="tel"></label><label class="full">Email<input type="email" name="email" required autocomplete="email"></label><label class="full">Password (6+ characters)<input type="password" name="pw" minlength="6" required autocomplete="new-password"></label><button class="btn full">Create account</button></form>`
    : acctTab === "ad" ? `<form class="form" id="gateAdmin">${CLOUD.on ? '<label class="full">Admin email<input type="email" name="email" required autocomplete="email"></label>' : ""}<label class="full">Admin password<input type="password" name="pw" required autocomplete="current-password"></label><button class="btn full">Enter as admin</button></form>`
    : `<form class="form" id="signinForm"><label class="full">Email<input type="email" name="email" required autocomplete="email"></label><label class="full">Password<input type="password" name="pw" required autocomplete="current-password"></label><button class="btn full">Sign in</button></form>`;
  $("#gate").innerHTML = `<div class="gate-art"><img src="images/welcome.jpg" alt="Flourish Fashion"><p>flourish in every look</p></div>
    <div class="gate-card"><img src="logo-dark.png" alt="Flourish Fashion" height="130"><h1>Welcome in</h1><p>Sign in to shop, or have a look around as a guest.</p>
    <div class="tabs">${t("in", "Sign in")}${t("up", "Create account")}${t("ad", "Admin")}</div>${form}
    ${acctTab === "ad" ? "" : '<p class="muted">or</p><button class="btn ghost" data-act="guest">Continue as guest</button>'}</div>`;
}
function afterLogin() { const n = sessionStorage.getItem("ff_next") || "home"; sessionStorage.removeItem("ff_next"); location.hash = n; if (n === "home" || location.hash === "#account") renderAccount(); }
document.addEventListener("click", e => { if (e.target.closest("[data-act=guest]")) { setSession({guest: true, name: "Guest", email: "", phone: ""}); toast("Continuing as guest"); afterLogin(); } });
document.addEventListener("submit", async e => {
  const id = e.target.id;
  if (id === "signupForm") {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), em = f.email.trim().toLowerCase();
    if (CLOUD.on) return cloudSignup(f, em);
    if (users.some(u => u.email === em)) return toast("That email already has an account. Please sign in.");
    const salt = Math.random().toString(36).slice(2);
    users.push({name: f.name.trim(), phone: f.phone.trim(), email: em, salt, hash: await hashPw(f.pw, salt)}); save("ff_users", users);
    setSession({name: f.name.trim(), phone: f.phone.trim(), email: em}); toast("Account created. Welcome!"); afterLogin();
  } else if (id === "signinForm") {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), u = users.find(x => x.email === f.email.trim().toLowerCase());
    if (CLOUD.on) return cloudSignin(f);
    if (!u || u.hash !== await hashPw(f.pw, u.salt)) return toast("Email or password is incorrect");
    setSession({name: u.name, phone: u.phone, email: u.email}); toast("Signed in"); afterLogin();
  } else if (id === "gateAdmin") {
    e.preventDefault();
    if (CLOUD.on) return cloudAdminLogin(Object.fromEntries(new FormData(e.target)));
    if (new FormData(e.target).get("pw") !== ADMIN_PW) return toast("Incorrect admin password");
    adminOn = true; sessionStorage.setItem("ff_admin", "1");
    setSession({guest: true, admin: true, name: "Admin", email: "", phone: ""});
    location.hash = "admin"; renderAdmin(); toast("Welcome back");
  } else if (id === "bulkForm") {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), pct = Math.min(90, Math.max(0, +f.pct));
    const hit = products.filter(p => !f.cat || p.cat === f.cat); hit.forEach(p => p.disc = pct); hit.forEach(cloudProd); persist(); renderAdmin(); toast(`Discount set on ${hit.length} products`);
  }
});
window.addEventListener("hashchange", route);
async function init() {
  updateGate();
  await idbOpen(); await idbAll();
  await cloudInit();
  if (CLOUD.on) { products = []; reviews = []; await cloudListen(); watchAuth(); }
  try { navigator.storage?.persist?.(); } catch {}
  const kv = $("#knitVideo");
  kv.addEventListener("loadeddata", () => { kv.hidden = false; $("#knitArt").hidden = true; });
  kv.load();
  renderAcctBtn(); updateGate(); renderCart(); route();
  window.__ready = true;
}
init().catch(e => { console.error(e); showFatal(e && e.message || e); });