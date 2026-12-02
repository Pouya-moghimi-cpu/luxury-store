
const products = [
    {
        id: 1,
        name: "Porsche Cayenne Electric",
        category: "cars",
        price: 245000,
        tag: "EXCLUSIVE",
        image: "./images/porsche.jpg",
        desc: "Track-bred precision with a naturally aspirated flat-six. Low mileage, full service history."
    },
    {
        id: 2,
        name: "Mercedes Benz B-Class",
        category: "cars",
        price: 178000,
        tag: "PREMIUM",
        image: "./images/mercedes.jpg",
        desc: "Hand-built V8 power in a long-hood grand tourer. Presented in immaculate condition."
    },
    {
        id: 3,
        name: "Rolex Submariner",
        category: "watches",
        price: 18500,
        tag: "COLLECTOR",
        image: "./images/rolex.jpg",
        desc: "The reference dive watch. Complete set with box and papers."
    },
    {
        id: 4,
        name: "Luxury Chronograph",
        category: "watches",
        price: 12500,
        tag: "LIMITED",
        image: "./images/chronograph.jpg",
        desc: "Limited-run chronograph with a mechanical movement and sapphire crystal."
    },
    {
        id: 5,
        name: "Gold Necklace",
        category: "jewelry",
        price: 8900,
        tag: "EXCLUSIVE",
        image: "./images/necklace.jpg",
        desc: "Solid 18k gold, hand-finished. A piece made to be passed down."
    },
    {
        id: 6,
        name: "Diamond Collection",
        category: "jewelry",
        price: 15200,
        tag: "RARE",
        image: "./images/diamonds.jpg",
        desc: "Certified stones in a handcrafted setting, with a grading report."
    }
];

const $ = id => document.getElementById(id);
const money = n => `$${n.toLocaleString("en-US")}`;

// safe storage (works even if blocked)
const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
};

let activeCategory = "all";
let cart = store.get("pl-cart", []);          // [{id, qty}]
let wishlist = new Set(store.get("pl-wish", []));
let modalProduct = null;

const grid = $("productsGrid");
const searchInput = $("searchInput");
const sortSelect = $("sortSelect");
const canHover = matchMedia("(hover: hover)").matches;

// ---------- PRODUCTS ----------

