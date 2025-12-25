/* ================= 1. SOUND & DATA ================= */
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator(); const gainNode = audioCtx.createGain();
    osc.connect(gainNode); gainNode.connect(audioCtx.destination);
    if (type === 'click') { osc.type='sine'; osc.frequency.setValueAtTime(800, audioCtx.currentTime); osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime+0.1); gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime+0.1); }
    else if (type === 'success') { osc.type='triangle'; osc.frequency.setValueAtTime(500, audioCtx.currentTime); osc.frequency.linearRampToValueAtTime(1000, audioCtx.currentTime+0.1); gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime+0.5); }
    else { osc.type='sawtooth'; osc.frequency.setValueAtTime(200, audioCtx.currentTime); gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime); gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime+0.2); }
    osc.start(); osc.stop(audioCtx.currentTime+0.5);
}

const PRODUCTS_DB = [
    { id: 1, name: 'Giặt sấy (Theo Kg)', price: 15000, unit: 'kg', cat: 'daily', icon: '🧺' },
    { id: 2, name: 'Áo Sơ mi (Ủi)', price: 20000, unit: 'cái', cat: 'dry', icon: '👔' },
    { id: 3, name: 'Bộ Vest / Suit', price: 90000, unit: 'bộ', cat: 'dry', icon: '🕴️' },
    { id: 4, name: 'Váy Đầm', price: 60000, unit: 'cái', cat: 'dry', icon: '👗' },
    { id: 5, name: 'Giày Sneaker', price: 80000, unit: 'đôi', cat: 'shoes', icon: '👟' },
    { id: 6, name: 'Chăn Mền (Lớn)', price: 50000, unit: 'cái', cat: 'daily', icon: '🛏️' },
    { id: 7, name: 'Gấu bông (Nhỏ)', price: 30000, unit: 'con', cat: 'daily', icon: '🧸' },
    { id: 8, name: 'Combo Sinh Viên (Tuần)', price: 100000, unit: 'gói', cat: 'combo', icon: '🎓' },
    { id: 9, name: 'Thuê bao Tháng (20kg)', price: 250000, unit: 'tháng', cat: 'combo', icon: '📅' },
    { id: 10, name: 'Combo Gia Đình (Full)', price: 500000, unit: 'tháng', cat: 'combo', icon: '👨‍👩‍👧' },
];
const formatMoney = (amount) => amount.toLocaleString('vi-VN') + 'đ';

