/* room_script.js - Updated Logic with Admin & Drag-and-Drop & Bathroom Functions */

let roomData = JSON.parse(localStorage.getItem('room_management_db')) || {};
let roomLabels = JSON.parse(localStorage.getItem('room_labels_db')) || {};
let roomColors = JSON.parse(localStorage.getItem('room_colors_db')) || {};

// Admin settings from localStorage
let addedRooms = JSON.parse(localStorage.getItem('added_rooms_db')) || [];
let roomSizes = JSON.parse(localStorage.getItem('room_sizes_db')) || {};
let deletedRooms = JSON.parse(localStorage.getItem('deleted_rooms_db')) || [];

// Bathroom settings from localStorage
let bathroomData = JSON.parse(localStorage.getItem('bathroom_data_db')) || { labels: {}, colors: {}, sizes: {}, deleted: [] };

const floor3Rooms = [
    '301', '302', '303', '304', '305', '306', '307', '308', '309', '310', 
    '311', '312', '313', '314', '315', '316', '317', '318', '319', '320', 
    '321', '321-L', '322', '323'
];
const floor2Rooms = [
    '201', '202', '203', '204', '205', '206', '207', '208', '209', '210', 
    '211', '212', '213', '214', '215', '216', '217', '218', '219-A', '219-B', '220', 
    '221', '222', '223', '224', '225', '226', '227'
];

function getAllRooms() {
    return [...floor3Rooms, ...floor2Rooms, ...addedRooms.map(r => r.id)];
}

function initRoomData() {
    getAllRooms().forEach(id => {
        if (!roomData[id]) roomData[id] = [];
    });
}
initRoomData();

let currentActiveRoom = null;
let currentActiveBathroom = null;
let isAdminLoggedIn = sessionStorage.getItem('isAdminLoggedIn') === 'true';

function openRoom(roomId) {
    currentActiveRoom = roomId;
    const defaultTitle = roomId.includes('-') ? roomId.split('-')[0] : roomId;
    const currentLabel = roomLabels[roomId] || defaultTitle;
    document.getElementById('modal-room-title').innerText = `ห้อง ${currentLabel}`;
    document.getElementById('room-modal').classList.add('active');
    
    const currentColor = roomColors[roomId];
    const swatches = document.querySelectorAll('.color-swatch');
    swatches.forEach(swatch => {
        swatch.classList.remove('active');
        if (currentColor && rgbToHex(swatch.style.backgroundColor) === currentColor.toLowerCase()) {
            swatch.classList.add('active');
        }
    });

    document.getElementById('guest-name').value = '';
    renderGuestsList();
}

