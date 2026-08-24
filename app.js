const cursor = document.querySelector(".cursor");
window.addEventListener("mousemove", (e) => {
    gsap.to(cursor, {
        x: e.clientX,
        y: e.clientY,
        duration: 0.2
    });
});

const canvas = document.getElementById("noiseCanvas");
const ctx = canvas.getContext("2d");

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resize();

window.addEventListener("resize", resize);

const particles = [];

const SMALL_COUNT = 5000;
for (let i = 0; i < SMALL_COUNT; i++) {
    particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 1.8 + 0.3,
        alpha: Math.random() * 0.6 + 0.2,
        vx: (Math.random() - 0.5) * 0.19,
        vy: (Math.random() - 0.5) * 0.19
    });
}

particles.forEach(p => {
    gsap.to(p, {
        alpha: Math.random() * 0.7 + 0.2,
        duration: 2 + Math.random() * 5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut"
    });
});


function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;
        if (p.y < -10) p.y = canvas.height + 10;
        if (p.y > canvas.height + 10) p.y = -10;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = "black";
        ctx.fillRect(
            p.x,
            p.y,
            p.size,
            p.size
        );
    }
    requestAnimationFrame(animate);
}


animate();
var USERS_KEY   = "auth_users";
  var SESSION_KEY = "auth_session";

  function getUsers() {
    var data = localStorage.getItem(USERS_KEY);
    if (data) {
      return JSON.parse(data);
    } else {
      return {};
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getSession() {
    var data = localStorage.getItem(SESSION_KEY);
    if (data) {
      return JSON.parse(data);
    } else {
      return null;
    }
  }

  function setSession(email) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ email: email }));
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function showMsg(text, type) {
    var el = document.getElementById("msg");
    el.textContent = text;
    el.className = type; 
  }

  function clearMsg() {
    var el = document.getElementById("msg");
    el.textContent = "";
    el.className = "";
    el.style.display = "none";
  }

  function switchTab(tab) {
    var btns = document.querySelectorAll(".tab-btn");
    var loginForm  = document.getElementById("loginForm");
    var signupForm = document.getElementById("signupForm");
    clearMsg();

    if (tab === "login") {
      btns[0].classList.add("active");
      btns[1].classList.remove("active");
      loginForm.classList.add("active");
      signupForm.classList.remove("active");
    } else {
      btns[1].classList.add("active");
      btns[0].classList.remove("active");
      signupForm.classList.add("active");
      loginForm.classList.remove("active");
    }
  }

  function handleLogin() {
    var email = document.getElementById("loginEmail").value.trim();
    var pass  = document.getElementById("loginPassword").value;

    if (email === "") {
      showMsg("fill this field", "error");
    } else if (pass === "") {
      showMsg("fill this field", "error");
    } else {
      var users = getUsers();

      if (!users[email]) {
        showMsg("The email is not registered.", "error");
      } else if (users[email].password !== (pass)) {
        showMsg("The password is incorrect.", "error");
      } else {
        setSession(email);
        showDashboard(email);
      }
    }
  }
  function handleSignup() {
    var name    = document.getElementById("signupName").value.trim();
    var email   = document.getElementById("signupEmail").value.trim();
    var pass    = document.getElementById("signupPassword").value;
    var confirm = document.getElementById("signupConfirm").value;

    if (name === "") {
      showMsg("fill this field", "error");
    } else if (email === "") {
      showMsg("fill this field", "error");
    } else if (pass.length < 6) {
      showMsg("Password must be at least 6 characters long.", "error");
    } else if (pass !== confirm) {
      showMsg("Passwords do not match.", "error");
    } else {
      var users = getUsers();

      if (users[email]) {
        showMsg("This email is already registered.", "error");
      } else {
        users[email] = {
          name: name,
          password: (pass),
          createdAt: new Date().toISOString()
        };
        saveUsers(users);
        setSession(email);
        showDashboard(email);
      }
    }
  }
  function showDashboard(email) {
    var users = getUsers();
    var user  = users[email];

    document.getElementById("authSection").style.display = "none";
    document.getElementById("dashboard").classList.add("active");

    var initials = user.name.charAt(0).toUpperCase();
    document.getElementById("dashInitials").textContent = initials;
    document.getElementById("dashName").textContent = "Welcome, " + user.name + "!";
    document.getElementById("dashEmail").textContent = email;
  }
  function handleLogout() {
    clearSession();
    document.getElementById("authSection").style.display = "block";
    document.getElementById("dashboard").classList.remove("active");
    document.getElementById("loginEmail").value = "";
    document.getElementById("loginPassword").value = "";
    switchTab("login");
  }

  window.onload = function() {
    var session = getSession();
    if (session !== null) {
      var users = getUsers();
      if (users[session.email]) {
        showDashboard(session.email);
      }
    }
  };