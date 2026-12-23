/* Shared page behaviour: contact email, mobile niceties */
(function () {
  var cfg = window.CLASSNOTE_CONFIG || {};
  var email = cfg.CONTACT_EMAIL || "founder@classnote.dpdns.org";
  document.querySelectorAll("[data-email]").forEach(function (el) {
    el.textContent = email;
    if (el.tagName === "A") el.setAttribute("href", "mailto:" + email);
  });
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
