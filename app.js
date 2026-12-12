const CATEGORY_LABELS = {
  brasserie: "🏭 Brasserie",
  bar: "🍻 Bar",
  festival: "🎉 Fête & festival",
  autre: "📰 Autre",
};

let articles = [];
let activeCategory = "tout";
let query = "";

const mainEl = document.getElementById("articles");
const emptyEl = document.getElementById("empty");
const metaEl = document.getElementById("meta");

function formatDate(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diffH = (now - d) / 3_600_000;
  if (diffH < 1) return "il y a moins d'une heure";
  if (diffH < 24) return `il y a ${Math.floor(diffH)} h`;
  if (diffH < 48) return "hier";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

function render() {
  const q = query.toLowerCase();
  const filtered = articles.filter(
    (a) =>
      (activeCategory === "tout" || a.category === activeCategory) &&
      (!q || a.title.toLowerCase().includes(q) || a.source.toLowerCase().includes(q))
  );

  mainEl.innerHTML = filtered
    .map(
      (a) => `
      <a class="card" href="${a.link}" target="_blank" rel="noopener">
        <h2>${a.title.replace(/</g, "&lt;")}</h2>
        <div class="infos">
          <span class="badge">${CATEGORY_LABELS[a.category] ?? a.category}</span>
          <span>${a.source.replace(/</g, "&lt;")}</span>
          <span>${formatDate(a.date)}</span>
        </div>
      </a>`
    )
    .join("");

  emptyEl.hidden = filtered.length > 0;
}

document.getElementById("chips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  btn.classList.add("active");
  activeCategory = btn.dataset.category;
  render();
});

document.getElementById("search").addEventListener("input", (e) => {
  query = e.target.value.trim();
  render();
});

fetch("data/news.json")
  .then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  })
  .then((data) => {
    articles = data.articles;
    const updated = new Date(data.generatedAt).toLocaleString("fr-FR", {
      day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
    });
    metaEl.textContent = `${data.count} articles · dernière mise à jour le ${updated}`;
    render();
  })
  .catch(() => {
    metaEl.textContent = "Impossible de charger les articles pour le moment.";
  });
