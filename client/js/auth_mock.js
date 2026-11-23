/* DEMO ONLY. Fake session kept in sessionStorage so the UI flow can be shown.
   Replace login() with a call to the Hub API (POST /auth/login) and keep the token instead.
   The Hub, not this file, decides what each role is allowed to see. */
(function () {
    var KEY = "eclearance_session";

    function get() {
        try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; }
    }
    function set(session) {
        try { sessionStorage.setItem(KEY, JSON.stringify(session)); } catch (e) { }
    }
    function clear() {
        try { sessionStorage.removeItem(KEY); } catch (e) { }
    }

    window.Auth = {
        current: get,
        login: function (username, role) {
            set({ username: username, role: role });
        },
        logout: function () {
            clear();
            window.location.href = "landing.html";
        },
        home: function (role) {
            return role === "student" ? "student.html" : "portal.html";
        },
        require: function () {
            var s = get();
            if (!s) { window.location.replace("login.html"); }
            return s;
        }
    };

    function signOut(event) {
        event.preventDefault();
        window.Auth.logout();
    }

    document.addEventListener("DOMContentLoaded", function () {
        // Students never stay on the placeholder page: send them to their own page.
        var page = window.location.pathname.split("/").pop();
        var me = get();
        if (me && me.role === "student" && page === "portal.html") {
            window.location.replace("student.html");
            return;
        }

        // Any element with data-signout signs the person out.
        document.querySelectorAll("[data-signout]").forEach(function (el) {
            el.addEventListener("click", signOut);
        });

        // On pages with a "Sign in" nav link (like the landing page), show "Sign out" when signed in.
        if (get()) {
            document.querySelectorAll('a[data-signin], .nav a[href$="login.html"]').forEach(function (a) {
                a.textContent = "Sign out";
                a.setAttribute("href", "#");
                a.addEventListener("click", signOut);
            });
        }
    });
})();