function showNotify(message, type = 'success') {
    if (type === 'success') playSound('success'); else if (type === 'error') playSound('error'); else playSound('click');
    let container = document.getElementById('toast-container');
    if (!container) { container = document.createElement('div'); container.id = 'toast-container'; document.body.appendChild(container); }
    const toast = document.createElement('div'); toast.className = `toast ${type}`;
    let icon = type === 'error' ? '❌' : (type === 'info' ? 'ℹ️' : '✅');
    toast.innerHTML = `<span class="icon">${icon}</span> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.animation = 'fadeOut 0.5s ease forwards'; setTimeout(() => toast.remove(), 500); }, 3000);
}

/* ================= 2. SPA ROUTING (CHUYỂN BƯỚC) ================= */
let currentStep = 1;

function switchView(step) {
    currentStep = step;
    
    // Ẩn tất cả view
    document.getElementById('view-step-1').classList.add('hidden');
    document.getElementById('view-step-2').classList.add('hidden');
    document.getElementById('view-step-3').classList.add('hidden');

    // Hiện view cần thiết
    document.getElementById('view-step-' + step).classList.remove('hidden');

    // Update Stepper Dots
    document.getElementById('dot-1').className = 'step-dot';
    document.getElementById('dot-2').className = 'step-dot';
    document.getElementById('dot-3').className = 'step-dot';

    if(step === 1) {
        document.getElementById('dot-1').classList.add('active');
        document.getElementById('btnBackHeader').classList.add('hidden'); // Ẩn nút back ở bước 1
        initStep1();
    } 
    else if(step === 2) {
        document.getElementById('dot-1').classList.add('completed');
        document.getElementById('dot-2').classList.add('active');
        document.getElementById('btnBackHeader').classList.remove('hidden');
        initStep2();
    } 
    else if(step === 3) {
        document.getElementById('dot-1').classList.add('completed');
        document.getElementById('dot-2').classList.add('completed');
        document.getElementById('dot-3').classList.add('active');
        document.getElementById('btnBackHeader').classList.remove('hidden');
        initStep3();
    }
    
    window.scrollTo(0,0);
}

// Hàm xử lý nút Back trên Header
function goBack() {
    if(currentStep > 1) switchView(currentStep - 1);
}

document.addEventListener('DOMContentLoaded', () => {
    switchView(1); // Mặc định vào bước 1
});

/* ================= 3. LOGIC TỪNG BƯỚC ================= */
let cart = {};

// --- STEP 1 ---
function initStep1() {
    const savedCart = localStorage.getItem('myCart');
    if (savedCart) cart = JSON.parse(savedCart);
    
    // Load prefs
    const prefs = JSON.parse(localStorage.getItem('orderPrefs'));
    if(prefs) {
        if(document.getElementById('scent')) document.getElementById('scent').value = prefs.scent;
        if(document.getElementById('note')) document.getElementById('note').value = prefs.note;
        const foldRadio = document.querySelector(`input[name="folding"][value="${prefs.folding}"]`);
        if(foldRadio) foldRadio.checked = true;
    }
    renderProducts('all');
    updateTotalBar();
}

function renderProducts(filter) {
    const container = document.getElementById('productGrid');
    container.innerHTML = '';
    PRODUCTS_DB.forEach(p => {
        if (filter === 'all' || p.cat === filter) {
            const qty = cart[p.id] || 0;
            const html = `<div class="product-item"><div class="thumb">${p.icon}</div><div class="p-info"><span class="p-name">${p.name}</span><span class="p-price">${formatMoney(p.price)}</span> <small>/${p.unit}</small></div><div class="qty-control"><div class="btn-qty" onclick="changeQty(${p.id}, -1)">-</div><span style="font-weight:600; width:20px; text-align:center">${qty}</span><div class="btn-qty" onclick="changeQty(${p.id}, 1)">+</div></div></div>`;
            container.innerHTML += html;
        }
    });
}
function filterCat(category, btn) {
    playSound('click');
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts(category);
}
function changeQty(id, delta) {
    playSound('click');
    if (!cart[id]) cart[id] = 0; cart[id] += delta; if (cart[id] <= 0) delete cart[id];
    const activeTab = document.querySelector('.tab-btn.active');
    const currentFilter = activeTab ? activeTab.getAttribute('onclick').match(/'(.*)'/)[1] : 'all';
    renderProducts(currentFilter);
    updateTotalBar();
}
function updateTotalBar() {
    let total = 0;
    for (const [id, qty] of Object.entries(cart)) {
        const p = PRODUCTS_DB.find(x => x.id == id);
        if (p) total += p.price * qty;
    }
    document.getElementById('totalPrice').innerText = formatMoney(total);
    localStorage.setItem('myCart', JSON.stringify(cart));
}
function goToStep2() {
    if (Object.keys(cart).length === 0) { showNotify("Bạn chưa chọn dịch vụ nào!", "error"); return; }
    const scent = document.getElementById('scent').value;
    const note = document.getElementById('note').value;
    const foldingInput = document.querySelector('input[name="folding"]:checked');
    const folding = foldingInput ? foldingInput.value : 'Gấp gọn';
    localStorage.setItem('orderPrefs', JSON.stringify({ scent, folding, note }));
    showNotify("Đang chuyển sang bước tiếp theo...", "info");
    setTimeout(() => { switchView(2); }, 500); // Chuyển View
}

// --- STEP 2 ---
let currentMethod = 'shipper'; 
function initStep2() {
    const dateInput = document.getElementById('dateInput');
    if(dateInput) dateInput.valueAsDate = new Date();
    const savedInfo = JSON.parse(localStorage.getItem('customerInfo'));
    if (savedInfo) {
        document.getElementById('inpName').value = savedInfo.fullname || '';
        document.getElementById('inpPhone').value = savedInfo.phone || '';
        if (savedInfo.method === 'kiosk') {
            switchMethod('kiosk', document.querySelectorAll('.method-btn')[1]);
            if(savedInfo.address) document.getElementById('kioskSelect').value = savedInfo.address;
        } else {
            if(savedInfo.address) document.getElementById('inpAddress').value = savedInfo.address;
        }
    }
}
function switchMethod(method, btnElement) {
    currentMethod = method; playSound('click');
    document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
    const formShipper = document.getElementById('form-shipper');
    const formKiosk = document.getElementById('form-kiosk');
    if (method === 'shipper') { formShipper.classList.remove('hidden'); formKiosk.classList.add('hidden'); }
    else { formShipper.classList.add('hidden'); formKiosk.classList.remove('hidden'); }
}
function selectTime(btn) {
    playSound('click'); document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active')); btn.classList.add('active');
}
function goToStep3() {
    const fullname = document.getElementById('inpName').value;
    const phone = document.getElementById('inpPhone').value;
    if (!fullname || !phone) { showNotify("Vui lòng điền Tên và SĐT!", "error"); return; }
    let info = { fullname, phone, method: currentMethod };
    if (currentMethod === 'shipper') {
        const address = document.getElementById('inpAddress').value;
        const timeBtn = document.querySelector('.time-btn.active');
        if (!address) { showNotify("Vui lòng nhập địa chỉ lấy đồ!", "error"); return; }
        if (!timeBtn) { showNotify("Vui lòng chọn khung giờ!", "error"); return; }
        info.address = address; info.date = document.getElementById('dateInput').value; info.time = timeBtn.innerText;
    } else {
        const kioskName = document.getElementById('kioskSelect').value;
        if (!kioskName) { showNotify("Vui lòng chọn điểm Kiosk!", "error"); return; }
        info.address = kioskName; info.date = "Gửi trong ngày"; info.time = "24/7";
    }
    localStorage.setItem('customerInfo', JSON.stringify(info));
    showNotify("Đã lưu thông tin!", "success");
    setTimeout(() => { switchView(3); }, 500); // Chuyển View
}

// --- STEP 3 ---
function selectPayment(el) {
    playSound('click'); document.querySelectorAll('.payment-opt').forEach(opt => opt.classList.remove('active')); el.classList.add('active');
}
function initStep3() {
    const cart = JSON.parse(localStorage.getItem('myCart'));
    const info = JSON.parse(localStorage.getItem('customerInfo'));
    const prefs = JSON.parse(localStorage.getItem('orderPrefs')) || { scent: 'Không mùi', folding: 'Gấp gọn', note: '' };

    document.getElementById('reviewName').innerText = info.fullname;
    document.getElementById('reviewPhone').innerText = info.phone;
    document.getElementById('reviewAddress').innerText = info.address;
    document.getElementById('reviewTime').innerText = `${info.time} (${info.date})`;

    const badgeEl = document.getElementById('methodBadge');
    const labelAddr = document.getElementById('labelAddress');
    let shipFee = 0;
    if (info.method === 'shipper') {
        badgeEl.innerHTML = `<span class="badge-method badge-shipper">🛵 Shipper lấy tận nơi</span>`; labelAddr.innerText = "Địa chỉ lấy:"; shipFee = 20000;
    } else {
        badgeEl.innerHTML = `<span class="badge-method badge-kiosk">🏢 Gửi tại Smart Kiosk</span>`; labelAddr.innerText = "Điểm gửi:"; shipFee = 0;
    }

    const listContainer = document.getElementById('reviewItems');
    let subTotal = 0; listContainer.innerHTML = '';
    for (const [id, qty] of Object.entries(cart)) {
        const p = PRODUCTS_DB.find(x => x.id == id);
        if (p) {
            subTotal += p.price * qty;
            listContainer.innerHTML += `<div class="bill-row" style="margin-bottom:5px"><span>${p.name} <small style="color:#888">x${qty}</small></span><span style="font-weight:600">${formatMoney(p.price * qty)}</span></div>`;
        }
    }
    document.getElementById('reviewPrefs').innerHTML = `<div>✨ <b>Hương thơm:</b> ${prefs.scent}</div><div>👕 <b>Quy cách:</b> ${prefs.folding}</div>${prefs.note ? `<div style="margin-top:5px; border-top:1px dashed #ddd; padding-top:5px">📝 <i>"${prefs.note}"</i></div>` : ''}`;
    document.getElementById('reviewSubtotal').innerText = formatMoney(subTotal);
    document.getElementById('reviewShipFee').innerText = shipFee === 0 ? "Miễn phí (Ưu đãi Kiosk)" : formatMoney(shipFee);
    document.getElementById('reviewTotal').innerText = formatMoney(subTotal + shipFee);
}

function confirmOrder() {
    const orderCode = 'DH' + Math.floor(100000 + Math.random() * 900000);
    showNotify(`ĐẶT HÀNG THÀNH CÔNG! Mã: ${orderCode}`, "success");
    localStorage.removeItem('myCart'); localStorage.removeItem('customerInfo'); localStorage.removeItem('orderPrefs');
    setTimeout(() => { 
        cart = {}; // Reset biến giỏ hàng
        switchView(1); 
    }, 2500);
}