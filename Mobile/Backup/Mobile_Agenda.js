/* Mobile_Agenda.js - Motore Geometrico e Drag&Drop per Mobile */

let mRowHeight = 75; 
let tTimer = null, isDrag = false, jDrag = false, dAppId = null, dEl = null, oX = 0, oY = 0;
let lastDropTarget = null;

function m_renderAgenda() {
    const grid = document.getElementById("agendaGrid");
    const d = document.getElementById("mainDate").value; 
    const nCabine = (db.settings && db.settings.cabine) ? parseInt(db.settings.cabine) : 2;
    
    let dayApps = normalizeFbArray(db.app[d]);
    let dayReqs = normalizeFbArray(db.requests[d]);

    let h = "";
    for(let c = 1; c <= nCabine; c++) {
        h += `<div class="colonna"><div class="col-head">CABINA ${c}</div>`;
        for(let i=10*60; i<=20*60; i+=15) {
            const s = mToT(i); const sMin = i;
            
            const startApp = dayApps.find(x => { const xM = tToM(x.ora); return parseInt(x.cab) === c && xM >= sMin && xM < (sMin + 15); });
            const busyApp = dayApps.find(x => { const start = tToM(x.ora); return parseInt(x.cab) === c && sMin >= start && sMin < start + (parseInt(x.dur) || 30) && !startApp; });
            const shadowApp = dayApps.find(x => { const aStart = tToM(x.ora); const aEnd = aStart + (parseInt(x.dur) || 30); return parseInt(x.cab) === c && sMin >= aEnd && sMin < (aEnd + 10); });
            const startReq = dayReqs.find(x => { if(x.status !== 'pending') return false; const xM = tToM(x.ora); return parseInt(x.cab) === c && xM >= sMin && xM < (sMin + 15); });
            const busyReq = dayReqs.find(x => { if(x.status !== 'pending') return false; const start = tToM(x.ora); return parseInt(x.cab) === c && sMin >= start && sMin < start + (parseInt(x.dur) || 30) && !startReq; });

            if(startApp) {
                const isEseg = startApp.eseguito ? "eseguito-style" : "";
                const slotsCount = Math.ceil((parseInt(startApp.dur) || 30) / 15);
                const hCss = `height: calc(${slotsCount * 100}% + ${slotsCount - 1}px - 6px); top: 3px;`;
                
                h += `<div class="time-row"><div class="time-lbl">${s}</div>
                      <div class="slot" data-ora="${s}" data-cab="${c}">
                        <div class="app-base ${isEseg}" style="${hCss}" 
                             ontouchstart="m_touchStart(event, '${startApp.id}')" ontouchmove="m_touchMove(event)" ontouchend="m_touchEnd(event)"
                             onclick="m_openForm('${startApp.id}')">
                            <div class="app-info-col">
                                <b>Cam ${startApp.cam || '?'} - ${startApp.cog || 'N.D.'}</b>
                                <span style="font-size:10px; opacity:0.9;">${startApp.serv || '-'} (${startApp.dur||30}m)</span>
                            </div>
                        </div>
                      </div></div>`;
            } else if(busyApp) {
                h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot" data-ora="${s}" data-cab="${c}"><div class="app-busy" onclick="m_openForm('${busyApp.id}')"></div></div></div>`;
            } else if(shadowApp && !startReq && !busyReq) {
                h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot shadow-block" data-ora="${s}" data-cab="${c}" onclick="m_openForm('', ${c}, '${s}')">RIORDINO</div></div>`;
            } else if(startReq) {
                const slotsCount = Math.ceil((parseInt(startReq.dur) || 30) / 15);
                const hCss = `height: calc(${slotsCount * 100}% + ${slotsCount - 1}px - 6px); top: 3px;`;
                
                h += `<div class="time-row"><div class="time-lbl">${s}</div>
                      <div class="slot" data-ora="${s}" data-cab="${c}">
                        <div class="app-base req-style" style="${hCss}" onclick="m_openRequest('${startReq.id}')">
                            <div class="app-info-col">
                                <b><i class="material-icons-round" style="font-size:12px">notifications_active</i> RICHIESTA SPA</b>
                                <span style="font-size:10px; opacity:0.9;">Cam ${startReq.cam || '?'} - ${startReq.serv || '-'}</span>
                            </div>
                        </div>
                      </div></div>`;
            } else if(busyReq) {
                h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot" data-ora="${s}" data-cab="${c}"><div class="app-busy req-busy" onclick="m_openRequest('${busyReq.id}')"></div></div></div>`;
            } else {
                h += `<div class="time-row"><div class="time-lbl">${s}</div><div class="slot" data-ora="${s}" data-cab="${c}" onclick="m_openForm('', ${c}, '${s}')"></div></div>`;
            }
        }
        h += `</div>`;
    }
    grid.innerHTML = h;
}

