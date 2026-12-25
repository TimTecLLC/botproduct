(function () {
  const api = window.TimTecCatalog;
  const chat = document.getElementById("chat-box");
  const form = document.getElementById("composer");
  const input = document.getElementById("query");
  const button = document.getElementById("search");
  const contact = document.getElementById("contact");
  let products = [];
  let ready = false;

  api.CONTACT.forEach((line, index) => {
    const row = document.createElement("span");
    if (index === 0) {
      row.className = "contact-name";
      row.textContent = line;
    } else if (line.startsWith("Email:")) {
      row.appendChild(document.createTextNode("Email: "));
      const mail = document.createElement("a");
      mail.href = "mailto:timtec@timtec.org";
      mail.textContent = "timtec@timtec.org";
      row.appendChild(mail);
    } else if (line.startsWith("Website:")) {
      row.appendChild(document.createTextNode("Website: "));
      const site = document.createElement("a");
      site.href = "https://www.timtec.org";
      site.textContent = "www.timtec.org";
      row.appendChild(site);
    } else if (line.startsWith("Phone:")) {
      row.appendChild(document.createTextNode("Phone: "));
      const phone = document.createElement("a");
      phone.href = "tel:+13022928500";
      phone.textContent = "302-292-8500";
      row.appendChild(phone);
    } else {
      row.textContent = line;
    }
    contact.appendChild(row);
  });

  function addRow(sender, content) {
    const row = document.createElement("div");
    row.className = sender === "user" ? "row user" : "row bot";
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    if (typeof content === "string") bubble.textContent = content;
    else bubble.appendChild(content);
    row.appendChild(bubble);
    chat.appendChild(row);
    const rows = chat.querySelectorAll(".row");
    const anchor = sender === "bot" && rows.length > 1 ? rows[rows.length - 2] : row;
    anchor.scrollIntoView({ block: "start", inline: "nearest" });
    return bubble;
  }

  function productCard(product) {
    const card = document.createElement("article");
    card.className = "card";

    const top = document.createElement("div");
    top.className = "card-top";

    const title = document.createElement("h2");
    title.textContent = product.id;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = product.library ? product.library : "Catalog";
    top.append(title, badge);

    const name = document.createElement("p");
    name.className = "iupac";
    name.textContent = product.iupac || "Name not listed";

    const meta = document.createElement("p");
    meta.className = "meta";
    const metaParts = [];
    if (product.formula && product.formula !== "N/A") metaParts.push(`Formula ${product.formula}`);
    if (product.molecularWeight && product.molecularWeight !== "N/A") metaParts.push(`MW ${product.molecularWeight}`);
    metaParts.push(`Purity ${product.purity}`);
    meta.textContent = metaParts.join(" · ");

    const stock = document.createElement("p");
    stock.className = "stock";
    stock.textContent = product.stock;

    const lead = document.createElement("p");
    lead.className = "lead";
    lead.textContent = `Lead time: ${product.lead}`;

    const prices = document.createElement("ul");
    prices.className = "prices";
    product.prices.forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.dose}: ${item.price}`;
      prices.appendChild(li);
    });

    card.append(top, name, meta, stock, lead, prices);

    if (api.isTimTecCatalogId(product.id)) {
      const actions = document.createElement("div");
      actions.className = "actions";
      const coa = document.createElement("a");
      coa.href = api.coaUrl(product.id);
      coa.target = "_blank";
      coa.rel = "noopener noreferrer";
      coa.textContent = "CoA PDF";
      const sds = document.createElement("a");
      sds.href = api.sdsUrl(product.id);
      sds.target = "_blank";
      sds.rel = "noopener noreferrer";
      sds.textContent = "SDS PDF";
      const mail = document.createElement("a");
      mail.href = api.inquiryMailto(product);
      mail.textContent = "Email TimTec";
      actions.append(coa, sds, mail);
      card.appendChild(actions);
    }

    return card;
  }

  function virtualNotice() {
    const wrap = document.createElement("div");
    const title = document.createElement("p");
    title.className = "summary";
    title.textContent = "MCL-5000 is a virtual screening collection. It is not a purchasable compound.";
    const detail = document.createElement("p");
    detail.textContent = "This catalog does not list a structure, formula, price, or stock location for it. For library questions, email timtec@timtec.org.";
    wrap.append(title, detail);
    return wrap;
  }

  function renderResults(query, found) {
    const wrap = document.createElement("div");
    if (found.virtual) return virtualNotice();
    if (!found.total) {
      const empty = document.createElement("p");
      empty.textContent = `No products found matching “${query}”. Try a full or partial TimTec ID, a compound name, or an exact SMILES string. You can also use the CoA and SDS tools, or email timtec@timtec.org.`;
      const tools = document.createElement("p");
      tools.className = "actions";
      const coa = document.createElement("a");
      coa.href = "https://structure.timtec.org/coa";
      coa.target = "_blank";
      coa.rel = "noopener noreferrer";
      coa.textContent = "CoA tool";
      const sds = document.createElement("a");
      sds.href = "https://structure.timtec.org/msds";
      sds.target = "_blank";
      sds.rel = "noopener noreferrer";
      sds.textContent = "SDS tool";
      tools.append(coa, sds);
      wrap.append(empty, tools);
      return wrap;
    }

    const pageSize = found.pageSize || api.PAGE_SIZE || 12;
    let shown = Math.min(pageSize, found.results.length);
    const summary = document.createElement("p");
    summary.className = "summary";
    const list = document.createElement("div");
    list.className = "result-list";

    function updateSummary() {
      summary.textContent = found.total === 1
        ? "Found 1 matching product."
        : `Showing ${shown} of ${found.total} matching products.`;
    }

    function appendPage() {
      const next = found.results.slice(shown, shown + pageSize);
      next.forEach((product) => list.appendChild(productCard(product)));
      shown += next.length;
      updateSummary();
      more.hidden = shown >= found.results.length;
    }

    const more = document.createElement("button");
    more.type = "button";
    more.className = "more";
    more.textContent = "Show more";
    more.addEventListener("click", () => {
      appendPage();
      more.scrollIntoView({ block: "nearest", inline: "nearest" });
    });

    found.results.slice(0, shown).forEach((product) => list.appendChild(productCard(product)));
    updateSummary();
    more.hidden = shown >= found.results.length;
    wrap.append(summary, list, more);
    return wrap;
  }

  function setReady(isReady) {
    ready = isReady;
    input.disabled = !isReady;
    button.disabled = !isReady;
    if (isReady) input.focus();
  }

  function performSearch() {
    const query = input.value.trim();
    if (!query) return;
    addRow("user", query);
    input.value = "";
    if (!ready) {
      addRow("bot", "The catalog is still loading. Please wait a moment and try again.");
      return;
    }
    addRow("bot", renderResults(query, api.searchCatalog(products, query)));
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    performSearch();
  });

  async function loadCatalog() {
    const url = api.catalogRequestUrl(window.location.search);
    try {
      let raw;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        raw = await response.json();
      } catch (primaryError) {
        const fallback = api.catalogFallbackUrl(window.location.search);
        if (!fallback) throw primaryError;
        const response = await fetch(fallback);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        raw = await response.json();
      }
      if (!Array.isArray(raw)) throw new Error("Catalog file is not a product list");
      const loaded = api.filterCustomerCatalog(raw);
      products = loaded.products;
      chat.textContent = "";
      setReady(true);
      addRow(
        "bot",
        `Catalog loaded (${products.length.toLocaleString()} products). Search a TimTec ID, a partial ID such as ST0919, a compound name, or an exact SMILES string.`
      );
    } catch (error) {
      chat.textContent = "";
      setReady(false);
      addRow("bot", `The catalog could not be loaded (${error.message}). Refresh the page, or email timtec@timtec.org.`);
    }
  }

  loadCatalog();
})();
