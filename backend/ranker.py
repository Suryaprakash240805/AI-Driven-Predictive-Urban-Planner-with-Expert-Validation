import random

def rank_candidates(candidates: list, project_type: str):
    """
    Stage B (ranking): ML model / Heuristic that scores/ranks candidates
    Returns top candidates sorted by score with rationale.
    """
    ranked = []
    
    for idx, cand in enumerate(candidates):
        metrics = cand['metrics']
        
        # Heuristic scoring based on project type
        score = 0
        rationale = ""
        
        efficiency = metrics['building_area'] / metrics['total_area']
        green_ratio = metrics['garden_area'] / metrics['total_area']
        
        if project_type == "commercial":
            # Commercial prefers high efficiency and road access
            score = (efficiency * 0.7) + (green_ratio * 0.3)
            rationale = f"Layout {chr(65+idx)} maximizes commercial buildable area ({efficiency:.1%} efficiency)."
        elif project_type == "private":
            # Private house prefers green space
            score = (efficiency * 0.4) + (green_ratio * 0.6)
            rationale = f"Layout {chr(65+idx)} prioritizes garden and open space ({green_ratio:.1%} green ratio)."
        else:
            # Complex
            score = (efficiency * 0.5) + (green_ratio * 0.5)
            rationale = f"Layout {chr(65+idx)} offers a balanced mix of residential blocks and amenities."
            
        # Add a tiny bit of random noise for ML simulation
        score += random.uniform(0, 0.1)
        
        cand['score'] = min(1.0, score)
        cand['rationale'] = rationale
        ranked.append(cand)
        
    # Sort by score descending
    ranked.sort(key=lambda x: x['score'], reverse=True)
    
    # Return top 3
    return ranked[:3]