function m_touchStart(e, appId) {
    if(e.touches.length !== 1) return;
    const touch = e.touches[0]; const target = e.currentTarget;
    tTimer = setTimeout(() => {
        isDrag = true; dAppId = appId; dEl = target.cloneNode(true);
        document.body.style.touchAction = 'none'; document.body.style.overflow = 'hidden';

        dEl.style.position = 'fixed'; dEl.style.zIndex = '9999'; dEl.style.opacity = '0.9'; 
        dEl.style.width = target.offsetWidth + 'px'; dEl.style.height = target.offsetHeight + 'px'; 
        dEl.style.pointerEvents = 'none'; 
        dEl.style.boxShadow = '0 10px 25px rgba(0,0,0,0.6)';
        dEl.style.border = '2px solid var(--accent)';
        document.body.appendChild(dEl);
        
        const rect = target.getBoundingClientRect(); oX = touch.clientX - rect.left; oY = touch.clientY - rect.top;
        dEl.style.left = (touch.clientX - oX) + 'px'; dEl.style.top = (touch.clientY - oY) + 'px';
        if(navigator.vibrate) navigator.vibrate(50);
        target.classList.add('dragging');
        target.style.opacity = "0.01"; target.style.pointerEvents = "none";
    }, 400);
}

function m_touchMove(e) { 
    if(!isDrag) { clearTimeout(tTimer); return; } 
    e.preventDefault(); 
    const touch = e.touches[0]; 
    if(dEl) { 
        dEl.style.left = (touch.clientX - oX) + 'px'; 
        dEl.style.top = (touch.clientY - oY) + 'px'; 
        
        const dropTarget = document.elementFromPoint(touch.clientX, touch.clientY);
        const slot = dropTarget ? dropTarget.closest('.slot') : null;
        
        if(lastDropTarget && lastDropTarget !== slot) { lastDropTarget.classList.remove('drag-over'); }
        if(slot && slot.hasAttribute('data-ora')) { 
            const busyEl = slot.querySelector('.app-busy');
            if(!busyEl && !slot.querySelector('.cabina-chiusa-bg')) {
                slot.classList.add('drag-over'); 
                lastDropTarget = slot; 
            }
        }
    } 
}

function m_touchEnd(e) {
    clearTimeout(tTimer); 
    e.currentTarget.classList.remove('dragging');
    e.currentTarget.style.opacity = "1"; e.currentTarget.style.pointerEvents = "auto";
    document.body.style.touchAction = ''; document.body.style.overflow = '';

    if(lastDropTarget) { lastDropTarget.classList.remove('drag-over'); lastDropTarget = null; }
    
    if(!isDrag) return; 
    isDrag = false; jDrag = true; setTimeout(() => jDrag = false, 200);
    if(dEl) {
        const touch = e.changedTouches[0]; dEl.style.display = 'none';
        const dropTarget = document.elementFromPoint(touch.clientX, touch.clientY); 
        dEl.remove(); dEl = null;
        if(dropTarget) {
            const slot = dropTarget.closest('.slot');
            if(slot && slot.hasAttribute('data-ora') && !slot.querySelector('.app-busy')) {
                m_moveApp(dAppId, slot.getAttribute('data-ora'), slot.getAttribute('data-cab'));
            }
        }
    }
    dAppId = null;
}

function m_moveApp(appId, newOra, newCab) {
    const d = document.getElementById("mainDate").value; 
    let apps = normalizeFbArray(db.app[d]);
    const idx = apps.findIndex(x => x.id === appId);
    if(idx > -1) {
        const startMin = tToM(newOra); const appDur = parseInt(apps[idx].dur) || 30; const endMin = startMin + appDur;
        let collision = apps.some(a => { if(a.id === appId || parseInt(a.cab) !== parseInt(newCab)) return false; const aStart = tToM(a.ora); return (startMin < aStart + (parseInt(a.dur)||30) && endMin > aStart); });
        if(collision) return showToast("Orario Occupato!");
        apps[idx].ora = newOra; apps[idx].cab = parseInt(newCab);
        firebase.database().ref('MASTER_ADMIN_DB/structures_data/' + sId + '/app').child(d).set(apps).then(() => showToast("Spostato!"));
    }
}

// Pinch to Zoom Listener
document.addEventListener('DOMContentLoaded', () => {
    let initialPinchDistance = null; let initialRowHeight = mRowHeight;
    function getPinchDistance(touches) { return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY); }
    
    const viewAgenda = document.getElementById('view-agenda');
    if(viewAgenda) {
        viewAgenda.addEventListener('touchstart', function(e) { if (e.touches.length === 2) { initialPinchDistance = getPinchDistance(e.touches); initialRowHeight = mRowHeight; } }, {passive: false});
        viewAgenda.addEventListener('touchmove', function(e) {
            if (e.touches.length === 2 && initialPinchDistance) {
                e.preventDefault(); const scale = getPinchDistance(e.touches) / initialPinchDistance;
                let newHeight = initialRowHeight * scale; if (newHeight < 35) newHeight = 35; if (newHeight > 150) newHeight = 150; 
                mRowHeight = newHeight; document.documentElement.style.setProperty('--row-height', mRowHeight + 'px');
            }
        }, {passive: false});
        viewAgenda.addEventListener('touchend', function(e) { if (e.touches.length < 2) { initialPinchDistance = null; } });
    }
});