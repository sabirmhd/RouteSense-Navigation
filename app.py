from flask import Flask, render_template, jsonify, request
import threading
import time
from navigation import Vessel, Route, haversine_distance

app = Flask(__name__)

# Global State
vessel = Vessel(lat=51.505, lon=-0.09, heading=0, speed=0)
current_route = Route()

# Simulation Loop
def simulation_loop():
    last_time = time.time()
    while True:
        current_time = time.time()
        dt = current_time - last_time
        last_time = current_time
        
        vessel.update(dt)
        time.sleep(0.1) # 10 Hz

sim_thread = threading.Thread(target=simulation_loop, daemon=True)
sim_thread.start()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/state')
def get_state():
    total_dist = 0
    if vessel.isActive and vessel.route and vessel.current_leg_index < len(vessel.route.waypoints):
        # 1. Distance from vessel to next waypoint
        next_wp = vessel.route.waypoints[vessel.current_leg_index]
        total_dist += haversine_distance(vessel.lat, vessel.lon, next_wp['lat'], next_wp['lon'])
        
        # 2. Sum of remaining legs
        for i in range(vessel.current_leg_index, len(vessel.route.waypoints) - 1):
            wp_a = vessel.route.waypoints[i]
            wp_b = vessel.route.waypoints[i+1]
            total_dist += haversine_distance(wp_a['lat'], wp_a['lon'], wp_b['lat'], wp_b['lon'])

    state = {
        'lat': vessel.lat,
        'lon': vessel.lon,
        'heading': vessel.heading,
        'speed': vessel.speed,
        'next_wp_index': vessel.current_leg_index,
        'distance_to_dest': total_dist, # In meters
        'eta': -1 
    }
    return jsonify(state)

@app.route('/api/route', methods=['POST'])
def update_route():
    data = request.json
    waypoints = data.get('waypoints', [])
    
    current_route.clear()
    for wp in waypoints:
        current_route.add_waypoint(wp['lat'], wp['lon'])
    
    # Update vessel's route immediately? 
    # Or just store it? Requirement says "Define and edit a route".
    # Let's auto-assign for simple simulation workflow.
    vessel.set_route(current_route)
    
    return jsonify({'status': 'ok', 'count': len(current_route.waypoints)})

@app.route('/api/relocate', methods=['POST'])
def relocate_vessel():
    data = request.json
    lat = data.get('lat')
    lon = data.get('lon')
    
    if lat is not None and lon is not None:
        vessel.lat = float(lat)
        vessel.lon = float(lon)
        # Maybe reset history or other state if needed?
        # For now just simple position set.
        return jsonify({'status': 'ok', 'lat': vessel.lat, 'lon': vessel.lon})
    return jsonify({'status': 'error', 'message': 'Missing lat/lon'}), 400


@app.route('/api/control', methods=['POST'])
def control_vessel():
    data = request.json
    if 'speed' in data:
        vessel.speed = float(data['speed'])
    if 'paused' in data:
        # Toggle logic if needed, or just set speed to 0
        vessel.isActive = not data['paused']
        
    return jsonify({'status': 'ok', 'speed': vessel.speed})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
