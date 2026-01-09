import math
import time
import threading

def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371000  # Earth radius in meters
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2)**2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def bearing_to(lat1, lon1, lat2, lon2):
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dlambda = math.radians(lon2 - lon1)
    y = math.sin(dlambda) * math.cos(phi2)
    x = math.cos(phi1) * math.sin(phi2) - math.sin(phi1) * math.cos(phi2) * math.cos(dlambda)
    theta = math.atan2(y, x)
    return (math.degrees(theta) + 360) % 360

class Vessel:
    def __init__(self, lat=51.505, lon=-0.09, heading=0, speed=0):
        self.lat = lat
        self.lon = lon
        self.heading = heading
        self.speed = speed  # in knots
        self.isActive = False
        self.route = None
        self.current_leg_index = 0
        self.lock = threading.Lock()

    def update(self, dt):
        with self.lock:
            if not self.isActive:
                return

            if self.speed <= 0:
                return

            # Simple movement dynamics
            # Convert speed (knots) to m/s
            speed_ms = self.speed * 0.514444
            
            # Distance to move
            dist = speed_ms * dt

            # If following a route, steer towards next waypoint
            if self.route and len(self.route.waypoints) > self.current_leg_index:
                target = self.route.waypoints[self.current_leg_index]
                
                # Calculate distance to target
                dist_to_target = haversine_distance(self.lat, self.lon, target['lat'], target['lon'])
                
                # Check if arrived (within 50m)
                if dist_to_target < 50:
                    self.current_leg_index += 1
                    if self.current_leg_index >= len(self.route.waypoints):
                        self.isActive = False # End of route
                        print("Route Completed")
                        return
                    # Acquired next waypoint, recalculate target
                    target = self.route.waypoints[self.current_leg_index]

                # Update heading to face target
                self.heading = bearing_to(self.lat, self.lon, target['lat'], target['lon'])

            # Move in direction of heading
            # Approximation for short distances on a sphere
            # dy = dist * cos(heading)
            # dx = dist * sin(heading)
            # dlat = dy / R
            # dlon = dx / (R * cos(lat))
            
            R = 6371000
            rad_heading = math.radians(self.heading)
            
            dy = dist * math.cos(rad_heading)
            dx = dist * math.sin(rad_heading)
            
            dlat = dy / R
            dlon = dx / (R * math.cos(math.radians(self.lat)))
            
            self.lat += math.degrees(dlat)
            self.lon += math.degrees(dlon)

    def set_route(self, route):
        with self.lock:
            self.route = route
            self.current_leg_index = 0
            if route and len(route.waypoints) > 0:
                self.isActive = True
            else:
                self.isActive = False

class Route:
    def __init__(self):
        self.waypoints = [] # List of dicts {'lat': ..., 'lon': ...}

    def add_waypoint(self, lat, lon):
        self.waypoints.append({'lat': lat, 'lon': lon})

    def clear(self):
        self.waypoints = []
