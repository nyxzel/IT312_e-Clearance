/* Every page gets its data through this file, so the screens never touch the database.
   MOCK = true uses sample data. When the Hub API is ready, set MOCK = false and fill in BASE.
   Planned Hub endpoints used here: GET /students/me/clearance (status, deadline and slip in one response). */
var Api = (function () {
    var MOCK = true;
    var BASE = "http://127.0.0.1:5000/api";   // placeholder, change to your Hub address

    var STUDENT = { name: "Ana Reyes", id: "2024-00123", program: "BS Information Technology", year: 3, email: "ana.reyes@dnsc.edu.ph" };

    function hoursAgo(h) { return new Date(Date.now() - h * 3600000).toISOString(); }

    function office(key, name, ok, reason, action, hours, source) {
        return {
            key: key, name: name, status: ok ? "CLEARED" : "HOLD", reason: reason,
            action: ok ? "Nothing to do." : action, updated: hoursAgo(hours), source: source
        };
    }

    // Sample students for the demo switcher. Names and IDs are made up.
    function build(scenario) {
        var cleared = scenario === "cleared", loa = scenario === "loa";
        var offices = [
            loa ? office("registrar", "Registrar", false, "You are on a leave of absence this semester.", "Visit the Registrar to update your enrollment status.", 3, "Registrar system")
                : office("registrar", "Registrar", true, "Enrolled, " + STUDENT.program + ", year " + STUDENT.year + ".", "", 3, "Registrar system"),
            cleared ? office("library", "Library", true, "No unreturned books and no unpaid fines.", "", 9, "Nightly Library export")
                : office("library", "Library", false, "1 unreturned book and an unpaid fine of \u20B115.00.", "Return the book at the Library counter and pay the fine.", 9, "Nightly Library export"),
            cleared ? office("accounting", "Accounting", true, "No unpaid tuition or fee balance.", "", 14, "Daily Accounting spreadsheet")
                : office("accounting", "Accounting", false, "Unpaid balance of \u20B11,500.00.", "Settle your balance at the Cashier. It shows here after the next daily update.", 14, "Daily Accounting spreadsheet"),
            office("affairs", "Student Affairs", true, "No org memberships or equipment on hold.", "", 20, "Entered by staff in the Hub")
        ];
        var holds = offices.filter(function (o) { return o.status === "HOLD"; }).length;
        return {
            student: STUDENT,
            offices: offices,
            overall: { status: holds === 0 ? "CLEARED" : "HOLD", holds: holds, total: offices.length },
            deadline: { date: "2026-12-11", note: "10 working days, skipping weekends and Philippine holidays" },
            slip: holds === 0 ? { code: "ECH-4F7K-92QX" } : null
        };
    }

    function getMyClearance(scenario) {
        if (MOCK) {
            return new Promise(function (resolve) {
                setTimeout(function () { resolve(build(scenario || "holds")); }, 450);
            });
        }
        // Real call, to finish later: send the token from login, then map errors to clear messages.
        return fetch(BASE + "/students/me/clearance", { headers: { Authorization: "Bearer " + (Auth.current() || {}).token } })
            .then(function (res) {
                if (res.status === 401) { throw new Error("signin"); }
                if (res.status === 403) { throw new Error("forbidden"); }
                if (!res.ok) { throw new Error("server"); }
                return res.json();
            });
    }

    return { getMyClearance: getMyClearance };
})();