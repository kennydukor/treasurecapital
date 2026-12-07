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

  // Drop-down menus: open on hover or focus on desktop; the arrow button opens them by click or tap everywhere
  var subs = Array.prototype.slice.call(document.querySelectorAll(".has-sub"));
  function closeSubs(except) {
    subs.forEach(function (li) {
      if (li === except) return;
      li.classList.remove("is-open");
      var b = li.querySelector(".sub-toggle"); if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  subs.forEach(function (li) {
    var b = li.querySelector(".sub-toggle");
    if (!b) return;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !li.classList.contains("is-open");
      closeSubs(li);
      li.classList.toggle("is-open", open);
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
    li.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && li.classList.contains("is-open")) { closeSubs(); b.focus(); e.stopPropagation(); }
    });
  });
  document.addEventListener("click", function (e) { if (window.matchMedia("(min-width: 901px)").matches && !e.target.closest(".has-sub")) closeSubs(); });
  // In the phone menu, open the section the visitor is already in
  if (window.matchMedia("(max-width: 900px)").matches) {
    subs.forEach(function (li) {
      if (li.querySelector('.nav-top[aria-current="page"]')) { li.classList.add("is-open"); li.querySelector(".sub-toggle").setAttribute("aria-expanded", "true"); }
    });
  }
  // A link to a section of the current page closes the menu
  Array.prototype.forEach.call(document.querySelectorAll(".sub a"), function (a) {
    a.addEventListener("click", function () { closeSubs(); if (nav && nav.classList.contains("open") && toggle) { setMenu(false); } });
  });

  // Home: transparent header over the hero, solid white once the page scrolls
  var header = document.querySelector(".site-header.is-overlay");
  var announce = document.querySelector(".announce");
  if (header) {
    var syncHeader = function () {
      var uh = announce ? announce.offsetHeight : 0;
      header.style.setProperty("--utility-h", Math.max(0, uh - window.scrollY) + "px");
      header.classList.toggle("is-solid", window.scrollY > uh + 8 || (nav && nav.classList.contains("open")));
    };
    syncHeader();
    window.addEventListener("scroll", syncHeader, { passive: true });
    window.addEventListener("resize", syncHeader);
    if (toggle) toggle.addEventListener("click", syncHeader);
  }

  // Hero video: skip it for visitors who prefer less motion or are saving data
  var video = document.querySelector(".hero-video");
  if (video) {
    var saveData = navigator.connection && navigator.connection.saveData;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { video.remove(); }
  }

  // Services: the preview photo follows the hovered or focused row
  document.querySelectorAll(".svc-showcase").forEach(function (box) {
    var imgs = box.querySelectorAll(".svc-preview img");
    var rows = box.querySelectorAll(".svc-row");
    function show(slug) {
      imgs.forEach(function (i) { i.classList.toggle("is-active", i.getAttribute("data-svc") === slug); });
      rows.forEach(function (r) { r.classList.toggle("is-active", r.getAttribute("data-svc") === slug); });
    }
    rows.forEach(function (r) {
      r.addEventListener("mouseenter", function () { show(r.getAttribute("data-svc")); });
      r.addEventListener("focus", function () { show(r.getAttribute("data-svc")); });
    });
    box.addEventListener("mouseleave", function () { rows.forEach(function (r) { r.classList.remove("is-active"); }); });
  });

  // Filters on Transactions, Insights and Newsroom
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
