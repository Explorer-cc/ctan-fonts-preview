/* ------------------------------------------------------------------
   CTAN Type Studies — catalogue behaviour
------------------------------------------------------------------ */
(function () {
  "use strict";

  var columns = window.CTAN_COLUMNS;
  var fields = Object.keys(columns);
  var page = document.body.dataset.page;
  if (page === "about") {
    initGuide();
    return;
  }

  var DATA = window.CTAN_DATA;
  if (!DATA) return;

  var ROWS = DATA.rows;
  var STATS = DATA.stats;
  var BY_ID = new Map(ROWS.map(function (r) { return [r.id, r]; }));

  /* ---------------------------------------------------------- helpers */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pad(n) {
    return String(n).padStart(3, "0");
  }

  var LICENSE_META = {
    "OFL-1.1": ["OFL-1.1", "free"],
    "OFL-1.0": ["OFL-1.0", "free"],
    "SIL Open Font License（版本未注明）": ["OFL", "free"],
    "GUST Font License": ["GUST FL", "free"],
    "GUST Font NoSource License": ["GUST NoSource", "free"],
    "Apache-2.0": ["Apache-2.0", "free"],
    "MIT": ["MIT", "free"],
    "BSD-3-Clause": ["BSD-3-Clause", "free"],
    "公有领域声明（CC0 1.0）": ["CC0-1.0", "free"],
    "公有领域声明（非许可证）": ["公有领域", "free"],
    "IPA Font License 1.0": ["IPA-1.0", "free"],
    "ParaType Free Font License 1.3": ["ParaType-1.3", "free"],
    "Arphic Public License": ["Arphic PL", "free"],
    "Baekmuk 许可（MIT 式，见原文）": ["Baekmuk", "free"],
    "Bitstream 字体许可（见原文）": ["Bitstream", "free"],
    "Bitstream Vera 许可（见原文）": ["Bitstream Vera", "free"],
    "Atkinson Hyperlegible Font License": ["Atkinson", "free"],
    "CC BY 4.0": ["CC BY 4.0", "free"],
    "Knuth 许可（见原文）": ["Knuth", "free"],
    "Nishiki-teki 字体许可（免费使用，见原文）": ["Nishiki-teki", "free"],
    "免费使用声明（无使用限制，见原文）": ["免费 · 无使用限制", "free"],
    "免费使用声明（仅限学术与非商业，见原文）": ["免费 · 非商业", "proprietary"],
    "免费使用声明（不可修改或转售，见原文）": ["免费 · 不可改售", "proprietary"],
    "免费使用声明（须署名并附声明，见原文）": ["免费 · 须署名", "free"],
    "免费使用声明（须改名分发，见原文）": ["免费 · 须改名", "free"],
    "GNU GPL 2.0（见原文）": ["GPL-2.0", "copyleft"],
    "GNU GPL 2.0 或更高版本（见原文）": ["GPL-2.0+", "copyleft"],
    "GNU GPL 3.0（见原文）": ["GPL-3.0", "copyleft"],
    "GNU GPL 3.0（含字体例外）": ["GPL-3.0 + 字体例外", "copyleft"],
    "GNU AGPL 3.0（含字体例外）": ["AGPL-3.0 + 字体例外", "copyleft"],
    "GNU GPL（版本未注明，见原文）": ["GPL", "copyleft"],
    "LPPL-1.3c 或更高版本": ["LPPL-1.3c+", "copyleft"],
    "LPPL-1.2 或更高版本": ["LPPL-1.2+", "copyleft"],
    "LPPL-1.3 或更高版本": ["LPPL-1.3+", "copyleft"],
    "LPPL-1.3c": ["LPPL-1.3c", "copyleft"],
    "LPPL-1.3（见原文）": ["LPPL-1.3", "copyleft"],
    "BaKoMa Fonts Licence（见原文）": ["BaKoMa", "proprietary"],
    "Utopia 字体许可（见原文）": ["Utopia", "proprietary"],
    "CC BY-ND 2.5（禁止演绎，见原文）": ["CC BY-ND 2.5", "proprietary"],
    "Alladin Free Public License（限制商业使用，见原文）": ["Alladin · 限商业使用", "proprietary"],
    "LicenseRef-MCST-Korean-Fonts": ["LicenseRef-MCST", "unknown"],
    "LicenseRef-CornPop": ["LicenseRef-CornPop", "unknown"],
    "NOASSERTION": ["未确认", "unknown"]
  };

  var KIND_LABEL = { free: "自由许可", copyleft: "传染性许可", proprietary: "受限许可", unknown: "未确认" };

  function licMeta(lic) {
    if (!lic) return ["—", "unknown"];
    if (LICENSE_META[lic]) return LICENSE_META[lic];
    var cut = licName(lic);
    if (cut.length > 20) cut = cut.slice(0, 19) + "…";
    return [cut, "unknown"];
  }

  function licName(lic) {
    // Omit editorial notes, but keep actual terms such as attribution and font exceptions.
    return (lic || "—")
      .replace(/[（(](?:版本未注明|未注明版本|未注明|非许可证|MIT 式|见原文)(?:，见原文)?[）)]$/, "")
      .replace(/[（(]([^）)]+?)(?:，见原文)?[）)]$/, " · $1");
  }

  function licShort(lic) { return licMeta(lic)[0]; }

  function licKind(lic) { return licMeta(lic)[1]; }

  function tags(values, max, filterKey) {
    var shown = values.slice(0, max);
    var html = shown.map(function (v) {
      if (filterKey) {
        return '<button type="button" class="tag" data-filter="' + filterKey + '" data-value="' + esc(v) + '">' + esc(v) + "</button>";
      }
      return '<span class="tag">' + esc(v) + "</span>";
    }).join("");
    if (values.length > max) {
      html += '<span class="tag more">+' + (values.length - max) + "</span>";
    }
    return html;
  }

  function licenseCell(lic) {
    return '<span class="lic-dot ' + licKind(lic) + '"></span>' +
      '<span class="lic-text" title="' + esc(licName(lic)) + '">' + esc(licShort(lic)) + "</span>";
  }

  function copyButton(text) {
    return '<button class="copy" type="button" data-copy="' + esc(text) + '" title="复制">复制</button>';
  }

  function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(area);
      }
    });
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-copy]");
    if (!button) return;
    event.preventDefault();
    writeClipboard(button.getAttribute("data-copy")).then(function () {
      var original = button.textContent;
      button.textContent = "已复制";
      button.classList.add("done");
      setTimeout(function () {
        button.textContent = original;
        button.classList.remove("done");
      }, 1400);
    }).catch(function () {
      button.textContent = "复制失败";
    });
  });

  /* ----------------------------------------------- column descriptions */

  function fieldDescription(field) {
    return "<p>" + esc(field.meaning) + "</p>" + field.rules.map(function (rule) {
      var dot = rule[2] ? '<span class="lic-dot ' + rule[2] + '"></span>' : "";
      return "<p><b>" + dot + esc(rule[0]) + "</b>" + esc(rule[1]) + "</p>";
    }).join("");
  }

  function initGuide() {
    var links = "";
    var sections = "";
    fields.forEach(function (key, i) {
      var field = columns[key];
      var heading = "<span>" + String(i + 1).padStart(2, "0") + "</span>" + esc(field.label);
      if (field.group) links += '<strong>' + esc(field.group) + '</strong>';
      links += '<a href="#field-' + key + '">' + heading + '</a>';
      sections += '<section id="field-' + key + '"><header><h2>' + heading + '</h2>' +
        '<a href="#field-index">返回目录 ↑</a></header>' + fieldDescription(field) + '</section>';
    });
    document.getElementById("field-index").innerHTML = links;
    document.getElementById("guide-fields").innerHTML = sections;
  }

  function initHelp() {
    var activeHelp = null;
    var pinned = false;

    function closeHelp() {
      if (!activeHelp) return;
      activeHelp.querySelector("button").setAttribute("aria-expanded", "false");
      activeHelp.querySelector(".help-tip").hidden = true;
      activeHelp = null;
      pinned = false;
    }

    function showHelp(help) {
      if (activeHelp === help) return;
      closeHelp();
      activeHelp = help;
      var button = help.querySelector("button");
      var tip = help.querySelector(".help-tip");
      button.setAttribute("aria-expanded", "true");

      // Measure before opening: an unpositioned panel can enlarge the mobile viewport.
      var rect = button.getBoundingClientRect();
      var top = document.querySelector(".topbar").getBoundingClientRect().bottom + 8;
      var bottom = window.innerHeight - 12;
      tip.hidden = false;
      var right = document.documentElement.clientWidth - tip.offsetWidth - 12;
      if (rect.right <= right) {
        tip.style.maxHeight = (bottom - top) + "px";
        tip.style.left = "100%";
        tip.style.top = (Math.max(top, Math.min(rect.top - 12, bottom - tip.offsetHeight)) - rect.top) + "px";
      } else {
        var above = rect.top - top;
        var below = bottom - rect.bottom;
        tip.style.maxHeight = Math.max(above, below) + "px";
        tip.style.left = (Math.min(rect.left, right) - rect.left) + "px";
        var height = tip.offsetHeight;
        tip.style.top = below >= height || below >= above ? "100%" : -height + "px";
      }
    }

    document.querySelectorAll("[data-column]").forEach(function (label) {
      var key = label.dataset.column;
      var help = document.createElement("div");
      help.className = "help";
      help.innerHTML = '<button type="button" aria-label="' + esc(label.textContent) + '说明" ' +
        'aria-describedby="help-' + key + '" aria-expanded="false">?</button>' +
        '<div class="help-tip" id="help-' + key + '" role="tooltip" hidden>' +
        fieldDescription(columns[key]) + '</div>';
      label.appendChild(help);
      var button = help.querySelector("button");
      help.addEventListener("pointerenter", function (event) {
        if (event.pointerType !== "touch") showHelp(help);
      });
      help.addEventListener("pointerleave", function (event) {
        if (activeHelp === help && event.pointerType !== "touch" && !pinned && !button.matches(":focus-visible")) closeHelp();
      });
      button.addEventListener("focus", function () {
        if (button.matches(":focus-visible")) showHelp(help);
      });
      button.addEventListener("click", function () {
        if (activeHelp === help && pinned) return closeHelp();
        showHelp(help);
        pinned = true;
      });
    });
    function dismissOutsideHelp(event) {
      if (activeHelp && !activeHelp.contains(event.target)) closeHelp();
    }
    document.addEventListener("pointerdown", dismissOutsideHelp);
    document.addEventListener("focusin", dismissOutsideHelp);
    window.addEventListener("resize", closeHelp);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeHelp();
    });
  }

  /* ------------------------------------------------------------ index */

  function initIndex() {
    var PAGE_SIZE = 60;

    var els = {
      meta: document.getElementById("topbar-meta"),
      stats: document.getElementById("hero-stats"),
      q: document.getElementById("q"),
      sort: document.getElementById("sort"),
      segFormat: document.getElementById("seg-format"),
      segMath: document.getElementById("seg-math"),
      chipsStyle: document.getElementById("chips-style"),
      chipsScript: document.getElementById("chips-script"),
      chipsWidth: document.getElementById("chips-width"),
      chipsCjk: document.getElementById("chips-cjk"),
      lic: document.getElementById("lic"),
      weights: document.getElementById("weights"),
      ssOnly: document.getElementById("ss-only"),
      more: document.getElementById("more-toggle"),
      morePanel: document.getElementById("filter-more"),
      count: document.getElementById("result-count"),
      active: document.getElementById("active-filters"),
      reset: document.getElementById("reset"),
      body: document.getElementById("list-body"),
      table: document.getElementById("list"),
      moreWrap: document.getElementById("load-more"),
      moreBtn: document.getElementById("load-more-btn"),
      empty: document.getElementById("empty"),
      random: document.getElementById("random"),
      preview: document.getElementById("preview"),
      previewImg: document.getElementById("preview-img"),
      previewName: document.getElementById("preview-name"),
      previewNo: document.getElementById("preview-no")
    };

    var state = {
      q: "",
      format: "all",
      math: "all",
      style: new Set(),
      script: new Set(),
      width: new Set(),
      cjk: new Set(),
      license: "",
      weightMin: "",
      stylesetsOnly: false,
      sort: "id-asc",
      shown: PAGE_SIZE
    };

    var STYLE_ORDER = ["衬线体", "无衬线体", "书法体与手写体", "打字机体", "哥特体", "安色尔体", "其他字体"];
    var SCRIPT_ORDER = ["拉丁", "希腊", "西里尔", "中文", "日文", "韩文", "阿拉伯", "希伯来", "印度系", "东南亚", "古文字/其他", "符号专用", "未知"];
    var WIDTH_ORDER = ["比例宽", "等宽", "混合", "未知"];
    var CJK_ORDER = ["宋体", "黑体", "楷体", "仿宋", "明朝体", "哥特体", "Batang", "Dotum"];

    /* initial url state */
    (function readUrl() {
      var params = new URLSearchParams(location.search);
      if (params.get("q")) state.q = params.get("q");
      if (params.get("format")) state.format = params.get("format");
      var math = params.get("math");
      if (math === "是" || math === "否") state.math = math;
      if (params.get("style")) state.style = new Set(params.get("style").split("|").filter(Boolean));
      if (params.get("script")) state.script = new Set(params.get("script").split("|").filter(Boolean));
      if (params.get("width")) state.width = new Set(params.get("width").split("|").filter(Boolean));
      if (params.get("cjk")) state.cjk = new Set(params.get("cjk").split("|").filter(Boolean));
      if (params.get("license")) state.license = params.get("license");
      if (params.get("weight")) state.weightMin = params.get("weight");
      if (params.get("ss") === "1") state.stylesetsOnly = true;
      if (params.get("sort")) state.sort = params.get("sort");
      els.q.value = state.q;
    })();

    function syncUrl() {
      var params = new URLSearchParams();
      if (state.q) params.set("q", state.q);
      if (state.format !== "all") params.set("format", state.format);
      if (state.math !== "all") params.set("math", state.math);
      if (state.style.size) params.set("style", Array.from(state.style).join("|"));
      if (state.script.size) params.set("script", Array.from(state.script).join("|"));
      if (state.width.size) params.set("width", Array.from(state.width).join("|"));
      if (state.cjk.size) params.set("cjk", Array.from(state.cjk).join("|"));
      if (state.license) params.set("license", state.license);
      if (state.weightMin) params.set("weight", state.weightMin);
      if (state.stylesetsOnly) params.set("ss", "1");
      if (state.sort !== "id-asc") params.set("sort", state.sort);
      var query = params.toString();
      try {
        history.replaceState(null, "", query ? "?" + query : location.pathname);
      } catch (err) {
        /* Filters still work when the browser prevents URL changes. */
      }
    }

    /* --- chrome */

    els.meta.innerHTML = "<b>" + STATS.rows + "</b> 条目 · <b>" + STATS.families + "</b> 族 · OTF " + (STATS.formats.OTF || 0) + " / TTF " + (STATS.formats.TTF || 0);

    var heroItems = [
      [STATS.rows, "条目 rows"],
      [STATS.families, "字体族 families"],
      [(STATS.formats.OTF || 0) + " · " + (STATS.formats.TTF || 0), "OTF · TTF"],
      [STATS.math["是"] || 0, "数学字体"],
      [STATS.withSpecimen, "份样张"],
      [STATS.withPackage, "条有宏包名"]
    ];
    els.stats.innerHTML = heroItems.map(function (item) {
      return '<div class="hero-stat"><span class="num">' + item[0] + '</span><span class="lbl">' + item[1] + "</span></div>";
    }).join("");

    function segHtml(items, active) {
      return items.map(function (item) {
        var pressed = item.value === active;
        return '<button type="button" data-value="' + esc(item.value) + '" aria-pressed="' + pressed + '">' +
          esc(item.label) + (item.count != null ? '<span class="n">' + item.count + "</span>" : "") +
          "</button>";
      }).join("");
    }

    els.segFormat.innerHTML = segHtml([
      { value: "all", label: "全部", count: STATS.rows },
      { value: "OTF", label: "OTF", count: STATS.formats.OTF },
      { value: "TTF", label: "TTF", count: STATS.formats.TTF }
    ], state.format);

    els.segMath.innerHTML = segHtml([
      { value: "all", label: "全部", count: STATS.rows },
      { value: "是", label: "是", count: STATS.math["是"] },
      { value: "否", label: "否", count: STATS.math["否"] }
    ], state.math);

    function chipHtml(values, activeSet, counts, order) {
      var list = values.slice().sort(function (a, b) {
        if (order) {
          var ia = order.indexOf(a); var ib = order.indexOf(b);
          if (ia < 0) ia = 99; if (ib < 0) ib = 99;
          return ia - ib;
        }
        return (counts[b] || 0) - (counts[a] || 0);
      });
      return list.map(function (value) {
        var on = activeSet.has(value);
        return '<button type="button" class="chip" data-value="' + esc(value) + '" aria-pressed="' + on + '">' +
          esc(value) + '<span class="n">' + (counts[value] || 0) + "</span></button>";
      }).join("");
    }

    function setChips(container, key, values, counts, order) {
      container.innerHTML = chipHtml(values, state[key], counts, order);
      container.querySelectorAll(".chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var value = chip.getAttribute("data-value");
          state[key].has(value) ? state[key].delete(value) : state[key].add(value);
          chip.setAttribute("aria-pressed", state[key].has(value));
          update();
        });
      });
    }

    setChips(els.chipsStyle, "style", Object.keys(STATS.styles), STATS.styles, STYLE_ORDER);
    setChips(els.chipsScript, "script", Object.keys(STATS.scripts), STATS.scripts, SCRIPT_ORDER);
    setChips(els.chipsWidth, "width", Object.keys(STATS.widths), STATS.widths, WIDTH_ORDER);
    setChips(els.chipsCjk, "cjk", Object.keys(STATS.cjk), STATS.cjk, CJK_ORDER);

    els.lic.innerHTML = '<option value="">不限</option>' + Object.keys(STATS.licenses).map(function (lic) {
      return '<option value="' + esc(lic) + '">' + esc(licName(lic)) + " · " + STATS.licenses[lic] + " 条</option>";
    }).join("");
    els.lic.value = state.license;

    els.weights.innerHTML = [
      ["", "不限"],
      ["1", "1 档"],
      ["2", "2 档"],
      ["3", "3 档"],
      ["4", "4 档及以上"],
      ["6", "6 档及以上"],
      ["8", "8 档及以上"]
    ].map(function (item) {
      return '<option value="' + item[0] + '">' + item[1] + "</option>";
    }).join("");
    els.weights.value = state.weightMin;

    els.segFormat.addEventListener("click", function (event) {
      var btn = event.target.closest("button[data-value]");
      if (!btn) return;
      state.format = btn.getAttribute("data-value");
      els.segFormat.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn);
      });
      update();
    });

    els.segMath.addEventListener("click", function (event) {
      var btn = event.target.closest("button[data-value]");
      if (!btn) return;
      state.math = btn.getAttribute("data-value");
      els.segMath.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn);
      });
      update();
    });

    els.more.addEventListener("click", function () {
      var open = els.more.getAttribute("aria-expanded") === "true";
      els.more.setAttribute("aria-expanded", !open);
      els.morePanel.classList.toggle("is-open", !open);
      if (!open && state.cjk.size) { /* already reflected in chips */ }
    });
    if (state.cjk.size || state.license || state.weightMin || state.stylesetsOnly || state.width.size) {
      els.more.setAttribute("aria-expanded", "true");
      els.morePanel.classList.add("is-open");
    }

    els.q.addEventListener("input", function () {
      state.q = els.q.value.trim();
      state.shown = PAGE_SIZE;
      update();
    });

    els.sort.addEventListener("change", function () {
      state.sort = els.sort.value;
      update();
    });

    els.lic.addEventListener("change", function () {
      state.license = els.lic.value;
      update();
    });

    els.weights.addEventListener("change", function () {
      state.weightMin = els.weights.value;
      update();
    });

    els.ssOnly.addEventListener("click", function () {
      state.stylesetsOnly = !state.stylesetsOnly;
      els.ssOnly.setAttribute("aria-pressed", state.stylesetsOnly);
      update();
    });

    els.reset.addEventListener("click", function () {
      state.q = "";
      state.format = "all";
      state.math = "all";
      state.style.clear();
      state.script.clear();
      state.width.clear();
      state.cjk.clear();
      state.license = "";
      state.weightMin = "";
      state.stylesetsOnly = false;
      state.shown = PAGE_SIZE;
      els.q.value = "";
      els.lic.value = "";
      els.weights.value = "";
      els.ssOnly.setAttribute("aria-pressed", "false");
      els.segFormat.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-value") === "all");
      });
      els.segMath.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-value") === "all");
      });
      els.chipsStyle.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      els.chipsScript.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      els.chipsWidth.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      els.chipsCjk.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
      update();
    });

    /* --- table header sorting */

    els.table.querySelectorAll("th.sortable").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        var map = { id: ["id-asc", "id-desc"], family: ["family-asc", "family-desc"], weights: ["weights-desc", "weights-asc"] };
        var options = map[key] || ["id-asc"];
        var next = state.sort === options[0] ? options[options.length - 1] : options[0];
        if (key === "id" && state.sort === "id-desc") next = "id-asc";
        state.sort = next;
        els.sort.value = next;
        update();
      });
    });

    /* --- filtering */

    ROWS.forEach(function (row) {
      row._hay = [row.family, row.subfamily, row.fullName, row.psName, row.typoFamily,
        row.familyNames.join(" "), row.package, row.license, row.members.join(" ")]
        .join(" ").toLowerCase();
    });

    function matches(row) {
      if (state.q) {
        var needle = state.q.toLowerCase();
        if (row._hay.indexOf(needle) === -1) return false;
      }
      if (state.format !== "all" && row.format !== state.format) return false;
      if (state.math !== "all" && row.math !== state.math) return false;
      if (state.style.size && !state.style.has(row.style)) return false;
      if (state.script.size) {
        var hit = row.scripts.some(function (s) { return state.script.has(s); });
        if (!hit) return false;
      }
      if (state.width.size && !state.width.has(row.width)) return false;
      if (state.cjk.size) {
        var cjkHit = row.cjk.some(function (s) { return state.cjk.has(s); });
        if (!cjkHit) return false;
      }
      if (state.license && row.license !== state.license) return false;
      if (state.weightMin && row.weightCount < parseInt(state.weightMin, 10)) return false;
      if (state.stylesetsOnly && row.stylesets.length === 0) return false;
      return true;
    }

    function compare(a, b) {
      switch (state.sort) {
        case "family-asc": return a.family.localeCompare(b.family, "en", { numeric: true, sensitivity: "base" });
        case "family-desc": return b.family.localeCompare(a.family, "en", { numeric: true, sensitivity: "base" });
        case "weights-desc": return b.weightCount - a.weightCount || a.id - b.id;
        case "weights-asc": return a.weightCount - b.weightCount || a.id - b.id;
        case "package-asc": return (a.package || "zzz").localeCompare(b.package || "zzz", "en") || a.id - b.id;
        case "id-desc": return b.id - a.id;
        default: return a.id - b.id;
      }
    }

    function rowHtml(row) {
      var sub = [];
      if (row.subfamily) sub.push(esc(row.subfamily));
      if (row.package) sub.push("<code>" + esc(row.package) + "</code>");
      var link = "font.html?id=" + row.id;
      var scripts = tags(row.scripts, 3, "script");
      var weightList = row.weights.length > 1 ? row.weights.join(", ") : (row.weights[0] || "");
      return '<tr data-id="' + row.id + '" data-key="' + row.key + '" tabindex="0" role="link" aria-label="' + esc(row.family) + ' 条目">' +
        '<td><span class="no-cell"><span class="no-rule"></span>' + row.key + "</span></td>" +
        '<td><a href="' + link + '"><span class="fam-name">' + esc(row.family) + "</span></a>" +
        '<span class="fam-sub">' + sub.join('<span class="dot">·</span>') + "</span></td>" +
        '<td class="col-format"><span class="badge ' + row.format.toLowerCase() + '">' + row.format + "</span></td>" +
        '<td class="col-style"><button type="button" class="tag" data-filter="style" data-value="' + esc(row.style) + '">' + esc(row.style) + "</button></td>" +
        '<td class="col-scripts"><div class="tag-row">' + scripts + "</div></td>" +
        '<td class="col-weight"><span class="weight-cell"><span class="wcount">' + row.weightCount + '</span>' +
        '<span class="wlist" title="' + esc(row.weights.join(", ")) + '">' + esc(weightList) + "</span></span></td>" +
        '<td class="col-lic"><span class="lic-cell">' + licenseCell(row.license) + "</span></td>" +
        '<td class="col-go"><span class="go">›</span></td>' +
        "</tr>";
    }

    function activeChips() {
      var out = [];
      function add(key, label, value) { out.push([key, label, value]); }
      if (state.q) add("q", "搜索", state.q);
      if (state.format !== "all") add("format", "格式", state.format);
      if (state.math !== "all") add("math", "数学", state.math);
      state.style.forEach(function (v) { add("style", "风格", v); });
      state.script.forEach(function (v) { add("script", "文字", v); });
      state.width.forEach(function (v) { add("width", "字宽", v); });
      state.cjk.forEach(function (v) { add("cjk", "CJK", v); });
      if (state.license) add("license", "许可", licShort(state.license));
      if (state.weightMin) add("weight", "字重", "≥ " + state.weightMin + " 档");
      if (state.stylesetsOnly) add("ss", "条件", "含样式集");
      return out;
    }

    function removeFilter(entry) {
      var key = entry[0]; var value = entry[2];
      if (key === "q") { state.q = ""; els.q.value = ""; }
      else if (key === "format") {
        state.format = "all";
        els.segFormat.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-value") === "all"); });
      } else if (key === "math") {
        state.math = "all";
        els.segMath.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-value") === "all"); });
      } else if (key === "style" || key === "script" || key === "width" || key === "cjk") {
        state[key].delete(value);
        var box = key === "style" ? els.chipsStyle : key === "script" ? els.chipsScript : key === "width" ? els.chipsWidth : els.chipsCjk;
        box.querySelectorAll(".chip").forEach(function (c) {
          if (c.getAttribute("data-value") === value) c.setAttribute("aria-pressed", "false");
        });
      } else if (key === "license") { state.license = ""; els.lic.value = ""; }
      else if (key === "weight") { state.weightMin = ""; els.weights.value = ""; }
      else if (key === "ss") { state.stylesetsOnly = false; els.ssOnly.setAttribute("aria-pressed", "false"); }
      state.shown = PAGE_SIZE;
      update();
    }

    var currentRows = [];

    function render() {
      var slice = currentRows.slice(0, state.shown);
      els.body.innerHTML = slice.map(rowHtml).join("");
      els.empty.hidden = currentRows.length > 0;
      els.moreWrap.hidden = state.shown >= currentRows.length;
      if (!els.moreWrap.hidden) {
        els.moreBtn.textContent = "加载更多 · 已显示 " + slice.length + " / " + currentRows.length;
      }
    }

    function update() {
      var filtered = ROWS.filter(matches).sort(compare);
      currentRows = filtered;
      var familyCount = new Set(filtered.map(function (r) { return r.family; })).size;
      els.count.innerHTML = "<b>" + filtered.length + "</b> 条结果 · " + familyCount + " 族";

      var chips = activeChips();
      els.active.innerHTML = chips.map(function (entry, index) {
        return '<span class="active-filter">' + esc(entry[1]) + "：" + esc(entry[2]) +
          '<button type="button" data-remove="' + index + '" aria-label="移除">×</button></span>';
      }).join("");
      chips.forEach(function (entry, index) {
        var btn = els.active.querySelector('[data-remove="' + index + '"]');
        if (btn) btn.addEventListener("click", function () { removeFilter(entry); });
      });
      els.reset.style.visibility = chips.length ? "visible" : "hidden";

      els.table.querySelectorAll("th.sortable").forEach(function (th) {
        var key = th.getAttribute("data-sort");
        var active = (key === "id" && state.sort.indexOf("id") === 0) ||
          (key === "family" && state.sort.indexOf("family") === 0) ||
          (key === "weights" && state.sort.indexOf("weights") === 0);
        th.setAttribute("aria-sort", active ? (state.sort.indexOf("desc") > -1 ? "descending" : "ascending") : "none");
        var arrow = th.querySelector(".arrow");
        if (arrow) arrow.textContent = !active ? "" : (state.sort.indexOf("desc") > -1 ? "↓" : "↑");
      });

      render();
      syncUrl();
    }

    if (els.random) {
      els.random.addEventListener("click", function (event) {
        event.preventDefault();
        var pool = currentRows.length ? currentRows : ROWS;
        var pick = pool[Math.floor(Math.random() * pool.length)];
        location.href = "font.html?id=" + pick.id;
      });
    }

    els.moreBtn.addEventListener("click", function () {
      state.shown += PAGE_SIZE;
      render();
    });

    /* --- row interactions */

    function openRow(tr) {
      if (tr) location.href = "font.html?id=" + tr.getAttribute("data-id");
    }

    els.body.addEventListener("click", function (event) {
      var filterBtn = event.target.closest("[data-filter]");
      if (filterBtn) {
        event.preventDefault();
        event.stopPropagation();
        var key = filterBtn.getAttribute("data-filter");
        var value = filterBtn.getAttribute("data-value");
        if (state[key] && state[key].has(value)) {
          state[key].delete(value);
        } else if (state[key]) {
          state[key].add(value);
        }
        var box = key === "style" ? els.chipsStyle : els.chipsScript;
        box.querySelectorAll(".chip").forEach(function (c) {
          if (c.getAttribute("data-value") === value) c.setAttribute("aria-pressed", state[key].has(value));
        });
        state.shown = PAGE_SIZE;
        update();
        return;
      }
      var tr = event.target.closest("tr[data-id]");
      if (tr) openRow(tr);
    });

    els.body.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" || event.target.closest("[data-filter]")) return;
      var tr = event.target.closest("tr[data-id]");
      if (tr) { event.preventDefault(); openRow(tr); }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "/" && document.activeElement !== els.q) {
        event.preventDefault();
        els.q.focus();
        els.q.select();
      }
    });

    /* --- hover specimen preview */

    var canHover = window.matchMedia("(hover: hover)").matches ||
      window.matchMedia("(pointer: fine)").matches ||
      (window.innerWidth > 900 && !window.matchMedia("(pointer: coarse)").matches);
    var previewCache = new Map();
    var previewTimer = null;
    var previewKey = null;

    function hidePreview() {
      els.preview.classList.remove("is-visible");
      previewKey = null;
      clearTimeout(previewTimer);
    }

    function positionPreview(event) {
      var pad = 18;
      var width = 252, height = 380;
      var x = event.clientX + 26;
      var y = event.clientY - 60;
      if (x + width > window.innerWidth - pad) x = event.clientX - width - 26;
      if (y + height > window.innerHeight - pad) y = window.innerHeight - height - pad;
      if (y < pad) y = pad;
      els.preview.style.left = Math.max(pad, x) + "px";
      els.preview.style.top = y + "px";
    }

    function showPreview(tr, event) {
      var key = tr.getAttribute("data-key");
      var row = BY_ID.get(parseInt(tr.getAttribute("data-id"), 10));
      if (!row || !row.specimen) return;
      var src = "specimens/" + key + "-1.webp";
      previewKey = key;
      els.previewName.textContent = row.family;
      els.previewNo.textContent = "No. " + row.key;
      if (previewCache.has(src)) {
        els.previewImg.src = src;
        positionPreview(event);
        els.preview.classList.add("is-visible");
        return;
      }
      var probe = new Image();
      probe.onload = function () {
        previewCache.set(src, true);
        if (previewKey !== key) return;
        els.previewImg.src = src;
        els.preview.classList.add("is-visible");
      };
      probe.src = src;
    }

    if (canHover) {
      els.body.addEventListener("mousemove", function (event) {
        var tr = event.target.closest("tr[data-id]");
        if (!tr) { hidePreview(); return; }
        if (tr.getAttribute("data-key") !== previewKey) {
          hidePreview();
          positionPreview(event);
          clearTimeout(previewTimer);
          previewTimer = setTimeout(function () { showPreview(tr, event); }, 180);
        } else if (els.preview.classList.contains("is-visible")) {
          positionPreview(event);
        }
      });
      els.body.addEventListener("mouseleave", hidePreview);
      window.addEventListener("scroll", hidePreview, { passive: true });
    }

    update();
  }

  /* ------------------------------------------------------------ entry */

  function initEntry() {
    var params = new URLSearchParams(location.search);
    var id = parseInt(params.get("id") || "1", 10);
    var row = BY_ID.get(id) || ROWS[0];
    var index = ROWS.indexOf(row);

    var info = {
      factsOverview: document.getElementById("facts-overview"),
      factsNames: document.getElementById("facts-names"),
      factsSource: document.getElementById("facts-source"),
      factsOt: document.getElementById("facts-ot"),
      factsWeights: document.getElementById("facts-weights"),
      factsResources: document.getElementById("facts-resources"),
      factsRaw: document.getElementById("facts-raw")
    };

    var nameTerms = {
      "字体族名": ["Font Family name", "目录归并"],
      "字体子族名": ["Font Subfamily name", "name ID 2"],
      "全名": ["Full font name", "name ID 4"],
      "PostScript 名": ["PostScript name", "name ID 6"],
      "排版族名": ["Typographic Family name", "name ID 16"],
      "Mac 兼容全名": ["Compatible Full", "name ID 18 · Macintosh only"],
      "成员族名": ["Typographic Family name", "缺少 ID 16 时取 Font Family name · ID 1"]
    };

    function fieldLabel(label) {
      var term = nameTerms[label];
      if (!term) return esc(label);
      return '<span class="name-label">' + esc(label) + ' <span lang="en">' + esc(term[0]) +
        '</span><small>' + esc(term[1]) + '</small></span>';
    }

    function kv(label, value, options) {
      var opts = options || {};
      return "<dt>" + fieldLabel(label) + "</dt><dd" + (opts.mono ? ' class="mono"' : "") + ">" + value + "</dd>";
    }

    function link(url, label, text) {
      return '<a class="src-link" href="' + esc(url) + '" target="_blank" rel="noopener" title="' + esc(url) + '">' +
        '<span class="src-tag">' + esc(label) + '</span><span class="src-url">' + esc(text) + "</span></a>";
    }

    function resourceLinks(sources) {
      var packages = [];
      var others = [];
      sources.forEach(function (url) {
        var source = new URL(url);
        var name = source.pathname.replace(/\/$/, "").split("/").pop();
        if (source.hostname === "ctan.org") {
          var dir = DATA.ctanDirectories[name];
          packages.push(link(url, "CTAN 包页", name));
          packages.push(link("https://ctan.org/tex-archive" + dir, "CTAN 目录", dir));
        } else if (source.hostname === "tug.org") {
          others.push(link(url, "Font Catalogue", name));
        } else {
          var archive = source.hostname === "contrib.texlive.info" ? "TLContrib" : "TeX Live";
          others.push(link(url, archive, "下载 " + name));
        }
      });
      return packages.concat(others).join("");
    }

    function clampText(text) {
      if (!text) return '<span class="feature-empty">—</span>';
      if (text.length <= 160) return '<span class="body">' + esc(text) + "</span>";
      return '<div class="clamp collapsed"><div class="body">' + esc(text) + '</div>' +
        '<button class="toggle" type="button">展开全文</button></div>';
    }

    // head
    document.title = "No. " + row.key + " " + row.family + " — CTAN Type Studies";
    document.getElementById("crumb-no").textContent = "No. " + row.key;
    document.getElementById("entry-no").innerHTML =
      "No. " + row.key + '<span class="dot"></span>' + esc(row.format) +
      '<span class="dot"></span>' + esc(row.outlines.join(" / ")) +
      '<span class="dot"></span>' + (row.math === "是" ? "数学字体" : "非数学字体");
    document.getElementById("entry-title").textContent = row.family;

    var subParts = [];
    if (row.subfamily) subParts.push(esc(row.subfamily));
    if (row.fullName && row.fullName !== row.family) subParts.push(esc(row.fullName));
    subParts.push(esc(row.style));
    subParts.push(row.width + " · " + row.weightCount + " 档字重");
    document.getElementById("entry-sub").innerHTML = subParts.join('<span class="sep">·</span>');

    document.getElementById("topbar-meta").innerHTML = "No. " + row.key + " / " + STATS.rows +
      " · " + esc(row.format) + " · " + esc(row.style);

    var prev = ROWS[index - 1];
    var next = ROWS[index + 1];
    document.getElementById("pager").innerHTML =
      (prev ? '<a href="font.html?id=' + prev.id + '" title="' + esc(prev.family) + '">‹ ' + prev.key + "</a>" : '<span class="pad">‹</span>') +
      '<span class="now"><b>' + row.key + "</b> / " + STATS.rows + "</span>" +
      (next ? '<a href="font.html?id=' + next.id + '" title="' + esc(next.family) + '">' + next.key + " ›</a>" : '<span class="pad">›</span>');

    // 01 overview
    var overview = "";
    overview += kv("格式", '<span class="badge ' + row.format.toLowerCase() + '">' + esc(row.format) + "</span>");
    overview += kv("字形技术", row.outlines.map(function (o) { return '<span class="tag">' + esc(o) + "</span>"; }).join(" "));
    overview += kv("造型风格", esc(row.style));
    overview += kv("文字系统", row.scripts.map(function (s) { return '<span class="tag">' + esc(s) + "</span>"; }).join(" "));
    overview += kv("字宽模式", esc(row.width));
    overview += kv("字重", "<b>" + row.weightCount + "</b> 档 · " + esc(row.weights.join(", ")));
    overview += kv("数学字体", row.math === "是" ? '<span class="badge math">是</span>' : "否");
    overview += kv("CJK 分类", row.cjk.length ? row.cjk.map(function (c) { return '<span class="tag">' + esc(c) + "</span>"; }).join(" ") : "—");
    info.factsOverview.innerHTML = overview;

    // 02 names
    var names = "";
    names += kv("字体族名", esc(row.family) + copyButton(row.family));
    names += kv("字体子族名", row.subfamily ? esc(row.subfamily) : "—");
    names += kv("全名", (row.fullName ? esc(row.fullName) : "—") + (row.fullName ? copyButton(row.fullName) : ""));
    names += kv("PostScript 名", row.psName ? esc(row.psName) + copyButton(row.psName) : "—", { mono: !!row.psName });
    names += kv("排版族名", row.typoFamily ? esc(row.typoFamily) : "—");
    names += kv("Mac 兼容全名", clampText(row.compatFull));
    names += kv("成员族名", row.familyNames.length ? esc(row.familyNames.join("; ")) : "—");
    info.factsNames.innerHTML = names;

    // 03 source & license
    var source = "";
    source += kv("宏包名", row.package
      ? '<span class="pkg-line"><span class="pkg-chip">' + esc(row.package) + "</span>" +
        '<span class="pkg-use">\\usepackage{' + esc(row.package) + "}</span>" + copyButton("\\usepackage{" + row.package + "}") + "</span>"
      : '<span class="feature-empty">只提供字体，包内无 .sty</span>');
    source += kv("许可证", '<span class="lic-cell" style="display:inline-flex;gap:7px"><span class="lic-dot ' + licKind(row.license) + '"></span><span>' + esc(licName(row.license)) + '</span><span class="lic-kind">' + KIND_LABEL[licKind(row.license)] + "</span></span>");
    info.factsSource.innerHTML = source;

    // 04 OpenType
    var ot = "";
    if (row.features.length) {
      ot += '<div class="feature-wrap">' + row.features.map(function (f) {
        var isSs = /^ss\d+$/.test(f);
        return '<span class="feature' + (isSs ? " ss" : "") + '">' + esc(f) + "</span>";
      }).join("") + "</div>";
      ot += '<p style="font-size:11px;color:var(--muted);margin:10px 0 0">' + row.features.length + " 个特性标签</p>";
    } else {
      ot = '<p class="feature-empty">没有 GSUB/GPOS 特性标签。</p>';
    }
    if (row.stylesets.length) {
      ot += '<p style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:16px 0 6px">样式集</p>' +
        '<div class="feature-wrap">' + row.stylesets.map(function (s) { return '<span class="feature ss">' + esc(s) + "</span>"; }).join("") + "</div>";
    }
    info.factsOt.innerHTML = ot;

    // 05 weights & members
    var weightHtml = '<div class="weights"><b style="font-family:var(--serif);font-size:19px;font-weight:400">' + row.weightCount + "</b> 档</div>";
    if (row.weights.length > 1) {
      weightHtml += '<div class="weight-scale">' + row.weights.map(function (_, i) {
        var h = 8 + (i / (row.weights.length - 1)) * 18;
        return '<i style="height:' + h.toFixed(1) + 'px;flex:' + (0.6 + i * 0.12).toFixed(2) + '"></i>';
      }).join("") + "</div>";
    }
    weightHtml += '<div class="weights" style="margin-top:12px">' + row.weights.map(function (w) {
      return '<span class="weight-chip">' + esc(w) + "</span>";
    }).join("") + "</div>";
    weightHtml += '<p style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:18px 0 6px">成员字体</p>' +
      '<div class="feature-wrap">' + row.members.map(function (m) {
        return '<span class="feature" style="font-family:var(--mono)">' + esc(m) + "</span>";
      }).join("") + "</div>";

    var familyRows = ROWS.filter(function (other) { return other.family === row.family && other.id !== row.id; });
    if (familyRows.length) {
      weightHtml += '<p style="font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:18px 0 4px">同族其他条目</p>' +
        '<div class="same-family">' + familyRows.map(function (other) {
          return '<a href="font.html?id=' + other.id + '"><span>No. ' + other.key + " · " + esc(other.family) +
            (other.subfamily ? " " + esc(other.subfamily) : "") + '</span><span class="fmt">' + esc(other.format) + "</span></a>";
        }).join("") + "</div>";
    }
    info.factsWeights.innerHTML = weightHtml;

    // 06 font resources
    var filenames = Array.from(new Set(row.files.map(function (file) {
      return file.slice(file.lastIndexOf("/") + 1);
    })));
    var texmf = row.files.filter(function (file) { return file.includes("/"); });
    var resources = kv("公开来源", row.sources.length
      ? '<span class="links">' + resourceLinks(row.sources) + "</span>"
      : '<span class="feature-empty">暂无公开链接</span>');
    if (filenames.length) resources += kv("字体文件", filenames.map(esc).join("<br>"), { mono: true });
    if (texmf.length) resources += kv("texmf-dist", texmf.map(esc).join("<br>"), { mono: true });
    info.factsResources.innerHTML = resources;

    // 07 public fields
    info.factsRaw.innerHTML = '<details class="raw"><summary>展开全部 24 列</summary><table class="raw-table"><tbody>' +
      fields.map(function (key) {
        var field = columns[key];
        var value = row[key];
        if (Array.isArray(value)) value = value.join(field.separator || "; ");
        return '<tr><th scope="row"><div class="raw-label" data-column="' + key + '"><span>' +
          esc(field.label) + '</span></div></th><td>' + (value === "" || value == null ? "—" : esc(value)) + "</td></tr>";
      }).join("") + "</tbody></table></details>";

    // clamp toggles
    info.factsNames.querySelectorAll(".clamp .toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var block = btn.closest(".clamp");
        var collapsed = block.classList.toggle("collapsed");
        btn.textContent = collapsed ? "展开全文" : "收起";
      });
    });

    /* --- viewer */

    var pages = Math.max(1, row.pages || (row.specimen ? 1 : 0));
    var mode = "pdf";
    var pdfFile = row.specimen ? row.specimen + "-" + row.family + ".pdf" : null;
    var pdfDir = "pdf/" + encodeURIComponent(pdfFile || "");

    var shell = document.getElementById("pdf-shell");
    var object = document.getElementById("pdf-object");
    var imageShell = document.getElementById("image-shell");
    var fallback = document.getElementById("pdf-fallback");
    var openBtn = document.getElementById("open-pdf");

    if (!row.specimen) {
      shell.parentNode.innerHTML = '<p class="missing-specimen">暂无样张。</p>';
      document.querySelector(".viewer-tools").style.display = "none";
      document.getElementById("specimen-caption").textContent = "没有样张";
    } else {
      /* every page of the specimen PDF, stacked: page 1 is the specimen sheet,
         page 2 the style-set comparison. The embedded PDF scrolls through both,
         the image fallback stacks the same pages. */
      var stack = "";
      for (var index = 1; index <= pages; index++) {
        stack += '<img src="specimens/' + row.specimen + "-" + index + '.webp" alt="' +
          esc(row.family) + " 样张，第 " + index + ' 页"' + (index > 1 ? ' loading="lazy"' : "") + ">";
      }
      imageShell.innerHTML = stack;
      if (fallback) fallback.insertAdjacentHTML("afterbegin", stack);

      var size = (row.sizes || [])[0];
      if (size && size[0] && size[1]) shell.style.setProperty("--ar", size[0] + " / " + size[1]);

      object.setAttribute("data", pdfDir +
        "#zoom=page-width&view=FitH&toolbar=0&navpanes=0&statusbar=0&messages=0");
      openBtn.setAttribute("href", pdfDir + "#zoom=page-width");

      document.getElementById("specimen-caption").textContent =
        "PDF · 共 " + pages + " 页" +
        (pages > 1 ? " · 样张与样式集对照" : "");
      document.getElementById("specimen-pages").textContent =
        row.format + " · " + row.outlines.join(" / ");

      document.getElementById("view-mode").addEventListener("click", function (event) {
        var btn = event.target.closest("[data-mode]");
        if (!btn) return;
        mode = btn.getAttribute("data-mode");
        document.querySelectorAll("#view-mode button").forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn);
        });
        shell.hidden = mode !== "pdf";
        imageShell.hidden = mode !== "image";
        imageShell.scrollTop = 0;
      });

      /* image mode: drag the pages up and down with the pointer */
      var drag = null;
      imageShell.addEventListener("pointerdown", function (event) {
        drag = { y: event.clientY, top: imageShell.scrollTop };
        imageShell.classList.add("is-dragging");
        if (imageShell.setPointerCapture) imageShell.setPointerCapture(event.pointerId);
      });
      imageShell.addEventListener("pointermove", function (event) {
        if (!drag) return;
        imageShell.scrollTop = drag.top - (event.clientY - drag.y);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (name) {
        imageShell.addEventListener(name, function () {
          drag = null;
          imageShell.classList.remove("is-dragging");
        });
      });

      imageShell.addEventListener("error", function (event) {
        if (!event.target.matches("img")) return;
        event.target.replaceWith(
          Object.assign(document.createElement("p"), {
            className: "missing-specimen",
            textContent: "样张暂时无法加载，请打开 PDF 查看。"
          })
        );
      }, true);
    }

    /* keyboard paging */
    document.addEventListener("keydown", function (event) {
      if (event.target.matches("input, textarea, select")) return;
      if (event.key === "ArrowLeft" && prev) location.href = "font.html?id=" + prev.id;
      if (event.key === "ArrowRight" && next) location.href = "font.html?id=" + next.id;
    });
  }

  if (page === "index") initIndex();
  else initEntry();
  initHelp();
})();