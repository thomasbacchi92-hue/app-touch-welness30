/* Mobile_Cabina.js - Logica Assistente Cabina e Timer OLED */

let cabTimerInterval = null; 
let cabSecondsLeft = 50 * 60; 
let cabIsRunning = false; 
let cabOriginalSeconds = 50 * 60;

function m_switchCabinaTab(tab) {
    document.querySelectorAll('.c-tab').forEach(e => e.classList.remove('active'));
    document.querySelectorAll('.c-tab-content').forEach(e => e.classList.remove('active'));
    document.getElementById('tab-btn-' + tab).classList.add('active');
    document.getElementById('c-tab-' + tab).classList.add('active');
}

function cabinaSetTimer(minutes) { 
    cabOriginalSeconds = minutes * 60; 
    cabSecondsLeft = cabOriginalSeconds; 
    cabinaUpdateDisplay(); 
}

function cabinaUpdateDisplay() { 
    const m = Math.floor(cabSecondsLeft / 60); 
    const s = cabSecondsLeft % 60; 
    document.getElementById('cabinaTimerDisplay').innerText = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; 
}

function cabinaToggleTimer() {
    const btn = document.getElementById('btnCabinaPlay'); 
    const status = document.getElementById('cabinaTimerStatus'); 
    const circle = document.getElementById('cabinaTimerCircle');
    
    if (cabIsRunning) {
        clearInterval(cabTimerInterval); 
        cabIsRunning = false;
        btn.innerHTML = '<i class="material-icons-round" style="font-size:28px;">play_arrow</i>';
        status.innerText = "IN PAUSA"; 
        status.style.color = "var(--gold)";
        circle.classList.remove('running');
    } else {
        if (cabSecondsLeft <= 0) return showToast("Imposta un tempo valido.");
        cabIsRunning = true;
        btn.innerHTML = '<i class="material-icons-round" style="font-size:28px;">pause</i>';
        status.innerText = "IN ESECUZIONE"; 
        status.style.color = "var(--green)";
        circle.classList.add('running');
        
        cabTimerInterval = setInterval(() => {
            cabSecondsLeft--; 
            cabinaUpdateDisplay();
            if (cabSecondsLeft <= 0) {
                clearInterval(cabTimerInterval); 
                cabIsRunning = false;
                btn.innerHTML = '<i class="material-icons-round" style="font-size:28px;">play_arrow</i>';
                status.innerText = "TRATTAMENTO CONCLUSO"; 
                status.style.color = "var(--accent)";
                circle.classList.remove('running');
                if(navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 1000]); 
            }
        }, 1000);
    }
}

function cabinaResetTimer() {
    clearInterval(cabTimerInterval); 
    cabIsRunning = false;
    document.getElementById('btnCabinaPlay').innerHTML = '<i class="material-icons-round" style="font-size:28px;">play_arrow</i>';
    document.getElementById('cabinaTimerStatus').innerText = "PRONTO"; 
    document.getElementById('cabinaTimerStatus').style.color = "var(--accent)";
    document.getElementById('cabinaTimerCircle').classList.remove('running');
    cabSecondsLeft = cabOriginalSeconds; 
    cabinaUpdateDisplay();
}