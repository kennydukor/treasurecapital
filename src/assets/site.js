// Small enhancements; every page works without JavaScript.
(function () {
  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  var backdrop = document.querySelector(".nav-backdrop");
  function setMenu(open) {
    nav.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    if (backdrop) backdrop.hidden = !open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Close" : "Menu";
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () { setMenu(!nav.classList.contains("open")); });
    if (backdrop) backdrop.addEventListener("click", function () { setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); toggle.focus(); }
    });
  }

  // Filters on Transactions and Insights
  var buttons = document.querySelectorAll(".filter");
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-filter");
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      document.querySelectorAll("[data-category]").forEach(function (item) {
        item.hidden = value !== "all" && item.getAttribute("data-category") !== value;
      });
    });
  });

  // Plain-language error messages under form fields
  var messages = { name: "Enter your name", organisation: "Enter your organisation",
    email: "Enter an email address, like name@company.com", area: "Choose an area of interest",
    message: "Tell us briefly what you need", consent: "Tick the box so we can reply to you" };
  document.querySelectorAll("form .field input, form .field select, form .field textarea").forEach(function (el) {
    function clear() { var e = el.parentNode.querySelector(".field-error"); if (e) e.remove(); el.removeAttribute("aria-invalid"); }
    el.addEventListener("invalid", function (ev) {
      ev.preventDefault(); clear();
      var msg = document.createElement("span"); msg.className = "field-error"; msg.id = el.id + "-error";
      msg.textContent = messages[el.name] || el.validationMessage;
      el.parentNode.appendChild(msg); el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", msg.id);
      var first = el.form.querySelector("[aria-invalid=true]"); if (first === el) el.focus();
    });
    el.addEventListener("input", function () { if (el.checkValidity()) clear(); });
    el.addEventListener("change", function () { if (el.checkValidity()) clear(); });
  });

  // A portrait that fails to load shows the person's initials instead of a broken image
  function toInitials(img) {
    var s = document.createElement("span");
    s.className = "leader-initials"; s.setAttribute("aria-hidden", "true");
    s.textContent = img.getAttribute("data-initials") || "";
    img.replaceWith(s);
  }
  document.querySelectorAll("img[data-initials]").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) toInitials(img);
    else img.addEventListener("error", function () { toInitials(img); });
  });

  // Pre-select the service when arriving from a service page
  var select = document.getElementById("f-area");
  if (select) {
    var slug = new URLSearchParams(window.location.search).get("service");
    if (slug) {
      var opt = select.querySelector('option[data-slug="' + slug.replace(/[^a-z0-9-]/g, "") + '"]');
      if (opt) opt.selected = true;
    }
  }
})();
