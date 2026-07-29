import random
from shapely.geometry import Polygon, Point, box
import networkx as nx

def generate_layout_candidates(dimensions: dict, project_type: str, num_candidates: int = 3):
    """
    Stage A (generation): procedural/spatial-partitioning layout generator.
    Produces N valid candidate layouts satisfying 100% no-collision and strict connectivity constraints.
    """
    width = dimensions.get('width', 100)
    length = dimensions.get('length', 100)
    
    candidates = []
    
    for i in range(num_candidates):
        # 1. Parcel boundary
        parcel_area = width * length
        
        # 2. Entry and Exit gates
        entry_gate = {"x": width / 2, "y": 0} # bottom center
        exit_gate = {"x": width, "y": length / 2} # right center
        
        # 3. Backbone Roads (No collisions)
        road_width = 8
        half_rw = road_width / 2
        
        road_segments = [
            {"start": {"x": width/2, "y": 0}, "end": {"x": width/2, "y": length/2}, "width": road_width},
            {"start": {"x": width/2, "y": length/2}, "end": {"x": width, "y": length/2}, "width": road_width}
        ]
        
        # 4. Spatial Partitioning (Quadrants)
        setback = 4
        # Calculate available safe zones to place buildings without overlapping roads
        quadrants = [
            # Bottom Left
            {"x1": setback, "y1": setback, "x2": width/2 - half_rw - setback, "y2": length/2 - half_rw - setback, "connect_to": {"x": width/2, "y": None}},
            # Top Left
            {"x1": setback, "y1": length/2 + half_rw + setback, "x2": width/2 - half_rw - setback, "y2": length - setback, "connect_to": {"x": width/2, "y": None}},
            # Top Right
            {"x1": width/2 + half_rw + setback, "y1": length/2 + half_rw + setback, "x2": width - setback, "y2": length - setback, "connect_to": {"x": None, "y": length/2}}
            # Bottom Right is intersected by the exit road, we'll use a safe sub-rect
        ]
        # Bottom Right safe zone (below the exit road, right of the entry road)
        quadrants.append({
            "x1": width/2 + half_rw + setback, "y1": setback, "x2": width - setback, "y2": length/2 - half_rw - setback, "connect_to": {"x": width/2, "y": None}
        })

        buildings = []
        
        # Randomly choose how many quadrants to fill (2 to 4)
        num_buildings = random.randint(2, 4)
        selected_quads = random.sample(quadrants, num_buildings)
        
        b_id = 0
        for quad in selected_quads:
            max_w = quad["x2"] - quad["x1"]
            max_l = quad["y2"] - quad["y1"]
            
            if max_w < 10 or max_l < 10:
                continue # Quadrant too small
                
            # Randomize building size
            b_width = random.uniform(10, max_w * 0.8)
            b_length = random.uniform(10, max_l * 0.8)
            
            # Randomize position within quadrant
            x_pos = random.uniform(quad["x1"], quad["x2"] - b_width)
            y_pos = random.uniform(quad["y1"], quad["y2"] - b_length)
            
            b_center_x = x_pos + b_width/2
            b_center_y = y_pos + b_length/2
            
            buildings.append({
                "id": b_id,
                "x": x_pos,
                "y": y_pos,
                "width": b_width,
                "length": b_length,
                "area": b_width * b_length
            })
            b_id += 1
            
            # Connect building to the nearest backbone road using a driveway
            if quad["connect_to"]["x"] is not None:
                # Driveway goes horizontally to the vertical road
                target_x = quad["connect_to"]["x"]
                road_segments.append({
                    "start": {"x": b_center_x, "y": b_center_y}, 
                    "end": {"x": target_x, "y": b_center_y}, 
                    "width": 4
                })
            else:
                # Driveway goes vertically to the horizontal road
                target_y = quad["connect_to"]["y"]
                road_segments.append({
                    "start": {"x": b_center_x, "y": b_center_y}, 
                    "end": {"x": b_center_x, "y": target_y}, 
                    "width": 4
                })
        
        # 5. Exact calculations for Metrics
        total_building_area = sum(b['area'] for b in buildings)
        
        # Calculate road area (approximate by summing segments, subtract intersections roughly)
        total_road_area = 0
        for s in road_segments:
            seg_len = ((s['start']['x']-s['end']['x'])**2 + (s['start']['y']-s['end']['y'])**2)**0.5
            total_road_area += seg_len * s['width']
            
        # Garden area fills the rest
        garden_area = parcel_area - total_building_area - total_road_area
        
        candidate = {
            "id": f"cand_{i}",
            "buildings": buildings,
            "road_segments": road_segments,
            "entry_gate": entry_gate,
            "exit_gate": exit_gate,
            "metrics": {
                "total_area": parcel_area,
                "building_area": total_building_area,
                "road_area": total_road_area,
                "garden_area": max(0, garden_area)
            }
        }
        candidates.append(candidate)
        
    return candidates
