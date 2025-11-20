const products = [
  {
    id: 1,
    title: "Black Oversized Hoodie",
    price: "$45",
    img: "https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=600&q=80",
    alt: "Black hoodie"
  },
  {
    id: 2,
    title: "White Graphic Tee",
    price: "$25",
    img: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80",
    alt: "White t-shirt"
  },
  {
    id: 3,
    title: "Streetwear Cargo Pants",
    price: "$40",
    img: "https://images.unsplash.com/photo-1600180758890-6fb4b86d1bbf?auto=format&fit=crop&w=600&q=80",
    alt: "Cargo pants"
  },
  {
    id: 4,
    title: "Beige Minimalist Hoodie",
    price: "$48",
    img: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=600&q=80",
    alt: "Beige hoodie"
  }
];

function renderProducts() {
  const grid = document.getElementById('productGrid');

  products.forEach(p => {
    const card = document.createElement('article');
    card.className = 'product-card';

    card.innerHTML = `
      <img src="${p.img}" alt="${p.alt}">
      <h3>${p.title}</h3>
      <p class="price">${p.price}</p>
      <button class="btn">Add to Cart</button>
    `;
    grid.appendChild(card);
  });
}
