// 北疆旅游攻略 - 主应用文件（双方案版）
let map = null;
let routeLine = null;
let animatedMarker = null;
let markers = [];
let routeMarkers = [];
let animationId = null;
let currentPlanId = 1;

// 颜色配置
const colors = {
    primary: '#FF6B35',
    secondary: '#F7931E',
    success: '#4CAF50',
    info: '#2196F3',
    purple: '#9C27B0',
    white: '#ffffff'
};

// 初始化地图
function initMap() {
    // 创建地图实例，使用浅色地图风格
    map = L.map('map', {
        center: [46.0, 87.5],
        zoom: 5,
        zoomControl: true,
        attributionControl: false
    });

    // 使用 OpenStreetMap 浅色图层
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // 绘制当前方案路线
    drawRoute(travelData.currentPlan.routeCoordinates);

    // 添加景点标记
    addMarkers();

    // 自动调整地图视野
    setTimeout(() => {
        map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
    }, 500);
}

// 绘制路线
function drawRoute(coordinates) {
    // 清除旧路线
    if (routeLine) {
        map.removeLayer(routeLine);
    }
    routeMarkers.forEach(marker => map.removeLayer(marker));
    routeMarkers = [];

    // 创建新路线
    const routeSegments = [];

    for (let i = 0; i < coordinates.length - 1; i++) {
        const start = coordinates[i];
        const end = coordinates[i + 1];

        const segment = L.polyline([start, end], {
            color: colors.primary,
            weight: 4,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round'
        });

        // 添加鼠标交互
        segment.on('mouseover', function() {
            this.setStyle({
                weight: 6,
                color: colors.secondary
            });
        });

        segment.on('mouseout', function() {
            this.setStyle({
                weight: 4,
                color: colors.primary
            });
        });

        routeSegments.push(segment);
    }

    // 创建图层组
    routeLine = L.layerGroup(routeSegments).addTo(map);

    // 添加路线标记
    coordinates.forEach((coord, index) => {
        const isStartEnd = index === 0 || index === coordinates.length - 1;

        const marker = L.marker(coord, {
            icon: L.divIcon({
                className: 'route-marker',
                html: `
                    <div class="route-marker-container ${isStartEnd ? 'start-end' : ''}">
                        ${isStartEnd ? '<span class="marker-icon">🚗</span>' : `<span class="marker-number">${index + 1}</span>`}
                    </div>
                `,
                iconSize: [40, 40],
                iconAnchor: [20, 20]
            })
        }).addTo(map);

        marker.bindTooltip(`途经点 ${index + 1}`, {
            permanent: false,
            direction: 'top',
            offset: [0, -10]
        });

        routeMarkers.push(marker);
    });
}

// 添加景点标记
function addMarkers() {
    // 清除旧标记
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    // 为每个地点创建标记
    travelData.spots.forEach((spot) => {
        const markerConfig = getMarkerConfig(spot.type);

        const icon = L.divIcon({
            className: 'custom-spot-marker',
            html: `
                <div class="spot-marker" style="background: ${markerConfig.background}; border-color: ${markerConfig.border};">
                    <span class="marker-emoji">${markerConfig.emoji}</span>
                </div>
                <div class="marker-label">${spot.name}</div>
            `,
            iconSize: [60, 80],
            iconAnchor: [30, 70]
        });

        const marker = L.marker([spot.lat, spot.lng], { icon: icon }).addTo(map);

        // 创建弹窗内容
        const popupContent = createPopupContent(spot);

        marker.bindPopup(popupContent, {
            maxWidth: 300,
            closeButton: true
        });

        // 点击标记显示详情弹窗
        marker.on('click', function(e) {
            L.DomEvent.stopPropagation(e);
            showModal(spot);
        });

        markers.push(marker);
    });
}

// 获取标记配置
function getMarkerConfig(type) {
    const configs = {
        'start': {
            background: colors.success,
            border: '#388E3C',
            emoji: '🚗',
            label: '出发'
        },
        'spot': {
            background: colors.info,
            border: '#1976D2',
            emoji: '🏔️',
            label: '景点'
        },
        'stay': {
            background: colors.purple,
            border: '#7B1FA2',
            emoji: '🏨',
            label: '住宿'
        },
        'food': {
            background: colors.secondary,
            border: '#F57C00',
            emoji: '🍜',
            label: '美食'
        }
    };
    return configs[type] || configs['spot'];
}

