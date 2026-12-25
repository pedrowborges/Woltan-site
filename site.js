// Portuguese / English switch. The page is written in English; data-pt holds the Portuguese text.
const items = [...document.querySelectorAll("[data-pt]")].map(el => ({ el, en: el.textContent, pt: el.dataset.pt }));
const buttons = document.querySelectorAll("[data-lang]");
function setLang(lang) {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  items.forEach(i => { i.el.textContent = i[lang]; });
  buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
}
let saved = null;
try { saved = localStorage.getItem("lang"); } catch (e) {}
setLang(saved === "pt" || saved === "en" ? saved : navigator.language.startsWith("pt") ? "pt" : "en");
buttons.forEach(b => b.addEventListener("click", () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem("lang", b.dataset.lang); } catch (e) {}
}));