function rgbToHex(rgb) {
    if (!rgb) return '';
    const result = rgb.match(/\d+/g);
    if (!result) return '';
    return '#' + result.map(x => {
        const hex = parseInt(x).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

function changeRoomColor(color, element) {
    if (!currentActiveRoom) return;
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    element.classList.add('active');
    roomColors[currentActiveRoom] = color;
    saveData();
    updateFloorPlanUI();
}

function editRoomNumber() {
    if (!currentActiveRoom) return;
    const defaultTitle = currentActiveRoom.includes('-') ? currentActiveRoom.split('-')[0] : currentActiveRoom;
    const currentLabel = roomLabels[currentActiveRoom] || defaultTitle;
    const newLabel = prompt('ระบุหมายเลขห้องที่ต้องการแสดงผล:', currentLabel);
    if (newLabel !== null && newLabel.trim() !== '') {
        roomLabels[currentActiveRoom] = newLabel.trim();
        saveData();
        document.getElementById('modal-room-title').innerText = `ห้อง ${newLabel.trim()}`;
        updateFloorPlanUI();
    }
}

function closeModal() {
    document.getElementById('room-modal').classList.remove('active');
    currentActiveRoom = null;
    updateFloorPlanUI();
}

function addGuest() {
    const name = document.getElementById('guest-name').value.trim();
    if (!name) {
        alert('กรุณากรอกชื่อผู้เข้าพัก');
        return;
    }
    const newGuest = { id: Date.now().toString(), name: name };
    roomData[currentActiveRoom].push(newGuest);
    saveData();
    document.getElementById('guest-name').value = '';
    renderGuestsList();
    updateFloorPlanUI();
}

function deleteGuest(guestId) {
    if (confirm('คุณต้องการลบผู้เข้าพักรายนี้ใช่หรือไม่?')) {
        roomData[currentActiveRoom] = roomData[currentActiveRoom].filter(g => g.id !== guestId);
        saveData();
        renderGuestsList();
        updateFloorPlanUI();
    }
}

function editGuest(guestId) {
    const guest = roomData[currentActiveRoom].find(g => g.id === guestId);
    if (!guest) return;
    const newName = prompt('แก้ไขชื่อ-นามสกุล:', guest.name);
    if (newName === null) return;
    if (newName.trim() === '') {
        alert('ชื่อไม่สามารถเว้นว่างได้');
        return;
    }
    guest.name = newName.trim();
    saveData();
    renderGuestsList();
    updateFloorPlanUI();
}

function renderGuestsList() {
    const listContainer = document.getElementById('guests-list');
    const countBadge = document.getElementById('modal-guest-count');
    const guests = roomData[currentActiveRoom] || [];
    countBadge.innerText = `${guests.length} คน`;
    listContainer.innerHTML = '';
    if (guests.length === 0) {
        listContainer.innerHTML = `<div style="text-align: center; padding: 2rem; color: #94a3b8; border: 2px dashed #e2e8f0; border-radius: 1rem;">ไม่มีข้อมูลผู้อยู่อาศัย</div>`;
        return;
    }
    guests.forEach(guest => {
        const item = document.createElement('div');
        item.className = "guest-card";
        item.innerHTML = `
            <div class="guest-info"><div style="font-weight: 700;">${guest.name}</div></div>
            <div style="display: flex; gap: 0.5rem;">
                <button onclick="editGuest('${guest.id}')" class="btn" style="padding: 0.5rem; background: #f1f5f9; color: #4f46e5;"><i class="fa-solid fa-pen"></i></button>
                <button onclick="deleteGuest('${guest.id}')" class="btn" style="padding: 0.5rem; background: #fef2f2; color: #ef4444;"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;
        listContainer.appendChild(item);
    });
}

const tooltip = document.getElementById('tooltip');
function showTooltip(e, roomId) {
    const guestList = roomData[roomId] || [];
    const defaultTitle = roomId.includes('-') ? roomId.split('-')[0] : roomId;
    const roomName = roomLabels[roomId] || defaultTitle;
    let content = `<span class="tooltip-title">ห้อง ${roomName}</span>`;
    if (guestList.length > 0) {
        const names = guestList.map(g => `• ${g.name}`).join('<br>');
        content += `<div class="tooltip-content">${names}</div>`;
    } else {
        content += `<div class="tooltip-content" style="color: #94a3b8;">ห้องว่าง</div>`;
    }
    tooltip.innerHTML = content;
    tooltip.classList.add('active');
    moveTooltip(e);
}

function moveTooltip(e) {
    const padding = 15;
    let x = e.clientX + padding;
    let y = e.clientY + padding;
    if (x + tooltip.offsetWidth > window.innerWidth) x = e.clientX - tooltip.offsetWidth - padding;
    if (y + tooltip.offsetHeight > window.innerHeight) y = e.clientY - tooltip.offsetHeight - padding;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
}

function hideTooltip() { tooltip.classList.remove('active'); }

function updateFloorPlanUI() {
    // 1. Render dynamically added rooms first
    addedRooms.forEach(r => {
        let roomEl = document.getElementById(`room-${r.id}`);
        if (!roomEl) {
            const floorSections = document.querySelectorAll('.floor-section');
            const targetGrid = r.floor === '3' 
                ? floorSections[0].querySelector('.room-grid-wrapper')
                : floorSections[1].querySelector('.room-grid-wrapper');
            
            if (targetGrid) {
                roomEl = document.createElement('div');
                roomEl.id = `room-${r.id}`;
                roomEl.className = `room-card ${r.colorClass || 'bg-yellow'}`;
                roomEl.onclick = () => openRoom(r.id);
                
                const idEl = document.createElement('div');
                idEl.className = 'room-id';
                idEl.innerText = r.id;
                
                const countEl = document.createElement('div');
                countEl.className = 'guests-count';
                countEl.innerText = 'ว่าง';
                
                roomEl.appendChild(idEl);
                roomEl.appendChild(countEl);
                targetGrid.appendChild(roomEl);
            }
        }
    });

    let totalOccupied = 0;
    let activeRoomsCount = 0;
    const allRoomsList = getAllRooms();

    allRoomsList.forEach(roomId => {
        const roomEl = document.getElementById(`room-${roomId}`);
        if (!roomEl) return;

        // Check if room is deleted
        if (deletedRooms.includes(roomId)) {
            roomEl.style.display = 'none';
            return;
        } else {
            roomEl.style.display = 'flex';
            activeRoomsCount++;
        }

        // Apply custom sizes
        const customSize = roomSizes[roomId];
        if (customSize) {
            roomEl.style.width = customSize.width;
            roomEl.style.height = customSize.height;
        } else {
            roomEl.style.width = '';
            roomEl.style.height = '';
        }

        const guestsCountEl = roomEl.querySelector('.guests-count');
        const roomIdEl = roomEl.querySelector('.room-id');
        const guestList = roomData[roomId] || [];
        
        roomEl.removeAttribute('title');
        if (!roomEl.dataset.hasTooltip) {
            roomEl.addEventListener('mouseenter', (e) => showTooltip(e, roomId));
            roomEl.addEventListener('mousemove', (e) => moveTooltip(e));
            roomEl.addEventListener('mouseleave', () => hideTooltip());
            roomEl.dataset.hasTooltip = "true";
        }

        if (roomIdEl) {
            const defaultTitle = roomId.includes('-') ? roomId.split('-')[0] : roomId;
            roomIdEl.innerText = roomLabels[roomId] || defaultTitle;
        }

        const hasGuests = guestList.length > 0;
        if (hasGuests) {
            totalOccupied++;
            roomEl.classList.add('occupied');
            if (guestsCountEl) {
                guestsCountEl.innerText = `พัก ${guestList.length} คน`;
                guestsCountEl.style.display = 'block';
            }
        } else {
            roomEl.classList.remove('occupied');
            if (guestsCountEl) {
                guestsCountEl.innerText = 'ว่าง';
                guestsCountEl.style.display = 'block';
            }
        }

        const customColor = roomColors[roomId];
        if (customColor) {
            roomEl.style.backgroundColor = customColor;
            roomEl.style.borderColor = 'rgba(0, 0, 0, 0.6)';
        } else {
            roomEl.style.backgroundColor = ''; 
            roomEl.style.borderColor = '';
        }
    });

    // 2. Mirror far-right bathroom (b2-4) and room (224) sizes to the next ones (b2-3) and (225)
    if (bathroomData.sizes && bathroomData.sizes['b2-4']) {
        if (!bathroomData.sizes['b2-3'] || 
            bathroomData.sizes['b2-3'].width !== bathroomData.sizes['b2-4'].width || 
            bathroomData.sizes['b2-3'].height !== bathroomData.sizes['b2-4'].height) {
            bathroomData.sizes['b2-3'] = { ...bathroomData.sizes['b2-4'] };
            localStorage.setItem('bathroom_data_db', JSON.stringify(bathroomData));
        }
    }
    if (roomSizes['224']) {
        if (!roomSizes['225'] || 
            roomSizes['225'].width !== roomSizes['224'].width || 
            roomSizes['225'].height !== roomSizes['224'].height) {
            roomSizes['225'] = { ...roomSizes['224'] };
            localStorage.setItem('room_sizes_db', JSON.stringify(roomSizes));
        }
    }

    // Update Bathrooms
    const allBathrooms = ['b3-1', 'b3-2', 'b3-3', 'b2-1', 'b2-2', 'b2-3', 'b2-4'];
    allBathrooms.forEach(bathId => {
        const bathEl = document.getElementById(`bathroom-${bathId}`);
        if (!bathEl) return;
        
        // Hide if deleted
        if (bathroomData.deleted && bathroomData.deleted.includes(bathId)) {
            bathEl.style.display = 'none';
            return;
        } else {
            bathEl.style.display = 'flex';
        }
        
        // Custom Label
        const customLabel = bathroomData.labels && bathroomData.labels[bathId];
        bathEl.innerText = customLabel || 'ห้องน้ำ';
        
        // Background color
        const customColor = bathroomData.colors && bathroomData.colors[bathId];
        if (customColor) {
            bathEl.style.backgroundColor = customColor;
            bathEl.style.borderColor = 'rgba(0, 0, 0, 0.4)';
            bathEl.style.color = getContrastYIQ(customColor);
        } else {
            bathEl.style.backgroundColor = '';
            bathEl.style.borderColor = '';
            bathEl.style.color = '';
        }
        
        // Custom Sizes
        const customSize = bathroomData.sizes && bathroomData.sizes[bathId];
        if (customSize) {
            if (customSize.width) bathEl.style.width = customSize.width;
            if (customSize.height) {
                bathEl.style.height = customSize.height;
                const parentRow = bathEl.closest('.bathroom-row-with-paths') || bathEl.closest('.f3-bathroom') || bathEl.parentElement;
                if (parentRow) {
                    parentRow.style.height = customSize.height;
                }
            }
        } else {
            bathEl.style.width = '';
            bathEl.style.height = '';
            const parentRow = bathEl.closest('.bathroom-row-with-paths') || bathEl.closest('.f3-bathroom') || bathEl.parentElement;
            if (parentRow) {
                parentRow.style.height = '';
            }
        }
    });
    
    document.getElementById('total-rooms').innerText = activeRoomsCount;
    document.getElementById('occupied-rooms').innerText = totalOccupied;

    setupDragAndDrop();
}

function getContrastYIQ(hexcolor){
    if (!hexcolor) return '#000000';
    hexcolor = hexcolor.replace("#", "");
    var r = parseInt(hexcolor.substr(0,2),16);
    var g = parseInt(hexcolor.substr(2,2),16);
    var b = parseInt(hexcolor.substr(4,2),16);
    var yiq = ((r*299)+(g*587)+(b*114))/1000;
    return (yiq >= 128) ? '#0369a1' : '#ffffff';
}

function saveData() {
    localStorage.setItem('room_management_db', JSON.stringify(roomData));
    localStorage.setItem('room_labels_db', JSON.stringify(roomLabels));
    localStorage.setItem('room_colors_db', JSON.stringify(roomColors));
}

// Admin Authentication Functions
function updateAdminUI() {
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        el.style.display = isAdminLoggedIn ? 'block' : 'none';
    });
    
    const loginBtn = document.getElementById('admin-login-btn');
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (loginBtn) loginBtn.style.display = isAdminLoggedIn ? 'none' : 'block';
    if (logoutBtn) logoutBtn.style.display = isAdminLoggedIn ? 'block' : 'none';

    setupDragAndDrop();
}

function toggleAdminLoginModal(show) {
    document.getElementById('login-modal').classList.toggle('active', show);
    if (show) {
        document.getElementById('login-user').value = '';
        document.getElementById('login-pass').value = '';
    }
}

function adminLoginSubmit() {
    const user = document.getElementById('login-user').value.trim();
    const pass = document.getElementById('login-pass').value.trim();
    
    if (user === 'admin' && pass === 'admin2') {
        isAdminLoggedIn = true;
        sessionStorage.setItem('isAdminLoggedIn', 'true');
        toggleAdminLoginModal(false);
        updateAdminUI();
        alert('เข้าสู่ระบบแอดมินสำเร็จ');
    } else {
        alert('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }
}

function adminLogout() {
    isAdminLoggedIn = false;
    sessionStorage.setItem('isAdminLoggedIn', 'false');
    updateAdminUI();
    if (currentActiveRoom) {
        closeModal();
    }
    alert('ออกจากระบบแอดมินเรียบร้อยแล้ว');
}

// Add Room Functions
let currentAddRoomFloor = null;
function openAddRoomModal(floor) {
    currentAddRoomFloor = floor;
    document.getElementById('add-room-floor-label').innerText = floor;
    document.getElementById('add-room-id').value = '';
    document.getElementById('add-room-width').value = '100';
    document.getElementById('add-room-height').value = '70';
    document.getElementById('add-room-modal').classList.add('active');
}

function toggleAddRoomModal(show) {
    document.getElementById('add-room-modal').classList.toggle('active', show);
}

function submitAddRoom() {
    const roomId = document.getElementById('add-room-id').value.trim();
    const colorClass = document.getElementById('add-room-color-class').value;
    const width = document.getElementById('add-room-width').value.trim() + 'px';
    const height = document.getElementById('add-room-height').value.trim() + 'px';
    
    if (!roomId) {
        alert('กรุณากรอกเลขห้องพัก');
        return;
    }
    
    if (getAllRooms().includes(roomId)) {
        alert('มีห้องพักหมายเลขนี้อยู่แล้ว');
        return;
    }
    
    const newRoom = { id: roomId, floor: currentAddRoomFloor, colorClass, width, height };
    addedRooms.push(newRoom);
    localStorage.setItem('added_rooms_db', JSON.stringify(addedRooms));
    
    roomSizes[roomId] = { width, height };
    localStorage.setItem('room_sizes_db', JSON.stringify(roomSizes));
    
    roomData[roomId] = [];
    saveData();
    
    toggleAddRoomModal(false);
    updateFloorPlanUI();
    alert('เพิ่มห้องพักใหม่เรียบร้อยแล้ว');
}

// Admin Room Control Functions
function adminDeleteRoom() {
    if (!currentActiveRoom) return;
    if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบห้อง ${currentActiveRoom}?`)) {
        deletedRooms.push(currentActiveRoom);
        localStorage.setItem('deleted_rooms_db', JSON.stringify(deletedRooms));
        closeModal();
        updateFloorPlanUI();
        alert('ลบห้องพักเรียบร้อยแล้ว');
    }
}

function adminEditRoomSize() {
    if (!currentActiveRoom) return;
    const roomEl = document.getElementById(`room-${currentActiveRoom}`);
    const currentWidth = roomEl ? parseInt(window.getComputedStyle(roomEl).width) : 100;
    const currentHeight = roomEl ? parseInt(window.getComputedStyle(roomEl).height) : 70;
    
    const newWidth = prompt('ระบุความกว้างห้องพัก (px):', currentWidth);
    if (newWidth === null) return;
    const newHeight = prompt('ระบุความสูงห้องพัก (px):', currentHeight);
    if (newHeight === null) return;
    
    if (isNaN(newWidth) || isNaN(newHeight)) {
        alert('กรุณากรอกตัวเลขที่ถูกต้อง');
        return;
    }
    
    roomSizes[currentActiveRoom] = {
        width: `${parseInt(newWidth)}px`,
        height: `${parseInt(newHeight)}px`
    };
    localStorage.setItem('room_sizes_db', JSON.stringify(roomSizes));
    updateFloorPlanUI();
    alert('ปรับเปลี่ยนขนาดห้องพักเรียบร้อยแล้ว');
}

// Bathroom Control Functions
function openBathroom(bathroomId) {
    if (!isAdminLoggedIn) return;
    currentActiveBathroom = bathroomId;
    
    if (!bathroomData.labels) bathroomData.labels = {};
    if (!bathroomData.colors) bathroomData.colors = {};
    if (!bathroomData.sizes) bathroomData.sizes = {};
    if (!bathroomData.deleted) bathroomData.deleted = [];
    
    const defaultLabel = 'ห้องน้ำ';
    const currentLabel = bathroomData.labels[bathroomId] || defaultLabel;
    const currentColor = bathroomData.colors[bathroomId] || '#e0f2fe';
    const currentSize = bathroomData.sizes[bathroomId] || { width: '', height: '' };
    
    document.getElementById('modal-bathroom-title').innerText = `ตั้งค่า ${currentLabel}`;
    document.getElementById('bathroom-name-input').value = currentLabel;
    document.getElementById('bathroom-color-input').value = currentColor.startsWith('#') ? currentColor : '#e0f2fe';
    document.getElementById('bathroom-width-input').value = currentSize.width || '';
    document.getElementById('bathroom-height-input').value = currentSize.height || '';
    
    document.getElementById('bathroom-modal').classList.add('active');
}

function closeBathroomModal() {
    document.getElementById('bathroom-modal').classList.remove('active');
    currentActiveBathroom = null;
}

function saveBathroomSettings() {
    if (!currentActiveBathroom) return;
    
    const label = document.getElementById('bathroom-name-input').value.trim();
    const color = document.getElementById('bathroom-color-input').value;
    const width = document.getElementById('bathroom-width-input').value.trim();
    const height = document.getElementById('bathroom-height-input').value.trim();
    
    if (!bathroomData.labels) bathroomData.labels = {};
    if (!bathroomData.colors) bathroomData.colors = {};
    if (!bathroomData.sizes) bathroomData.sizes = {};
    
    bathroomData.labels[currentActiveBathroom] = label || 'ห้องน้ำ';
    bathroomData.colors[currentActiveBathroom] = color;
    
    bathroomData.sizes[currentActiveBathroom] = {
        width: width || null,
        height: height || null
    };
    
    localStorage.setItem('bathroom_data_db', JSON.stringify(bathroomData));
    closeBathroomModal();
    updateFloorPlanUI();
    alert('บันทึกการตั้งค่าห้องน้ำเรียบร้อยแล้ว');
}

function deleteBathroom() {
    if (!currentActiveBathroom) return;
    if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบห้องน้ำนี้ออกจากผัง?')) {
        if (!bathroomData.deleted) bathroomData.deleted = [];
        bathroomData.deleted.push(currentActiveBathroom);
        localStorage.setItem('bathroom_data_db', JSON.stringify(bathroomData));
        closeBathroomModal();
        updateFloorPlanUI();
        alert('ลบห้องน้ำเรียบร้อยแล้ว');
    }
}

// Drag & Drop Functionality
let draggedElementId = null;
let draggedElementType = null;

function setupDragAndDrop() {
    const rooms = document.querySelectorAll('.room-card');
    const bathrooms = document.querySelectorAll('.bathroom-box-inner');
    
    rooms.forEach(room => {
        if (isAdminLoggedIn) {
            room.setAttribute('draggable', 'true');
            room.classList.add('admin-draggable');
            room.classList.add('admin-resizable');
            room.addEventListener('dragstart', handleDragStart);
            room.addEventListener('dragover', handleDragOver);
            room.addEventListener('drop', handleRoomDrop);
            room.addEventListener('dragend', handleDragEnd);
            room.addEventListener('mouseup', handleRoomResize);
        } else {
            room.removeAttribute('draggable');
            room.classList.remove('admin-draggable');
            room.classList.remove('admin-resizable');
            room.removeEventListener('mouseup', handleRoomResize);
        }
    });

    bathrooms.forEach(bath => {
        if (isAdminLoggedIn) {
            bath.setAttribute('draggable', 'true');
            bath.classList.add('admin-draggable');
            bath.classList.add('admin-resizable');
            bath.addEventListener('dragstart', handleDragStart);
            bath.addEventListener('dragover', handleDragOver);
            bath.addEventListener('drop', handleBathroomDrop);
            bath.addEventListener('dragend', handleDragEnd);
            bath.addEventListener('mouseup', handleBathroomResize);
        } else {
            bath.removeAttribute('draggable');
            bath.classList.remove('admin-draggable');
            bath.classList.remove('admin-resizable');
            bath.removeEventListener('mouseup', handleBathroomResize);
        }
    });
}

function handleDragStart(e) {
    // If the user drags from the resize handle (bottom-right of element), we should cancel the drag start to allow resizing!
    // We check if the click is in the resize handle area (e.g. bottom-right 15px)
    const rect = e.target.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (rect.width - x < 15 && rect.height - y < 15) {
        e.preventDefault();
        return;
    }
    
    draggedElementId = e.target.id;
    draggedElementType = e.target.classList.contains('room-card') ? 'room' : 'bathroom';
    e.target.style.opacity = '0.4';
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDragEnd(e) {
    e.target.style.opacity = '1';
    draggedElementId = null;
    draggedElementType = null;
}

function handleRoomDrop(e) {
    e.preventDefault();
    if (!draggedElementId || draggedElementType !== 'room') return;
    
    const targetRoomEl = e.currentTarget;
    const sourceId = draggedElementId.replace('room-', '');
    const targetId = targetRoomEl.id.replace('room-', '');
    
    if (sourceId === targetId) return;
    
    // Swap all room data properties
    const tempLabel = roomLabels[sourceId] || (sourceId.includes('-') ? sourceId.split('-')[0] : sourceId);
    const targetLabel = roomLabels[targetId] || (targetId.includes('-') ? targetId.split('-')[0] : targetId);
    roomLabels[sourceId] = targetLabel;
    roomLabels[targetId] = tempLabel;
    
    const tempData = roomData[sourceId] || [];
    roomData[sourceId] = roomData[targetId] || [];
    roomData[targetId] = tempData;
    
    const tempColor = roomColors[sourceId] || '';
    roomColors[sourceId] = roomColors[targetId] || '';
    roomColors[targetId] = tempColor;
    
    const tempSize = roomSizes[sourceId];
    if (roomSizes[targetId]) {
        roomSizes[sourceId] = roomSizes[targetId];
    } else {
        delete roomSizes[sourceId];
    }
    if (tempSize) {
        roomSizes[targetId] = tempSize;
    } else {
        delete roomSizes[targetId];
    }
    
    saveData();
    localStorage.setItem('room_sizes_db', JSON.stringify(roomSizes));
    updateFloorPlanUI();
    alert(`สลับตำแหน่งและข้อมูลห้องเรียบร้อยแล้ว`);
}

function handleBathroomDrop(e) {
    e.preventDefault();
    if (!draggedElementId || draggedElementType !== 'bathroom') return;
    
    const targetBathEl = e.currentTarget;
    const sourceId = draggedElementId.replace('bathroom-', '');
    const targetId = targetBathEl.id.replace('bathroom-', '');
    
    if (sourceId === targetId) return;
    
    if (!bathroomData.labels) bathroomData.labels = {};
    if (!bathroomData.colors) bathroomData.colors = {};
    if (!bathroomData.sizes) bathroomData.sizes = {};
    
    const tempLabel = bathroomData.labels[sourceId] || 'ห้องน้ำ';
    bathroomData.labels[sourceId] = bathroomData.labels[targetId] || 'ห้องน้ำ';
    bathroomData.labels[targetId] = tempLabel;
    
    const tempColor = bathroomData.colors[sourceId] || '#e0f2fe';
    bathroomData.colors[sourceId] = bathroomData.colors[targetId] || '#e0f2fe';
    bathroomData.colors[targetId] = tempColor;
    
    const tempSize = bathroomData.sizes[sourceId];
    if (bathroomData.sizes[targetId]) {
        bathroomData.sizes[sourceId] = bathroomData.sizes[targetId];
    } else {
        delete bathroomData.sizes[sourceId];
    }
    if (tempSize) {
        bathroomData.sizes[targetId] = tempSize;
    } else {
        delete bathroomData.sizes[targetId];
    }
    
    localStorage.setItem('bathroom_data_db', JSON.stringify(bathroomData));
    updateFloorPlanUI();
    alert(`สลับตำแหน่งและข้อมูลห้องน้ำเรียบร้อยแล้ว`);
}

function handleRoomResize(e) {
    const roomEl = e.currentTarget;
    const roomId = roomEl.id.replace('room-', '');
    
    // Read final dimensions styled by native browser resize
    const newWidth = roomEl.style.width;
    const newHeight = roomEl.style.height;
    
    if (!newWidth || !newHeight) return;
    
    const currentSize = roomSizes[roomId] || {};
    if (currentSize.width !== newWidth || currentSize.height !== newHeight) {
        roomSizes[roomId] = {
            width: newWidth,
            height: newHeight
        };
        localStorage.setItem('room_sizes_db', JSON.stringify(roomSizes));
        saveData();
    }
}

function handleBathroomResize(e) {
    const bathEl = e.currentTarget;
    const bathId = bathEl.id.replace('bathroom-', '');
    
    const newWidth = bathEl.style.width;
    const newHeight = bathEl.style.height;
    
    if (!newWidth || !newHeight) return;
    
    if (!bathroomData.sizes) bathroomData.sizes = {};
    const currentSize = bathroomData.sizes[bathId] || {};
    
    if (currentSize.width !== newWidth || currentSize.height !== newHeight) {
        bathroomData.sizes[bathId] = {
            width: newWidth,
            height: newHeight
        };
        localStorage.setItem('bathroom_data_db', JSON.stringify(bathroomData));
        
        // Match height of the parent row to bathroom height
        const parentRow = bathEl.closest('.bathroom-row-with-paths') || bathEl.closest('.f3-bathroom') || bathEl.parentElement;
        if (parentRow) {
            parentRow.style.height = newHeight;
        }
    }
}

window.onload = function() {
    updateFloorPlanUI();
    updateAdminUI();
};
