/* =========================================
   otp.js – OTP Verification
   ========================================= */

let pendingData = null;
let countdownTimer = null;
let countdownVal = 60;

// ── Init on load ────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    const raw = sessionStorage.getItem('vaultx_pending');
    if (!raw) { window.location.href = 'index.html'; return; }

    pendingData = JSON.parse(raw);

    // Show target identifier
    document.getElementById('otpTarget').textContent = pendingData.id;
    // Show demo OTP
    document.getElementById('demoOtpDisplay').textContent = pendingData.otp;

    setupBoxListeners();
    startCountdown();
});

// ── OTP Box keyboard handling ────────────────────────────────────────────────
function setupBoxListeners() {
    const boxes = document.querySelectorAll('.otp-box');
    boxes.forEach((box, idx) => {
        box.addEventListener('input', (e) => {
            const val = e.target.value.replace(/\D/g, '');
            e.target.value = val ? val[0] : '';
            if (val && idx < boxes.length - 1) boxes[idx + 1].focus();
            box.classList.toggle('filled', !!val);
            hideError();
        });
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !box.value && idx > 0) {
                boxes[idx - 1].focus();
                boxes[idx - 1].value = '';
                boxes[idx - 1].classList.remove('filled');
            }
            if (e.key === 'ArrowLeft' && idx > 0) boxes[idx - 1].focus();
            if (e.key === 'ArrowRight' && idx < boxes.length - 1) boxes[idx + 1].focus();
        });
        box.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
            [...pasted].slice(0, 6).forEach((ch, i) => {
                if (boxes[i]) { boxes[i].value = ch; boxes[i].classList.add('filled'); }
            });
            const next = Math.min(pasted.length, boxes.length - 1);
            boxes[next].focus();
        });
    });
    // Auto-focus first box
    boxes[0].focus();
}

// ── Gather OTP value ──────────────────────────────────────────────────────────
function getOtpValue() {
    return Array.from(document.querySelectorAll('.otp-box'))
        .map(b => b.value).join('');
}

// ── Show/hide error ───────────────────────────────────────────────────────────
function hideError() {
    document.getElementById('otpError').style.display = 'none';
}
function showError(msg) {
    const el = document.getElementById('otpError');
    el.textContent = msg;
    el.style.display = 'block';
}

// ── Countdown ─────────────────────────────────────────────────────────────────
function startCountdown() {
    countdownVal = 60;
    document.getElementById('timerText').style.display = 'inline';
    document.getElementById('resendBtn').style.display = 'none';
    document.getElementById('countdown').textContent = countdownVal;

    clearInterval(countdownTimer);
    countdownTimer = setInterval(() => {
        countdownVal--;
        document.getElementById('countdown').textContent = countdownVal;
        if (countdownVal <= 0) {
            clearInterval(countdownTimer);
            document.getElementById('timerText').style.display = 'none';
            document.getElementById('resendBtn').style.display = 'inline';
        }
    }, 1000);
}

function resendOtp() {
    // Generate new OTP
    const newOtp = String(Math.floor(100000 + Math.random() * 900000));
    pendingData.otp = newOtp;
    sessionStorage.setItem('vaultx_pending', JSON.stringify(pendingData));
    document.getElementById('demoOtpDisplay').textContent = newOtp;
    // Clear boxes
    document.querySelectorAll('.otp-box').forEach(b => { b.value = ''; b.classList.remove('filled'); });
    document.querySelectorAll('.otp-box')[0].focus();
    hideError();
    startCountdown();

    // Flash banner
    const banner = document.getElementById('otpBanner');
    banner.style.borderColor = '#4ade80';
    setTimeout(() => banner.style.borderColor = '', 1500);
}

// ── Verify ────────────────────────────────────────────────────────────────────
function verifyOtp() {
    hideError();
    const entered = getOtpValue();
    if (entered.length < 6) return showError('Please enter all 6 digits.');

    const btn = document.getElementById('verifyBtn');
    btn.disabled = true;
    btn.querySelector('.btn-text').style.display = 'none';
    btn.querySelector('.btn-spinner').style.display = 'flex';

    setTimeout(() => {
        if (entered !== pendingData.otp) {
            btn.disabled = false;
            btn.querySelector('.btn-text').style.display = 'inline';
            btn.querySelector('.btn-spinner').style.display = 'none';
            // Shake boxes
            document.querySelectorAll('.otp-box').forEach(b => {
                b.style.borderColor = '#f87171';
                setTimeout(() => b.style.borderColor = '', 800);
            });
            return showError('Incorrect OTP. Please try again.');
        }

        // ── Success ──
        clearInterval(countdownTimer);

        if (pendingData.action === 'register') {
            // Save new user
            const users = JSON.parse(localStorage.getItem('vaultx_users') || '{}');
            users[pendingData.id] = {
                name: pendingData.name,
                id: pendingData.id,
                password: btoa(pendingData.pass),
                createdAt: new Date().toISOString(),
                files: []
            };
            localStorage.setItem('vaultx_users', JSON.stringify(users));
        }

        // Set active session
        sessionStorage.setItem('vaultx_session', pendingData.id);
        sessionStorage.removeItem('vaultx_pending');

        window.location.href = 'dashboard.html';
    }, 700);
}
