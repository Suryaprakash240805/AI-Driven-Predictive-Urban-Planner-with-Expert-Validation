from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
import models, schemas, auth, database
from database import engine, Base
import requests
import time
import os
import uuid
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Urban Land Planning API",
    description="AI-assisted, human-in-the-loop urban land planning platform.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(database.get_db)):
    user = auth.get_user_by_email(db, email=form_data.username)
    if not user or not auth.verify_password(form_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/users/", response_model=schemas.User)
def create_user(user: schemas.UserCreate, db: Session = Depends(database.get_db)):
    db_user = auth.get_user_by_email(db, email=user.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(email=user.email, password_hash=hashed_password, role=user.role)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

GOOGLE_CLIENT_ID = os.environ.get("GOOGLE_CLIENT_ID", "YOUR_GOOGLE_CLIENT_ID")

@app.post("/auth/google", response_model=schemas.Token)
def google_auth_login(req: schemas.GoogleAuthRequest, db: Session = Depends(database.get_db)):
    try:
        # Note: If YOUR_GOOGLE_CLIENT_ID is still present, we bypass audience check in dev
        # For production, you must set the correct GOOGLE_CLIENT_ID in the environment
        # Try treating it as an access_token first (which is what useGoogleLogin returns by default)
        user_info_response = requests.get("https://www.googleapis.com/oauth2/v3/userinfo", headers={"Authorization": f"Bearer {req.token}"})
        if user_info_response.status_code == 200:
            email = user_info_response.json()['email']
        else:
            # Fallback to id_token verification
            kwargs = {}
            if GOOGLE_CLIENT_ID == "YOUR_GOOGLE_CLIENT_ID":
                 kwargs['audience'] = None
            else:
                 kwargs['audience'] = GOOGLE_CLIENT_ID
            idinfo = id_token.verify_oauth2_token(req.token, google_requests.Request(), **kwargs)
            email = idinfo['email']
        
        user = auth.get_user_by_email(db, email=email)
        if not user:
            # Create user since they authenticated via Google
            random_password = str(uuid.uuid4())
            hashed_password = auth.get_password_hash(random_password)
            user = models.User(email=email, password_hash=hashed_password, role=req.role)
            db.add(user)
            db.commit()
            db.refresh(user)
            
        access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = auth.create_access_token(
            data={"sub": user.email}, expires_delta=access_token_expires
        )
        return {"access_token": access_token, "token_type": "bearer"}
    except ValueError as e:
        raise HTTPException(status_code=401, detail=f"Invalid Google token: {str(e)}")

@app.get("/users/me", response_model=schemas.User)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@app.post("/projects/", response_model=schemas.Project)
def create_project(project: schemas.ProjectCreate, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    # Create project
    db_project = models.Project(
        user_id=current_user.id,
        title=project.title,
        project_type=project.project_type
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)

    # ---------------------------------------------------------
    # Geospatial Verification (Simulated Sentinel-2/Google Maps)
    # ---------------------------------------------------------
    coords = project.land_parcel.coordinates[0]
    lat, lng = coords['lat'], coords['lng']
    
    # 1. OpenStreetMap Nominatim reverse geocoding to verify coordinates exist
    headers = {'User-Agent': 'UrbanPlannerApp/1.0'}
    api_url = f"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lng}&format=json"
    
    try:
        response = requests.get(api_url, headers=headers, timeout=5)
        data = response.json()
        
        if "error" in data:
            verification_status = "rejected_by_ai"
        else:
            # Coordinates are valid.
            # 2. Simulate AI Satellite Imagery Dimension Verification
            # In a real setup, we would run a segmentation model over the satellite tile.
            # Here we assume it passes the AI sanity check if it's not water.
            # We set it to pending for human engineer review.
            verification_status = "pending"
    except Exception as e:
        # Fallback if API is unreachable
        verification_status = "pending"

    # Create land parcel
    db_land = models.LandParcel(
        project_id=db_project.id,
        coordinates=project.land_parcel.coordinates,
        dimensions=project.land_parcel.dimensions,
        verification_status=verification_status
    )
    db.add(db_land)
    db.commit()
    db.refresh(db_project)
    
    # If the AI rejected the coordinates instantly (e.g. middle of the ocean)
    if verification_status == "rejected_by_ai":
        db_project.status = "rejected"
        db.commit()
        db.refresh(db_project)

    return db_project

@app.get("/projects/", response_model=list[schemas.Project])
def read_projects(current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    if current_user.role == "engineer":
        # Engineers see Gate 1 (LandParcel pending) AND Gate 3 (Project gate_3_pending)
        return db.query(models.Project).join(models.LandParcel).filter(
            (models.LandParcel.verification_status == "pending") | (models.Project.status == "gate_3_pending")
        ).all()
    elif current_user.role == "designer":
        # Designers see Gate 2 projects
        return db.query(models.Project).filter(models.Project.status == "gate_2_pending").all()
    # Normal users see their own
    return db.query(models.Project).filter(models.Project.user_id == current_user.id).all()

@app.get("/projects/{project_id}", response_model=schemas.Project)
def get_project(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
    if db_project.user_id != current_user.id and current_user.role == "user":
        raise HTTPException(status_code=403, detail="Not authorized")
    return db_project

@app.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if db_project.user_id != current_user.id and current_user.role == "user":
        raise HTTPException(status_code=403, detail="Not authorized to delete this project")
        
    # Manual cascade delete for child records
    db.query(models.LayoutCandidate).filter(models.LayoutCandidate.project_id == project_id).delete()
    db.query(models.LandParcel).filter(models.LandParcel.project_id == project_id).delete()
    
    db.delete(db_project)
    db.commit()
    return None

@app.put("/projects/{project_id}/verify", response_model=schemas.Project)
def verify_land_parcel(project_id: int, status: str, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    if current_user.role != "engineer":
        raise HTTPException(status_code=403, detail="Only engineers can verify parcels")
        
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    db_project.land_parcel.verification_status = status
    if status == "verified":
        db_project.status = "stage_a_ready" # Proceed to Generation step
    else:
        db_project.status = "rejected"
        
    db.commit()
    db.refresh(db_project)
    return db_project

import generator, ranker

@app.post("/projects/{project_id}/generate", response_model=list[schemas.LayoutCandidate])
def generate_layouts(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if db_project.status != "stage_a_ready":
        raise HTTPException(status_code=400, detail="Project is not ready for generation or already has layouts.")

    # Stage A: Generate
    raw_candidates = generator.generate_layout_candidates(
        dimensions=db_project.land_parcel.dimensions,
        project_type=db_project.project_type,
        num_candidates=5
    )
    
    # Stage B: Rank
    top_candidates = ranker.rank_candidates(raw_candidates, db_project.project_type)
    
    # Save to DB
    saved_candidates = []
    for cand in top_candidates:
        db_cand = models.LayoutCandidate(
            project_id=project_id,
            geometry=cand,
            score=cand['score'],
            rationale=cand['rationale'],
            status="pending" # Pending Gate 2
        )
        db.add(db_cand)
        saved_candidates.append(db_cand)
        
    db_project.status = "gate_2_pending"
    db.commit()
    
    for c in saved_candidates:
        db.refresh(c)
        
    return saved_candidates

@app.get("/projects/{project_id}/candidates", response_model=list[schemas.LayoutCandidate])
def get_candidates(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
    return db_project.layout_candidates

@app.put("/projects/{project_id}/candidates/{cand_id}/verify", response_model=schemas.LayoutCandidate)
def verify_candidate(project_id: int, cand_id: int, status: str, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    if current_user.role != "designer":
        raise HTTPException(status_code=403, detail="Only designers can verify candidates (Gate 2)")
        
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    db_cand = db.query(models.LayoutCandidate).filter(models.LayoutCandidate.id == cand_id, models.LayoutCandidate.project_id == project_id).first()
    
    if not db_project or not db_cand:
        raise HTTPException(status_code=404, detail="Not found")
        
    db_cand.status = status
    if status == "approved":
        db_project.status = "gate_3_pending"
    else:
        # Check if all rejected
        all_cands = db_project.layout_candidates
        if all(c.status == "rejected" or c.id == cand_id for c in all_cands):
            db_project.status = "stage_a_ready" # Loop back to generator
            
    db.commit()
    db.refresh(db_cand)
    return db_cand

@app.put("/projects/{project_id}/final_signoff", response_model=schemas.Project)
def final_signoff(project_id: int, status: str, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    if current_user.role != "engineer":
        raise HTTPException(status_code=403, detail="Only engineers can perform final sign-off (Gate 3)")
        
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if status == "approved":
        db_project.status = "final_approved"
    else:
        db_project.status = "draft" # Kick all the way back to the start
        
    db.commit()
    db.refresh(db_project)
    return db_project

from fastapi.responses import Response
import export

@app.get("/projects/{project_id}/export")
def export_project(project_id: int, current_user: models.User = Depends(auth.get_current_user), db: Session = Depends(database.get_db)):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if db_project.status != "final_approved":
        raise HTTPException(status_code=400, detail="Project must be fully approved to export")
        
    # Get the approved candidate
    approved_cand = next((c for c in db_project.layout_candidates if c.status == "approved"), None)
    if not approved_cand:
        raise HTTPException(status_code=400, detail="No approved layout found")
        
    svg_str = export.export_to_svg(approved_cand.geometry, db_project.land_parcel.dimensions)
    
    return Response(content=svg_str, media_type="image/svg+xml", headers={
        "Content-Disposition": f'attachment; filename="project_{project_id}_layout.svg"'
    })

@app.get("/")
def read_root():
    return {"message": "Welcome to the Urban Land Planning API"}
