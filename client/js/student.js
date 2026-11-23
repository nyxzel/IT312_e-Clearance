(function () {
    var session = Auth.require();                       // not signed in: go to login.html
    if (!session) { return; }
    if (session.role !== "student") { window.location.replace("portal.html"); return; }

    var scenario = "holds";
    var current = null;
    var $ = function (id) { return document.getElementById(id); };
    function say(text) { $("live").textContent = text; }

    function fmt(iso) {
        return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
    }

    function drawQr(box, code) {            // sample pattern made from the code. Not scannable yet.
        box.textContent = "";
        var seed = 0;
        for (var i = 0; i < code.length; i++) { seed = (seed * 31 + code.charCodeAt(i)) >>> 0; }
        function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; }
        var N = 21;
        for (var y = 0; y < N; y++) {
            for (var x = 0; x < N; x++) {
                var finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
                var on;
                if (finder) {
                    var fx = x % 14 < 7 ? x % 14 : x - 14, fy = y % 14 < 7 ? y % 14 : y - 14;
                    on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5);
                } else { on = rnd() > 0.5; }
                var cell = document.createElement("i");
                if (on) { cell.className = "on"; }
                box.appendChild(cell);
            }
        }
    }

    function render(d) {
        current = d;
        var first = d.student.name.split(" ")[0];
        $("hi").textContent = "Hi, " + first + ".";
        $("signed-as").textContent = "Signed in as " + session.username;

        var meta = $("meta"); meta.textContent = "";
        [d.student.id, d.student.program, "Year " + d.student.year].forEach(function (t) {
            var s = document.createElement("span"); s.textContent = t; meta.appendChild(s);
        });

        var ok = d.overall.status === "CLEARED";
        var chip = $("overall-chip");
        chip.textContent = ok ? "CLEARED" : "ON HOLD";
        chip.className = "chip big " + (ok ? "ok" : "hold");
        $("overall-text").textContent = ok
            ? "Every office has cleared you. Your clearance slip is ready."
            : d.overall.holds + " of " + d.overall.total + " offices still need action. Fix the holds below, then refresh.";
        $("overall-count").textContent = (d.overall.total - d.overall.holds) + " of " + d.overall.total + " offices cleared";

        var list = $("offices"); list.textContent = "";
        d.offices.forEach(function (o) {
            var li = document.createElement("li");
            var h = document.createElement("h3"); h.textContent = o.name;
            var c = document.createElement("span"); c.className = "chip " + (o.status === "CLEARED" ? "ok" : "hold"); c.textContent = o.status;
            var why = document.createElement("p"); why.textContent = o.reason;
            var next = document.createElement("p"); next.className = "next"; next.textContent = o.action;
            var src = document.createElement("p"); src.className = "src"; src.textContent = o.source + ". Updated " + fmt(o.updated);
            [h, c, why, next, src].forEach(function (n) { li.appendChild(n); });
            list.appendChild(li);
        });

        var due = new Date(d.deadline.date + "T23:59:59");
        var days = Math.ceil((due - new Date()) / 86400000);
        $("deadline").textContent = due.toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        $("deadline-note").textContent = days >= 0
            ? days + (days === 1 ? " day left. " : " days left. ") + d.deadline.note + "."
            : "The deadline has passed. See the Registrar. " + d.deadline.note + ".";

        var slip = $("slip-card"), has = !!d.slip;
        slip.classList.toggle("locked", !has);
        $("slip-title").textContent = has ? "Clearance slip" : "Clearance slip (locked)";
        $("slip-name").textContent = d.student.name + ", " + d.student.id;
        $("slip-code").textContent = has ? d.slip.code : "Not available yet";
        $("slip-note").textContent = has
            ? "Show this at any office. They can scan it or type the code to verify it."
            : "It unlocks when all " + d.overall.total + " offices have cleared you.";
        drawQr($("qr-grid"), has ? d.slip.code : "LOCKED-SLIP");
        $("copy").disabled = !has; $("print").disabled = !has;
        $("updated").textContent = "Last checked " + fmt(new Date().toISOString());
    }

    function showError(err) {
        var m = "We couldn\u2019t load your clearance. Check your connection and try again.";
        if (err && err.message === "signin") { m = "Your session ended. Please sign in again."; }
        if (err && err.message === "forbidden") { m = "This page is only for students."; }
        $("error-text").textContent = m;
        $("error").classList.add("show");
        $("loading").hidden = true;
        say(m);
    }

    function load(announce) {
        $("error").classList.remove("show");
        $("loading").hidden = false;
        $("refresh").disabled = true;
        return Api.getMyClearance(scenario).then(function (d) {
            render(d);
            $("loading").hidden = true;
            if (announce) { say("Status updated. " + (d.overall.status === "CLEARED" ? "You are cleared." : "You still have holds.")); }
        }).catch(showError).then(function () { $("refresh").disabled = false; });
    }

    $("refresh").addEventListener("click", function () { load(true); });
    $("retry").addEventListener("click", function () { load(false); });
    $("scenario").addEventListener("change", function (e) { scenario = e.target.value; load(false); });

    $("copy").addEventListener("click", function () {
        if (!current || !current.slip) { return; }
        var code = current.slip.code;
        var done = function () { say("Code copied."); $("copy").textContent = "Copied"; setTimeout(function () { $("copy").textContent = "Copy code"; }, 1800); };
        if (navigator.clipboard) { navigator.clipboard.writeText(code).then(done, function () { say("Copy failed. Select the code and copy it by hand."); }); }
        else { say("Copy is not available in this browser. Select the code and copy it by hand."); }
    });
    $("print").addEventListener("click", function () { window.print(); });

    load(false);
})();