// Lógica principal do SOS Silencioso: tema, instalação, admin com senha,
// ações personalizadas (toques + operação secreta), WhatsApp com localização.

const ui = {
  // Calc
  display: document.getElementById('calcDisplay'),
  keypad: document.getElementById('keypad'),
  // Toast
  toastEl: document.getElementById('toast'),
  toastBody: document.querySelector('#toast .toast-body'),
  // Theme
  themeToggle: document.getElementById('themeToggle'),
  themeIcon: document.getElementById('themeIcon'),
  // Footer buttons
  installBtn: document.getElementById('installBtn'),
  adminBtn: document.getElementById('adminBtn'),
  // Admin login
  adminLoginModalEl: document.getElementById('adminLoginModal'),
  adminLoginPassword: document.getElementById('adminLoginPassword'),
  adminLoginBtn: document.getElementById('adminLoginBtn'),
  // Admin modal
  adminModalEl: document.getElementById('adminModal'),
  tapCountInput: document.getElementById('tapCountInput'),
  actionSelect: document.getElementById('actionSelect'),
  phoneField: document.getElementById('phoneField'),
  phoneInput: document.getElementById('phoneInput'),
  emailField: document.getElementById('emailField'),
  emailInput: document.getElementById('emailInput'),
  secretOperation: document.getElementById('secretOperation'),
  secretResult: document.getElementById('secretResult'),
  secretAction: document.getElementById('secretAction'),
  secretPhoneField: document.getElementById('secretPhoneField'),
  secretPhone: document.getElementById('secretPhone'),
  secretEmailField: document.getElementById('secretEmailField'),
  secretEmail: document.getElementById('secretEmail'),
  adminPasswordInput: document.getElementById('adminPasswordInput'),
  // Hot corner
  hotCorner: document.getElementById('hotCorner'),
  // Display area for gestures
  displayArea: document.getElementById('displayArea')
};

// Bootstrap helpers
const toast = new bootstrap.Toast(ui.toastEl);
const adminModal = new bootstrap.Modal(ui.adminModalEl);
const adminLoginModal = new bootstrap.Modal(ui.adminLoginModalEl);

// Estado
let expr = '0';
let deferredPrompt;
const STORAGE_KEY_CFG = 'customAction';
const STORAGE_KEY_ADMIN_PASS = 'adminPassword';

// Helpers UI
function setExprText(t){ expr=t; ui.display.textContent = t || '0'; }
function appendChar(ch){ if(expr==='0') expr=''; expr+=ch; ui.display.textContent=expr; }
function backspace(){ if(expr.length<=1) setExprText('0'); else setExprText(expr.slice(0,-1)); }
function clearExpr(){ setExprText('0'); }
function showToast(msg){ ui.toastBody.textContent = msg; toast.show(); }

// Tema
(function initTheme(){
  const saved = localStorage.getItem('theme') || 'dark';
  document.body.classList.toggle('light-mode', saved==='light');
  ui.themeToggle.checked = (saved==='light');
  ui.themeIcon.textContent = (saved==='light') ? '☀️' : '🌙';
})();
ui.themeToggle.addEventListener('change', () => {
  const isLight = ui.themeToggle.checked;
  document.body.classList.toggle('light-mode', isLight);
  ui.themeIcon.textContent = isLight ? '☀️' : '🌙';
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
});

