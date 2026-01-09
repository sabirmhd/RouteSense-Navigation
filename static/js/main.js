document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Map
    const map = L.map('map-container').setView([51.505, -0.09], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // 2. Layers
    const boatIcon = L.divIcon({
        className: 'vessel-icon',
        html: '<svg width="40" height="40" viewBox="0 0 40 40"><path d="M20 0 L40 40 L20 30 L0 40 Z" fill="#FF0000" stroke="white" stroke-width="2"/></svg>',
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    });

    const vesselMarker = L.marker([51.505, -0.09], { icon: boatIcon }).addTo(map);
    const routeLayer = L.featureGroup().addTo(map);
    const routeLine = L.polyline([], { color: 'blue', weight: 3 }).addTo(map);

    // State
    let waypoints = [];
    let isEditing = true; // Always editing for now
    let simulationActive = false;
    let relocateMode = false;

    // 3. User Interface Controls
    const posDisplay = document.getElementById('pos-display');
    const speedDisplay = document.getElementById('speed-display');
    const hdgDisplay = document.getElementById('hdg-display');
    const wpDisplay = document.getElementById('wp-display');
    const etaDisplay = document.getElementById('eta-display');

    const btnPlay = document.getElementById('btn-play');
    const btnRelocate = document.getElementById('btn-relocate');
    const sliderSpeed = document.getElementById('speed-slider');
    const speedValDisplay = document.getElementById('speed-val-display');

    btnPlay.addEventListener('click', () => {
        simulationActive = !simulationActive;
        btnPlay.textContent = simulationActive ? 'Pause Simulation' : 'Start Simulation';
        fetch('/api/control', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paused: !simulationActive })
        });
    });

    sliderSpeed.addEventListener('input', (e) => {
        const speed = parseFloat(e.target.value);
        speedValDisplay.textContent = `${speed}%`;
        fetch('/api/control', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ speed: speed })
        });
    });

    btnRelocate.addEventListener('click', () => {
        relocateMode = !relocateMode;
        if (relocateMode) {
            btnRelocate.textContent = 'Click Map to Relocate';
            btnRelocate.style.backgroundColor = '#e74c3c';
            document.getElementById('map-container').style.cursor = 'crosshair';
        } else {
            btnRelocate.textContent = 'Relocate Vessel (Off)';
            btnRelocate.style.backgroundColor = '#f39c12';
            document.getElementById('map-container').style.cursor = '';
        }
    });

    // 4. Route Management
    function redrawRoute() {
        routeLayer.clearLayers();
        const latlngs = waypoints.map(wp => [wp.lat, wp.lon]);

        routeLine.setLatLngs(latlngs);

        waypoints.forEach((wp, index) => {
            const marker = L.marker([wp.lat, wp.lon], { draggable: true });

            marker.on('dragend', (e) => {
                const newPos = e.target.getLatLng();
                waypoints[index] = { lat: newPos.lat, lon: newPos.lng };
                redrawRoute();
                syncRoute();
            });

            marker.on('contextmenu', () => {
                // Right click to remove
                waypoints.splice(index, 1);
                redrawRoute();
                syncRoute();
            });

            // Add index label
            marker.bindTooltip(`${index + 1}`, { permanent: true, direction: 'right' });

            routeLayer.addLayer(marker);
        });
    }

    function syncRoute() {
        fetch('/api/route', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ waypoints: waypoints })
        });
    }

    map.on('click', (e) => {
        if (relocateMode) {
            // Relocate Mode
            fetch('/api/relocate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: e.latlng.lat, lon: e.latlng.lng })
            }).then(() => {
                relocateMode = false;
                btnRelocate.textContent = 'Relocate Vessel (Off)';
                btnRelocate.style.backgroundColor = '#f39c12';
                document.getElementById('map-container').style.cursor = '';
            });
            return;
        }

        if (!isEditing) return;

        waypoints.push({ lat: e.latlng.lat, lon: e.latlng.lng });
        redrawRoute();
        syncRoute();
    });

    // Orientation Logic
    const btnNorthUp = document.getElementById('btn-north-up');
    const btnHeadUp = document.getElementById('btn-head-up');
    let orientation = 'north-up'; // 'north-up' | 'head-up'

    function setOrientation(mode) {
        orientation = mode;
        if (mode === 'north-up') {
            btnNorthUp.classList.add('active');
            btnHeadUp.classList.remove('active');
            // Reset rotation
            document.getElementById('map-container').style.transform = `rotate(0deg)`;
            // Reset controls rotation
            document.querySelectorAll('.leaflet-control-container').forEach(el => {
                el.style.transform = `rotate(0deg)`;
            });
        } else {
            btnHeadUp.classList.add('active');
            btnNorthUp.classList.remove('active');
        }
    }

    btnNorthUp.addEventListener('click', () => setOrientation('north-up'));
    btnHeadUp.addEventListener('click', () => setOrientation('head-up'));


    // 5. Polling Loop
    setInterval(async () => {
        try {
            const res = await fetch('/api/state');
            const data = await res.json();

            // Update Vessel
            const newLL = [data.lat, data.lon];
            vesselMarker.setLatLng(newLL);

            // Orientation & Rotation Logic
            if (orientation === 'north-up') {
                // Map is fixed North Up (0deg)
                // Vessel rotates by heading
                const iconElement = vesselMarker.getElement();
                if (iconElement) {
                    const svg = iconElement.querySelector('svg');
                    if (svg) svg.style.transform = `rotate(${data.heading}deg)`;
                }
            } else {
                // Head Up Mode
                // Map rotates by -heading
                const mapContainer = document.getElementById('map-container');
                mapContainer.style.transform = `rotate(${-data.heading}deg)`;

                // Attempt to counter-rotate controls to keep them upright
                const controlContainer = mapContainer.querySelector('.leaflet-control-container');
                if (controlContainer) {
                    controlContainer.style.transform = `rotate(${data.heading}deg)`;
                }

                // Vessel Icon Rotation
                // Vessel needs to point UP on screen. 
                // Since map is rotated -Heading, we rotate vessel +Heading relative to map.
                const iconElement = vesselMarker.getElement();
                if (iconElement) {
                    const svg = iconElement.querySelector('svg');
                    if (svg) svg.style.transform = `rotate(${data.heading}deg)`;
                }
            }

            // Update Info Panel
            posDisplay.textContent = `${data.lat.toFixed(4)}°N, ${data.lon.toFixed(4)}°E`;
            speedDisplay.textContent = `${data.speed.toFixed(1)} kn`;
            hdgDisplay.textContent = `${data.heading.toFixed(1)}°`;
            wpDisplay.textContent = data.next_wp_index < waypoints.length ? (data.next_wp_index + 1) : '-';

            // ETA & Total Distance
            if (data.speed > 0 && data.next_wp_index < waypoints.length) {
                // Simple distance calculation for display
                const target = waypoints[data.next_wp_index];
                if (target) {
                    const d = map.distance(newLL, [target.lat, target.lon]); // meters
                    const t_sec = d / (data.speed * 0.5144);
                    const min = Math.floor(t_sec / 60);
                    etaDisplay.textContent = `${min} min`;
                }
            } else {
                etaDisplay.textContent = '--:--';
            }

            // Total Distance Display
            const distDisplay = document.getElementById('dist-display');
            if (data.distance_to_dest > 0) {
                // Convert meters to Nautical Miles (1 nm = 1852 m)
                const nm = data.distance_to_dest / 1852;
                distDisplay.textContent = `${nm.toFixed(2)} nm`;
            } else {
                distDisplay.textContent = '-- nm';
            }

        } catch (err) {
            console.error(err);
        }
    }, 100); // 10Hz updates for smooth UI
});
