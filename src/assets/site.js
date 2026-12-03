// Small enhancements; every page works without JavaScript.
(function () {
  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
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
