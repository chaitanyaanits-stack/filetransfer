/* =========================================
   auth.js – Registration, Login, Multi-user
   ========================================= */

// ── Helpers ──────────────────────────────────────────────────────────────────
function showToast(msg, type = 'info') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = `toast ${type} show`;
    setTimeout(() => t.classList.remove('show'), 3500);
}

function showError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
}

function hideError(id) {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.querySelector('.btn-text').style.display = loading ? 'none' : 'inline';
    btn.querySelector('.btn-spinner').style.display = loading ? 'flex' : 'none';
}

// ── Password show/hide ────────────────────────────────────────────────────────
function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    const open = btn.querySelector('.eye-open');
    const closed = btn.querySelector('.eye-closed');
    if (input.type === 'password') {
        input.type = 'text';
        open.style.display = 'none';
        closed.style.display = 'block';
    } else {
        input.type = 'password';
        open.style.display = 'block';
        closed.style.display = 'none';
    }
}

// ── Password strength ─────────────────────────────────────────────────────────
function checkStrength(val) {
    const fill = document.getElementById('strengthFill');
    const label = document.getElementById('strengthLabel');
    if (!fill) return;
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;

    const map = [
        { w: '0%', bg: 'transparent', lbl: '' },
        { w: '25%', bg: '#f87171', lbl: '🔴 Weak' },
        { w: '50%', bg: '#fbbf24', lbl: '🟡 Fair' },
        { w: '75%', bg: '#60a5fa', lbl: '🔵 Good' },
        { w: '100%', bg: '#4ade80', lbl: '🟢 Strong' },
    ];
    const s = map[score];
    fill.style.width = s.w;
    fill.style.background = s.bg;
    label.textContent = s.lbl;
}

// ── Tab Switcher ──────────────────────────────────────────────────────────────
function switchTab(tab) {
    const lf = document.getElementById('loginForm');
    const rf = document.getElementById('registerForm');
    const tl = document.getElementById('tabLogin');
    const tr = document.getElementById('tabRegister');
    hideError('loginError');
    hideError('registerError');
    if (tab === 'login') {
        lf.style.display = 'block';
        rf.style.display = 'none';
        tl.classList.add('active');
        tr.classList.remove('active');
    } else {
        lf.style.display = 'none';
        rf.style.display = 'block';
        tr.classList.add('active');
        tl.classList.remove('active');
    }
}

// ── Storage helpers ───────────────────────────────────────────────────────────
function getUsers() {
    return JSON.parse(localStorage.getItem('vaultx_users') || '{}');
}
function saveUsers(users) {
    localStorage.setItem('vaultx_users', JSON.stringify(users));
}
function normalizeId(id) {
    return id.trim().toLowerCase();
}

// ── OTP Generator ─────────────────────────────────────────────────────────────
function generateOTP() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

// ── Register ──────────────────────────────────────────────────────────────────
function handleRegister(e) {
    e.preventDefault();
    hideError('registerError');

    const name = document.getElementById('regName').value.trim();
    const id = normalizeId(document.getElementById('regId').value);
    const pass = document.getElementById('regPassword').value;
    const confirm = document.getElementById('regConfirm').value;

    if (!name || !id || !pass) return showError('registerError', 'All fields are required.');
    if (pass.length < 8) return showError('registerError', 'Password must be at least 8 characters.');
    if (pass !== confirm) return showError('registerError', 'Passwords do not match.');

    const users = getUsers();
    if (users[id]) return showError('registerError', 'An account with this email/phone already exists.');

    setLoading('registerBtn', true);

    setTimeout(() => {
        const otp = generateOTP();
        // Temporarily store pending registration
        sessionStorage.setItem('vaultx_pending', JSON.stringify({ name, id, pass, otp, action: 'register' }));

        setLoading('registerBtn', false);
        // Navigate to OTP page
        window.location.href = 'otp.html';
    }, 800);
}

// ── Login ─────────────────────────────────────────────────────────────────────
function handleLogin(e) {
    e.preventDefault();
    hideError('loginError');

    const id = normalizeId(document.getElementById('loginId').value);
    const pass = document.getElementById('loginPassword').value;

    if (!id || !pass) return showError('loginError', 'Please fill in all fields.');

    setLoading('loginBtn', true);

    setTimeout(() => {
        const users = getUsers();
        const user = users[id];

        if (!user) {
            setLoading('loginBtn', false);
            return showError('loginError', 'No account found. Please register first.');
        }
        if (user.password !== btoa(pass)) {
            setLoading('loginBtn', false);
            return showError('loginError', 'Incorrect password.');
        }

        const otp = generateOTP();
        sessionStorage.setItem('vaultx_pending', JSON.stringify({ id, otp, action: 'login' }));
        setLoading('loginBtn', false);
        window.location.href = 'otp.html';
    }, 800);
}
