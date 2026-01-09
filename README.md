# RouteSense Navigation

## 1. Overview of the Solution
RouteSense is a web-based desktop navigation simulator designed to emulate a vessel's route monitoring system. It combines a Python Flask backend for simulation logic with a Leaflet.js frontend for visualization.

### Key Capabilities:
- **Vessel Simulation**: Simulates vessel movement along a route with adjustable speed (0-100%).
- **Route Management**: Create routes by clicking on the map. Drag waypoints to adjust, right-click to delete.
- **Orientation Modes**:
    - **North-Up**: Classic chart view where North is always at the top.
    - **Head-Up**: Tactical view where the vessel points 'Up' and the map rotates.
- **Navigation Data**: Real-time display of Position, Speed, Heading, Next Waypoint, ETA, and Distance to Destination.
- **Control**: Start/Pause simulation and manually Relocate the vessel using a dedicated control mode.

---

## 2. Steps to Set Up the Environment

### Prerequisites
- Python 3.10 or higher installed.
- Modern web browser (Chrome, Edge, Firefox).

### Setup Instructions
1.  **Clone/Download** the repository to your local machine.
2.  **Create a Virtual Environment** (Recommended):
    ```powershell
    python -m venv venv
    ```
3.  **Activate the Virtual Environment**:
    - Windows (PowerShell):
        ```powershell
        .\venv\Scripts\Activate.ps1
        ```
    - macOS/Linux:
        ```bash
        source venv/bin/activate
        ```
4.  **Install Dependencies**:
    ```powershell
    pip install -r requirements.txt
    ```

---

## 3. Instructions to Run and Test the Code

1.  **Start the Server**:
    Ensure your virtual environment is active, then run:
    ```powershell
    python app.py
    ```
2.  **Access the Application**:
    Open your browser and navigate to: [http://127.0.0.1:5000](http://127.0.0.1:5000)

### Testing the Features
- **Create a Route**: Click multiple points on the map to define a path.
- **Start Simulation**: Click "Start Simulation" in the sidebar. The vessel will begin moving.
- **Adjust Speed**: Drag the "SPEED FACTOR" slider to increase/decrease speed.
- **Change Orientation**: Toggle between "North Up" and "Head Up" using the buttons at the bottom of the sidebar.
- **Relocate**: Click the orange "Relocate Vessel" button, then click anywhere on the map to jump to that location.
- **Verify Data**: Check the Information Panel to see real-time updates for coordinates, heading, and the "Distance to Destination" value.

---

## 4. Assumptions, Limitations, and Dependencies

### Assumptions
- The application is intended for single-user local deployment.
- The earth is modeled as a sphere (Haversine formula used for calculations).
- "Head-Up" mode rotates the map based on the vessel's current heading.

### Limitations
- **State Persistence**: Route and vessel state are stored in-memory. Restarting the server resets the application.
- **Physics**: Simplified movement model; vessel turns instantly towards the next waypoint without a turn radius.
- **Map Data**: Relies on OpenStreetMap tiles (requires internet connection).

### Dependencies
- **Backend**: `Flask` (Web Server).
- **Frontend**: `Leaflet.js` (Map Rendering), `Vanilla CSS/JS`.