function renderProducts() {
    const search = searchInput.value.trim().toLowerCase();

    const list = products.filter(p =>
        (activeCategory === "all" || p.category === activeCategory) &&
        p.name.toLowerCase().includes(search)
    );

    if (sortSelect.value === "low") list.sort((a, b) => a.price - b.price);
    if (sortSelect.value === "high") list.sort((a, b) => b.price - a.price);

    grid.innerHTML = "";

    if (!list.length) {
        grid.innerHTML = `<div class="no-products">Nothing matches that search. Try another name or category.</div>`;
        return;
    }

    list.forEach((p, i) => {
        const card = document.createElement("article");
        card.className = "product-card";
        card.innerHTML = `
      <div class="product-image" data-view="${p.id}">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <span class="product-tag">${p.tag}</span>
        <button class="heart ${wishlist.has(p.id) ? "on" : ""}" data-wish="${p.id}" aria-label="Save ${p.name}">${wishlist.has(p.id) ? "♥" : "♡"}</button>
        <span class="quick">QUICK VIEW</span>
      </div>
      <div class="product-info">
        <span class="product-category">${p.category.toUpperCase()}</span>
        <h3>${p.name}</h3>
        <div class="product-bottom">
          <span class="product-price">${money(p.price)}</span>
          <button class="add-button" data-id="${p.id}">ADD TO BAG +</button>
        </div>
      </div>`;

        card.style.animation = `reveal .6s ease ${i * 0.08}s backwards`;

        if (canHover) {
            card.addEventListener("mousemove", e => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width;
                const y = (e.clientY - r.top) / r.height;
                card.style.setProperty("--mx", `${x * 100}%`);
                card.style.setProperty("--my", `${y * 100}%`);
                card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 6}deg) rotateY(${(x - 0.5) * 8}deg) translateY(-6px)`;
            });
            card.addEventListener("mouseleave", () => { card.style.transform = ""; });
        }

        grid.appendChild(card);
    });
}

document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelector(".filter.active").classList.remove("active");
        button.classList.add("active");
        activeCategory = button.dataset.category;
        renderProducts();
    });
});

searchInput.addEventListener("input", renderProducts);
sortSelect.addEventListener("change", renderProducts);

grid.addEventListener("click", event => {
    const wish = event.target.closest("[data-wish]");
    if (wish) {
        const id = Number(wish.dataset.wish);
        wishlist.has(id) ? wishlist.delete(id) : wishlist.add(id);
        store.set("pl-wish", [...wishlist]);
        const on = wishlist.has(id);
        wish.classList.toggle("on", on);
        wish.textContent = on ? "♥" : "♡";
        showToast(on ? "Saved to your wishlist." : "Removed from your wishlist.");
        return;
    }

    const add = event.target.closest(".add-button");
    if (add) return addToCart(Number(add.dataset.id));

    const view = event.target.closest("[data-view]");
    if (view) openModal(Number(view.dataset.view));
});

// ---------- CART ----------

const cartPanel = $("cartPanel");
const backdrop = $("cartBackdrop");

function openCart() { cartPanel.classList.add("open"); backdrop.classList.add("open"); }
function closeCart() { cartPanel.classList.remove("open"); backdrop.classList.remove("open"); }

$("cartButton").addEventListener("click", openCart);
$("closeCart").addEventListener("click", closeCart);
backdrop.addEventListener("click", closeCart);

function addToCart(id) {
    const product = products.find(p => p.id === id);
    const line = cart.find(l => l.id === id);
    line ? line.qty++ : cart.push({ id, qty: 1 });
    updateCart();
    showToast(`${product.name} added to your bag.`);
    const btn = $("cartButton");
    btn.classList.remove("bump");
    void btn.offsetWidth;
    btn.classList.add("bump");
}

function changeQty(id, delta) {
    const line = cart.find(l => l.id === id);
    if (!line) return;
    line.qty += delta;
    if (line.qty <= 0) cart = cart.filter(l => l.id !== id);
    updateCart();
}

function updateCart() {
    const cartItems = $("cartItems");
    cartItems.innerHTML = "";

    let sum = 0, count = 0;

    if (!cart.length) {
        cartItems.innerHTML = `<div class="cart-empty">Your bag is empty.<br>Add a piece from the collection to get started.</div>`;
    }

    cart.forEach(line => {
        const item = products.find(p => p.id === line.id);
        sum += item.price * line.qty;
        count += line.qty;

        const div = document.createElement("div");
        div.className = "cart-item";

        const meta = document.createElement("div");
        meta.className = "meta";

        const title = document.createElement("strong");
        title.textContent = item.name;

        const price = document.createElement("small");
        price.textContent = money(item.price * line.qty);

        const qty = document.createElement("div");
        qty.className = "qty";
        const minus = document.createElement("button");
        minus.textContent = "−";
        minus.setAttribute("aria-label", "Decrease quantity");
        minus.addEventListener("click", () => changeQty(line.id, -1));
        const num = document.createElement("span");
        num.textContent = line.qty;
        const plus = document.createElement("button");
        plus.textContent = "+";
        plus.setAttribute("aria-label", "Increase quantity");
        plus.addEventListener("click", () => changeQty(line.id, 1));
        qty.append(minus, num, plus);

        meta.append(title, price, qty);

        const remove = document.createElement("button");
        remove.className = "remove-item";
        remove.textContent = "REMOVE";
        remove.addEventListener("click", () => changeQty(line.id, -line.qty));

        div.append(meta, remove);
        cartItems.appendChild(div);
    });

    $("cartCount").textContent = count;
    $("cartTotal").textContent = money(sum);
    store.set("pl-cart", cart);
}

$("checkoutBtn").addEventListener("click", () => {
    if (!cart.length) return showToast("Your bag is empty.");
    showToast("Request sent. We'll contact you shortly.");
    cart = [];
    updateCart();
    closeCart();
});

// ---------- QUICK VIEW MODAL ----------

const modal = $("modal");

function openModal(id) {
    modalProduct = products.find(p => p.id === id);
    $("modalImg").style.backgroundImage = `url("${modalProduct.image}")`;
    $("modalCat").textContent = modalProduct.category.toUpperCase();
    $("modalName").textContent = modalProduct.name;
    $("modalDesc").textContent = modalProduct.desc;
    $("modalPrice").textContent = money(modalProduct.price);
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    $("modalClose").focus();
}

function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

$("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
$("modalAdd").addEventListener("click", () => { addToCart(modalProduct.id); closeModal(); });
document.addEventListener("keydown", e => {
    if (e.key === "Escape") { closeModal(); closeCart(); }
});

// ---------- TOAST ----------

let toastTimeout;

function showToast(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 2500);
}

// ---------- MOBILE MENU ----------

const menuButton = $("menuButton");
const navLinks = $("navLinks");

menuButton.addEventListener("click", () => navLinks.classList.toggle("open"));
navLinks.querySelectorAll("a").forEach(link =>
    link.addEventListener("click", () => navLinks.classList.remove("open"))
);

// ---------- SCROLL EFFECTS ----------

const navbar = document.querySelector(".navbar");
const progress = $("progress");
const toTop = $("toTop");
const sections = [...navLinks.querySelectorAll("a")]
    .map(a => ({ a, el: document.querySelector(a.getAttribute("href")) }))
    .filter(x => x.el);

function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
    navbar.classList.toggle("scrolled", y > 40);
    toTop.classList.toggle("show", y > 700);

    let current = null;
    sections.forEach(s => { if (s.el.getBoundingClientRect().top < innerHeight * 0.4) current = s.a; });
    sections.forEach(s => s.a.classList.toggle("current", s.a === current));
}

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();
toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

// cursor glow (desktop only)
const glow = $("glow");
if (canHover) {
    window.addEventListener("mousemove", e => {
        glow.style.transform = `translate(${e.clientX - 260}px, ${e.clientY - 260}px)`;
        glow.classList.add("on");
    }, { passive: true });
    document.addEventListener("mouseleave", () => glow.classList.remove("on"));
}

// scroll reveal
const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(el => observer.observe(el));

// count-up stats
function countUp(el) {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "+";
    const start = performance.now();
    const duration = 1800;
    const tick = now => {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased) + (t === 1 ? suffix : "");
        if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

// ---------- NEWSLETTER ----------

$("newsletterForm").addEventListener("submit", event => {
    event.preventDefault();
    showToast("You're subscribed. Welcome.");
    event.target.reset();
});

// ---------- LOADER ----------

window.addEventListener("load", () => {
    setTimeout(() => {
        document.querySelector(".loader").classList.add("hidden");
        document.body.classList.add("ready");
        document.querySelectorAll("[data-count]").forEach(countUp);
    }, 1300);
});

// ---------- INIT ----------

renderProducts();
updateCart();