// Instalação (PWA)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  ui.installBtn.classList.remove('d-none');
});
ui.installBtn.addEventListener('click', async () => {
  if(!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if(outcome==='accepted') showToast('App instalado com sucesso!');
  deferredPrompt = null;
  ui.installBtn.classList.add('d-none');
});

// Senha admin
function hasAdminPassword(){ return !!localStorage.getItem(STORAGE_KEY_ADMIN_PASS); }
function saveAdminPassword(newPass){
  if(!newPass) return;
  const encoded = btoa(newPass);
  localStorage.setItem(STORAGE_KEY_ADMIN_PASS, encoded);
}
function checkAdminPassword(pass){
  const stored = localStorage.getItem(STORAGE_KEY_ADMIN_PASS);
  if(!stored) return true; // Sem senha ainda
  return btoa(pass) === stored;
}

// Abrir Admin
ui.adminBtn.addEventListener('click', () => {
  if (hasAdminPassword()) {
    ui.adminLoginPassword.value = '';
    adminLoginModal.show();
  } else {
    openAdminPanel();
  }
});
ui.adminLoginBtn.addEventListener('click', () => {
  if (checkAdminPassword(ui.adminLoginPassword.value)) {
    adminLoginModal.hide();
    openAdminPanel();
  } else {
    showToast('Senha incorreta');
  }
});

// Carregar/Salvar config
function loadCfg(){
  const raw = localStorage.getItem(STORAGE_KEY_CFG);
  if(!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}
function saveCfg(cfg){
  localStorage.setItem(STORAGE_KEY_CFG, JSON.stringify(cfg));
}

function openAdminPanel(){
  const cfg = loadCfg();
  // Toques
  ui.tapCountInput.value = cfg.tapCount || 5;
  ui.actionSelect.value = cfg.action || 'notify';
  ui.phoneInput.value = cfg.phone || '';
  ui.emailInput.value = cfg.email || '';
  // Secret op
  ui.secretOperation.value = cfg.secretOp || '';
  ui.secretResult.value = cfg.secretRes || '';
  ui.secretAction.value = cfg.secretAction || '';
  ui.secretPhone.value = cfg.secretPhone || '';
  ui.secretEmail.value = cfg.secretEmail || '';
  // Campos dinâmicos
  toggleActionFields();
  toggleSecretActionFields();
  adminModal.show();
}

// Campos dinâmicos
function toggleActionFields(){
  const v = ui.actionSelect.value;
  ui.phoneField.classList.toggle('d-none', !(v==='call' || v==='whatsapp'));
  ui.emailField.classList.toggle('d-none', v!=='email');
}
function toggleSecretActionFields(){
  const v = ui.secretAction.value;
  ui.secretPhoneField.classList.toggle('d-none', !(v==='call' || v==='whatsapp'));
  ui.secretEmailField.classList.toggle('d-none', v!=='email');
}
ui.actionSelect.addEventListener('change', toggleActionFields);
ui.secretAction.addEventListener('change', toggleSecretActionFields);

// Salvar admin
document.getElementById('saveActionBtn').addEventListener('click', () => {
  const cfg = {
    tapCount: parseInt(ui.tapCountInput.value,10) || 5,
    action: ui.actionSelect.value,
    phone: (ui.phoneInput.value||'').trim(),
    email: (ui.emailInput.value||'').trim(),
    secretOp: (ui.secretOperation.value||'').trim(),
    secretRes: (ui.secretResult.value||'').trim(),
    secretAction: ui.secretAction.value || '',
    secretPhone: (ui.secretPhone.value||'').trim(),
    secretEmail: (ui.secretEmail.value||'').trim()
  };
  saveCfg(cfg);

  const newPass = (ui.adminPasswordInput.value||'').trim();
  if(newPass){
    saveAdminPassword(newPass);
    ui.adminPasswordInput.value = '';
    showToast('Senha do painel atualizada');
  }
  showToast('Configurações salvas');
  adminModal.hide();
});

// Execução de ações
function executarAcao(action, phone, email){
  const baseMsg = 'Preciso de ajuda!';
  if (action === 'whatsapp' && phone) {
    getLocationLink(loc => {
      const msg = baseMsg + loc;
      const waHref = `https://wa.me/${String(phone).replace(/\D/g,'')}?text=${encodeURIComponent(msg)}`;
      window.open(waHref, '_blank');
    });
  } else if (action === 'call' && phone) {
    window.location.href = `tel:${phone}`;
  } else if (action === 'email' && email) {
    const subject = encodeURIComponent('Emergência SOS');
    const body = encodeURIComponent(baseMsg);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  } else if (action === 'notify') {
    showToast('🔔 Painel de notificação acionado!');
  }
}

// Geolocalização (sempre que WhatsApp for acionado)
function getLocationLink(cb){
  if(!navigator.geolocation){ cb(''); return; }
  navigator.geolocation.getCurrentPosition(
    pos => cb(` Localização: https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`),
    ()  => cb(''),
    { enableHighAccuracy:false, timeout:5000, maximumAge:30000 }
  );
}

// Teclado
ui.keypad.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  const key = b.dataset.key; const op = b.dataset.op;
  if (key) appendChar(key);
  else if (op === 'del') backspace();
  else if (op === 'clr') clearExpr();
  else if (op === 'eq') onEquals();
});

function onEquals(){
  try {
    const sanitized = expr.replace(/[^0-9+\-*/().]/g,'');
    const result = Function(`"use strict";return (${sanitized})`)();
    setExprText(String(result ?? '0'));
    // Verificar operação secreta
    const cfg = loadCfg();
    if (cfg.secretOp && cfg.secretRes &&
        sanitized === cfg.secretOp &&
        String(result) === String(cfg.secretRes)) {
      executarAcao(cfg.secretAction, cfg.secretPhone, cfg.secretEmail);
      blink();
    }
  } catch {
    showToast('Expressão inválida');
  }
}

// Gatilho por toques no corpo (janela 1s)
let customTapTimes = [];
document.body.addEventListener('click', () => {
  const cfg = loadCfg();
  if (!cfg.tapCount) return;
  const now = Date.now();
  customTapTimes = customTapTimes.filter(t => now - t < 1000);
  customTapTimes.push(now);
  if (customTapTimes.length >= cfg.tapCount) {
    customTapTimes = [];
    executarAcao(cfg.action, cfg.phone, cfg.email);
    blink();
  }
});

// Gatilhos adicionais: triple-tap hot corner, long-press, swipe-up no display
let tapTimes = [];
ui.hotCorner.addEventListener('click', () => {
  const now = Date.now();
  tapTimes = tapTimes.filter(t => now - t < 650);
  tapTimes.push(now);
  if (tapTimes.length >= 3) { tapTimes = []; blink(); }
});

let lpTimer;
ui.displayArea.addEventListener('pointerdown', () => { lpTimer = setTimeout(() => blink(), 1500); });
['pointerup','pointerleave','pointercancel'].forEach(evt => {
  ui.displayArea.addEventListener(evt, () => clearTimeout(lpTimer));
});
let startY=null;
ui.displayArea.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, {passive:true});
ui.displayArea.addEventListener('touchend', e => {
  if (startY==null) return;
  const endY = e.changedTouches[0].clientY;
  if (startY - endY > 80) blink();
  startY=null;
}, {passive:true});

function blink(){
  ui.displayArea.classList.add('sos-blink');
  setTimeout(()=>ui.displayArea.classList.remove('sos-blink'), 500);
}