// 创建弹窗内容
function createPopupContent(spot) {
    const config = getMarkerConfig(spot.type);

    let highlightsHtml = '';
    if (spot.highlights && spot.highlights.length > 0) {
        highlightsHtml = `
            <div style="margin-top: 10px; padding: 8px; background: #f5f5f5; border-radius: 6px;">
                <strong style="color: ${colors.primary};">🎯 精华推荐：</strong>
                <ul style="margin: 5px 0 0 15px; font-size: 0.85rem;">
                    ${spot.highlights.map(h => `<li>${h}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    return `
        <div class="popup-title">${spot.name}</div>
        <div class="popup-type">${config.emoji} ${config.label}</div>
        <div class="popup-description">${spot.description}</div>
        ${highlightsHtml}
        <div class="popup-info">
            <div class="popup-info-item">
                <strong>🍽️</strong> <span>${Array.isArray(spot.food) ? spot.food.join('、') : spot.food}</span>
            </div>
            <div class="popup-info-item">
                <strong>🏨</strong> <span>${spot.accommodation}</span>
            </div>
        </div>
        <button onclick="showModalByName('${spot.name}')" style="margin-top: 10px; padding: 8px 16px; background: ${colors.primary}; color: white; border: none; border-radius: 4px; cursor: pointer; width: 100%; font-size: 0.9rem;">
            查看详情
        </button>
    `;
}

// 显示模态框
function showModal(spot) {
    const modalOverlay = document.getElementById('modalOverlay');
    const modalBody = document.getElementById('modalBody');

    const config = getMarkerConfig(spot.type);

    let highlightsHtml = '';
    if (spot.highlights && spot.highlights.length > 0) {
        highlightsHtml = `
            <div style="margin-top: 15px; padding: 15px; background: linear-gradient(135deg, rgba(255,107,53,0.1) 0%, rgba(247,147,30,0.1) 100%); border-radius: 8px; border-left: 4px solid ${colors.primary};">
                <strong style="color: ${colors.primary}; font-size: 1rem;">🎯 精华推荐</strong>
                <ul style="margin: 10px 0 0 15px; font-size: 0.9rem; line-height: 1.8;">
                    ${spot.highlights.map(h => `<li style="color: #666;">${h}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    modalBody.innerHTML = `
        <div style="text-align: center; margin-bottom: 20px;">
            <span style="font-size: 3rem;">${config.emoji}</span>
            <h2 style="color: ${colors.primary}; margin: 10px 0; font-size: 1.6rem;">${spot.name}</h2>
            <span style="background: ${config.background}; color: white; padding: 5px 15px; border-radius: 15px; font-size: 0.85rem;">${config.label}</span>
        </div>

        <p style="color: #666; line-height: 1.8; margin-bottom: 20px; font-size: 0.95rem;">${spot.description}</p>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
            <div style="background: #f9f9f9; padding: 12px; border-radius: 8px;">
                <div style="color: #999; font-size: 0.8rem; margin-bottom: 5px;">🍽️ 推荐美食</div>
                <div style="color: #333; font-weight: 500; font-size: 0.9rem;">${Array.isArray(spot.food) ? spot.food.join('、') : spot.food}</div>
            </div>
            <div style="background: #f9f9f9; padding: 12px; border-radius: 8px;">
                <div style="color: #999; font-size: 0.8rem; margin-bottom: 5px;">🏨 住宿推荐</div>
                <div style="color: #333; font-weight: 500; font-size: 0.9rem;">${spot.accommodation}</div>
            </div>
        </div>

        <div style="background: #f9f9f9; padding: 12px; border-radius: 8px; margin-bottom: 20px;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                <div>
                    <div style="color: #999; font-size: 0.8rem;">📍 坐标</div>
                    <div style="color: #333; font-size: 0.9rem;">${spot.lat.toFixed(4)}°N, ${spot.lng.toFixed(4)}°E</div>
                </div>
                <div>
                    <div style="color: #999; font-size: 0.8rem;">🎫 景区类型</div>
                    <div style="color: #333; font-size: 0.9rem;">${config.label}</div>
                </div>
            </div>
        </div>

        ${highlightsHtml}

        <div style="margin-top: 20px; text-align: center;">
            <button onclick="focusOnMap(${spot.lat}, ${spot.lng})" style="padding: 10px 25px; background: ${colors.primary}; color: white; border: none; border-radius: 20px; cursor: pointer; font-size: 0.95rem; box-shadow: 0 4px 10px rgba(255, 107, 53, 0.3);">
                🗺️ 在地图上定位
            </button>
        </div>
    `;

    modalOverlay.classList.add('active');
}

// 通过名称显示模态框
function showModalByName(name) {
    const spot = travelData.spots.find(s => s.name === name);
    if (spot) {
        closeModal();
        setTimeout(() => showModal(spot), 100);
    }
}

// 关闭模态框
function closeModal() {
    const modalOverlay = document.getElementById('modalOverlay');
    modalOverlay.classList.remove('active');
}

// 聚焦到地图位置
function focusOnMap(lat, lng) {
    closeModal();
    map.flyTo([lat, lng], 9, { duration: 1.5 });
}

// 渲染每日行程
function renderDailyRoutes(plan) {
    const container = document.getElementById('dailyRoutes');

    container.innerHTML = plan.routes.map(route => `
        <div class="route-card" onclick="focusOnRoute(${route.day - 1})">
            <div class="route-card-header">
                <span class="route-day">第${route.day}天</span>
                <span class="route-date">${route.date}</span>
            </div>
            <div class="route-title">${route.title}</div>
            <div class="route-route">
                <span>🚗</span>
                <span>${route.from} → ${route.to}</span>
            </div>
            <div class="route-stats">
                <span class="route-stat">
                    <span>📏</span>
                    <span>${route.distance}公里</span>
                </span>
                <span class="route-stat">
                    <span>⏱️</span>
                    <span>${route.duration}</span>
                </span>
            </div>
            <div class="route-spots">
                <div class="route-spots-title">🎯 途经景点：</div>
                <div class="route-spots-list">
                    ${route.spots.map(spot => `<span class="spot-tag">${spot}</span>`).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

// 聚焦到指定路线
function focusOnRoute(index) {
    const plan = travelData.currentPlan;
    const route = plan.routes[index];
    const coordIndex = index + 1; // 路线坐标中对应的索引

    if (route && plan.routeCoordinates[coordIndex]) {
        const coord = plan.routeCoordinates[coordIndex];
        map.flyTo(coord, 8, { duration: 1.5 });
    }
}

// 渲染景点列表
function renderSpotsList() {
    const container = document.getElementById('spotsList');
    const spots = travelData.spots.filter(s => s.type === 'spot' || s.type === 'start');

    container.innerHTML = spots.map(spot => `
        <div class="feature-item" onclick="showModalByName('${spot.name}')">
            <span class="feature-item-icon">🏔️</span>
            <div>
                <div class="feature-item-name">${spot.name}</div>
                <div class="feature-item-desc">${spot.description}</div>
            </div>
        </div>
    `).join('');
}

// 渲染美食列表
function renderFoodList() {
    const container = document.getElementById('foodList');
    const foodItems = new Set();

    travelData.spots.forEach(spot => {
        if (Array.isArray(spot.food)) {
            spot.food.forEach(food => foodItems.add(food));
        } else {
            foodItems.add(spot.food);
        }
    });

    container.innerHTML = Array.from(foodItems).map(food => `
        <div class="feature-item">
            <span class="feature-item-icon">🍜</span>
            <div class="feature-item-name">${food}</div>
        </div>
    `).join('');
}

// 渲染住宿列表
function renderStayList() {
    const container = document.getElementById('stayList');
    const stays = travelData.spots.filter(s => s.type === 'stay');

    container.innerHTML = stays.map(spot => `
        <div class="feature-item" onclick="showModalByName('${spot.name}')">
            <span class="feature-item-icon">🏨</span>
            <div>
                <div class="feature-item-name">${spot.name}</div>
                <div class="feature-item-desc">${spot.accommodation}</div>
            </div>
        </div>
    `).join('');
}

// 渲染注意事项
function renderNotices() {
    const container = document.getElementById('noticeGrid');

    container.innerHTML = travelData.notices.map(notice => `
        <div class="notice-item">
            <div class="notice-header">
                <span class="notice-icon">${notice.icon}</span>
                <span class="notice-title">${notice.title}</span>
            </div>
            <div class="notice-content">${notice.content}</div>
        </div>
    `).join('');
}

// 切换方案
function switchPlan(planId) {
    if (planId === currentPlanId) return;

    currentPlanId = planId;

    // 更新按钮状态
    document.getElementById('plan1Btn').classList.remove('active');
    document.getElementById('plan2Btn').classList.remove('active');
    document.getElementById(`plan${planId}Btn`).classList.add('active');

    // 更新当前方案
    travelData.currentPlan = planId === 1 ? travelData.plan1 : travelData.plan2;
    const plan = travelData.currentPlan;

    // 更新方案信息栏
    document.getElementById('currentPlanTitle').textContent = plan.name;
    document.getElementById('currentPlanDesc').textContent = plan.description;
    document.getElementById('totalDistance').textContent = `~${plan.totalDistance}`;
    document.getElementById('summaryDistance').textContent = `~${plan.totalDistance}公里`;

    // 更新地图路线
    drawRoute(plan.routeCoordinates);

    // 更新每日行程
    renderDailyRoutes(plan);

    // 自动调整地图视野
    setTimeout(() => {
        map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
    }, 300);
}

// 播放路线动画
function playRouteAnimation() {
    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
        return;
    }

    let currentIndex = 0;
    const coordinates = travelData.currentPlan.routeCoordinates;

    // 创建动画标记
    if (animatedMarker) {
        map.removeLayer(animatedMarker);
    }

    animatedMarker = L.marker(coordinates[0], {
        icon: L.divIcon({
            className: 'animated-car',
            html: `<div class="car-animation">🚗</div>`,
            iconSize: [40, 40],
            iconAnchor: [20, 20]
        })
    }).addTo(map);

    function animate() {
        if (currentIndex >= coordinates.length - 1) {
            animationId = null;
            return;
        }

        const start = coordinates[currentIndex];
        const end = coordinates[currentIndex + 1];

        const startTime = performance.now();
        const duration = 500;

        function segmentAnimate(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            const lat = start[0] + (end[0] - start[0]) * progress;
            const lng = start[1] + (end[1] - start[1]) * progress;

            animatedMarker.setLatLng([lat, lng]);

            if (progress < 1) {
                animationId = requestAnimationFrame(segmentAnimate);
            } else {
                currentIndex++;
                if (currentIndex < coordinates.length - 1) {
                    animationId = requestAnimationFrame(animate);
                } else {
                    animationId = null;
                }
            }
        }

        animationId = requestAnimationFrame(segmentAnimate);
    }

    animate();
}

// 显示所有路线
function showAllRoutes() {
    map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
}

// 重置地图视角
function resetMap() {
    if (routeLine) {
        map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
    } else {
        map.setView([46.0, 87.5], 5);
    }
}

// 添加自定义样式
const customStyle = document.createElement('style');
customStyle.textContent = `
    /* 路线标记样式 */
    .route-marker-container {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #FF6B35 0%, #F7931E 100%);
        border: 3px solid white;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
    }

    .route-marker-container.start-end {
        background: linear-gradient(135deg, #4CAF50 0%, #8BC34A 100%);
    }

    .marker-number {
        color: white;
        font-weight: bold;
        font-size: 16px;
    }

    .marker-icon {
        font-size: 20px;
    }

    /* 景点标记样式 */
    .custom-spot-marker {
        background: transparent;
        border: none;
    }

    .spot-marker {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        border: 4px solid white;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
        transition: all 0.3s ease;
    }

    .spot-marker:hover {
        transform: scale(1.2);
    }

    .marker-emoji {
        font-size: 28px;
    }

    .marker-label {
        position: absolute;
        bottom: -5px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.7);
        color: white;
        padding: 2px 8px;
        border-radius: 4px;
        font-size: 12px;
        white-space: nowrap;
        font-weight: 500;
    }

    /* 动画汽车样式 */
    .car-animation {
        font-size: 32px;
        animation: carBounce 0.5s ease-in-out infinite;
    }

    @keyframes carBounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-5px); }
    }
`;
document.head.appendChild(customStyle);

// 点击模态框外部关闭
document.getElementById('modalOverlay').addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// ESC键关闭模态框
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
});

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 初始化地图
    initMap();

    // 渲染内容
    renderDailyRoutes(travelData.currentPlan);
    renderSpotsList();
    renderFoodList();
    renderStayList();
    renderNotices();

    console.log('🚗 北疆旅游攻略页面加载完成！');
    console.log('📋 方案一：乌鲁木齐-阿勒泰环线（8天7晚，~1850公里）');
    console.log('📋 方案二：乌鲁木齐-精河-阿勒泰环线（8天7晚，~1860公里）');
    console.log('🏔️ 总景点：', travelData.spots.length, '个');
});