// Résumé page of Milena Marinkovic. Author: Milena Marinkovic / Claude Code, 26 December 2026.
// Skills: a row of buttons. A skill shows its methods, and a method shows the experience
// lines where it was used. Skills and methods are read from the plain skills list in the
// page, and the lines from the data-methods and data-strands tags on the experience, so
// nothing is typed twice. The page reads in full without this script.
(function () {
  var doc = document;
  var jobs = [].slice.call(doc.querySelectorAll("#experience details.job"));
  var tabs = doc.getElementById("skill-tabs");
  var chips = doc.getElementById("method-chips");
  var evidence = doc.getElementById("evidence");

  function el(tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) { node.className = cls; }
    if (text) { node.textContent = text; }
    return node;
  }
  function clean(node) { return node.textContent.replace(/\s+/g, " ").trim(); }
  function tagged(li, attr, key) {
    return (" " + (li.getAttribute(attr) || "") + " ").indexOf(" " + key + " ") > -1;
  }
  function count(attr, key) {
    return doc.querySelectorAll("#experience li[" + attr + '~="' + key + '"]').length;
  }
  // A note is a statement about a method which is not tied to one role.
  function noteFor(key) {
    return doc.querySelector('.notes [data-note~="' + key + '"]');
  }

  // The skills and their methods, as written in the plain list.
  var skills = [].slice.call(doc.querySelectorAll(".skills-plain li")).map(function (li) {
    return {
      key: li.getAttribute("data-skill"),
      hash: li.getAttribute("data-hash"),
      label: clean(li.querySelector("strong")).replace(/:$/, ""),
      methods: [].slice.call(li.querySelectorAll("[data-m]")).map(function (span) {
        return { key: span.getAttribute("data-m"), label: span.getAttribute("data-label") || clean(span) };
      })
    };
  });
  // One more, with no methods of its own: it shows its lines straight away.
  skills.push({ key: "lead", hash: "leading", label: "Leading people and projects", methods: [] });

  var state = { skill: null, method: null };

  // The lines for a tag, grouped by employer, under a title.
  function showLines(title, attr, key) {
    var total = 0;
    var groups = [];
    jobs.forEach(function (job) {
      var lines = [].slice.call(job.querySelectorAll("li")).filter(function (li) { return tagged(li, attr, key); });
      if (!lines.length) { return; }
      total += lines.length;
      var group = el("div", "group");
      var head = el("p", "group-head");
      head.appendChild(el("strong", null, clean(job.querySelector(".where"))));
      head.appendChild(el("span", null, clean(job.querySelector("h3")) + ", " + clean(job.querySelector(".when"))));
      var list = el("ul");
      lines.forEach(function (li) {
        var copy = li.cloneNode(true);
        copy.removeAttribute("data-cv");
        list.appendChild(copy);
      });
      group.appendChild(head);
      group.appendChild(list);
      groups.push(group);
    });
    var heading = el("p", "ev-title", title);
    if (total) { heading.appendChild(el("span", null, total + (total === 1 ? " example" : " examples"))); }
    evidence.appendChild(heading);
    var note = attr === "data-methods" && noteFor(key);
    if (note) {
      var copy = note.cloneNode(true);
      copy.removeAttribute("data-cv");
      copy.removeAttribute("data-note");
      copy.className = "note";
      evidence.appendChild(copy);
    }
    groups.forEach(function (group) { evidence.appendChild(group); });
  }

  function render() {
    [].slice.call(tabs.children).forEach(function (button) {
      button.setAttribute("aria-pressed", String(!!state.skill && button.getAttribute("data-key") === state.skill.key));
    });
    chips.textContent = "";
    evidence.textContent = "";
    chips.hidden = !state.skill || !state.skill.methods.length;
    if (!state.skill) { return; }

    state.skill.methods.forEach(function (method) {
      // A method with no line in the experience is shown, and cannot be opened.
      if (!count("data-methods", method.key) && !noteFor(method.key)) {
        chips.appendChild(el("span", "chip", method.label));
        return;
      }
      var chip = el("button", "chip", method.label);
      chip.type = "button";
      chip.setAttribute("aria-pressed", String(state.method === method));
      chip.addEventListener("click", function () {
        // The row is rebuilt on every change, so put keyboard focus back on the same button.
        var index = [].indexOf.call(chips.children, chip);
        state.method = state.method === method ? null : method;
        update();
        if (chips.children[index]) { chips.children[index].focus(); }
      });
      chips.appendChild(chip);
    });

    if (state.method) {
      showLines(state.method.label.charAt(0).toUpperCase() + state.method.label.slice(1), "data-methods", state.method.key);
    } else if (!state.skill.methods.length) {
      showLines(state.skill.label, "data-strands", state.skill.key);
    }
  }

  // The open skill or method goes in the address, so a link can open the page on it.
  function update() {
    var hash = state.method ? state.method.key : state.skill ? state.skill.hash : "";
    history.replaceState(null, "", hash ? "#" + hash : location.pathname + location.search);
    render();
  }

  skills.forEach(function (skill) {
    var button = el("button", "tab", skill.label);
    button.type = "button";
    button.setAttribute("data-key", skill.key);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", function () {
      state.skill = state.skill === skill ? null : skill;
      state.method = null;
      update();
    });
    tabs.appendChild(button);
  });

  function fromHash() {
    var name = location.hash.slice(1);
    state.skill = null;
    state.method = null;
    skills.forEach(function (skill) {
      if (skill.hash === name) { state.skill = skill; }
      skill.methods.forEach(function (method) {
        if (method.key === name) { state.skill = skill; state.method = method; }
      });
    });
    render();
    if (state.skill) { doc.getElementById("skills").scrollIntoView(); }
  }

  // One button opens or closes every role.
  var toggle = doc.getElementById("toggle-all");
  toggle.hidden = false;
  toggle.addEventListener("click", function () {
    var open = jobs.some(function (job) { return !job.open; });
    jobs.forEach(function (job) { job.open = open; });
    toggle.textContent = open ? "Close all" : "Open all";
  });

  // Printing: open every role, then put them back as they were.
  var before = null;
  window.addEventListener("beforeprint", function () {
    before = jobs.map(function (job) { return job.open; });
    jobs.forEach(function (job) { job.open = true; });
  });
  window.addEventListener("afterprint", function () {
    if (before) { jobs.forEach(function (job, i) { job.open = before[i]; }); }
  });

  doc.documentElement.classList.add("js");
  doc.getElementById("skills-ui").hidden = false;
  window.addEventListener("hashchange", fromHash);
  fromHash();
})();
