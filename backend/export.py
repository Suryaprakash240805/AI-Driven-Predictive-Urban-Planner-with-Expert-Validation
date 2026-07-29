def export_to_svg(layout: dict, dimensions: dict) -> str:
    """
    Takes the layout geometry and returns an SVG string.
    """
    width = dimensions.get('width', 100)
    length = dimensions.get('length', 100)
    
    # Scale for SVG viewbox (simple 1:1 mapping if small, but let's just use raw coords)
    svg_parts = []
    svg_parts.append(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {length}" width="100%" height="100%">')
    
    # Background (Garden/Unused)
    svg_parts.append(f'<rect x="0" y="0" width="{width}" height="{length}" fill="#dcfce7" />')
    
    # Boundary Wall
    svg_parts.append(f'<rect x="0" y="0" width="{width}" height="{length}" fill="none" stroke="#475569" stroke-width="2" />')
    
    # Roads
    if 'road_segments' in layout:
        for road in layout['road_segments']:
            sx, sy = road['start']['x'], road['start']['y']
            ex, ey = road['end']['x'], road['end']['y']
            rw = road['width']
            svg_parts.append(f'<line x1="{sx}" y1="{sy}" x2="{ex}" y2="{ey}" stroke="#94a3b8" stroke-width="{rw}" stroke-linecap="square" />')
            
    # Buildings
    if 'buildings' in layout:
        for b in layout['buildings']:
            bx, by = b['x'], b['y']
            bw, bl = b['width'], b['length']
            svg_parts.append(f'<rect x="{bx}" y="{by}" width="{bw}" height="{bl}" fill="#cbd5e1" stroke="#64748b" stroke-width="1" />')
            
    # Gates
    if 'entry_gate' in layout:
        gx, gy = layout['entry_gate']['x'], layout['entry_gate']['y']
        svg_parts.append(f'<circle cx="{gx}" cy="{gy}" r="3" fill="#ef4444" />')
        
    if 'exit_gate' in layout:
        gx, gy = layout['exit_gate']['x'], layout['exit_gate']['y']
        svg_parts.append(f'<circle cx="{gx}" cy="{gy}" r="3" fill="#3b82f6" />')
        
    svg_parts.append('</svg>')
    
    return "\n".join(svg_parts)
